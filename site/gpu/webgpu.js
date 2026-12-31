// Plays SGF1 frames on WebGPU.
import { readFrame, targetSize, VERTEX_BYTES, INSTANCE_BYTES, HOST_IMAGE, SAMPLES,
  PIPE_MESH, PIPE_BLEND, PIPE_ADD, TARGET_DEPTH, TARGET_SMOOTH } from "./frame.js?v=4";

const PACKED = "rg11b10ufloat-renderable";
// Every canvas on the page shares one device.
let shared = null;

function device() {
  shared ??= (async () => {
    const adapter = await navigator.gpu?.requestAdapter();
    const d = await adapter?.requestDevice({ requiredFeatures: adapter.features.has(PACKED) ? [PACKED] : [] });
    if (!d) return null;
    d.lost.then(() => { shared = null; });
    return d;
  })().catch(() => null).then((d) => { if (!d) shared = null; return d; });
  return shared;
}

const VERTEX_LAYOUT = [
  { arrayStride: VERTEX_BYTES, attributes: [
    { shaderLocation: 0, offset: 0, format: "float32x3" }, { shaderLocation: 1, offset: 12, format: "float32x4" }] },
  { arrayStride: INSTANCE_BYTES, stepMode: "instance",
    attributes: [0, 1, 2, 3, 4].map((k) => ({ shaderLocation: 2 + k, offset: k * 16, format: "float32x4" })) },
];

/** Resolves to null when the browser has no WebGPU. See `openWebGL2` for `onLost`. `onError` gets a shader or validation fault. */
export async function openWebGPU(canvas, { onLost, onError, images = [], transparent = false }) {
  let gpu = await device();
  if (!gpu) return null;
  const context = canvas.getContext("webgpu");
  if (!context) return null;
  const canvasFormat = navigator.gpu.getPreferredCanvasFormat();
  let dead = false;
  let pipelines, meshes, buffers, blocks, targets, groups, pictures, blank, sampler, layouts, pipelineLayout, formats;
  let encoder, pass, current, waiting;

  function reset() {
    pipelines = new Map(); meshes = new Map(); buffers = new Map(); blocks = new Map(); targets = new Map(); groups = new Map();
    const seen = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT;
    layouts = [
      gpu.createBindGroupLayout({ entries: [{ binding: 0, visibility: seen, buffer: {} }] }),
      gpu.createBindGroupLayout({ entries: [
        { binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: {} },
        ...[1, 2, 3, 4].map((binding) => ({ binding, visibility: GPUShaderStage.FRAGMENT, texture: {} }))] }),
    ];
    pipelineLayout = gpu.createPipelineLayout({ bindGroupLayouts: layouts });
    formats = ["rgba16float", gpu.features.has(PACKED) ? "rg11b10ufloat" : "rgba16float", "r16float"];
    sampler = gpu.createSampler({ magFilter: "linear", minFilter: "linear", mipmapFilter: "linear" });
    blank = gpu.createTexture({ size: [1, 1], format: "rgba8unorm", usage: GPUTextureUsage.TEXTURE_BINDING });
    pictures = images.map(picture);
    context.configure({ device: gpu, format: canvasFormat, alphaMode: transparent ? "premultiplied" : "opaque" });
    const mine = gpu;
    mine.lost.then(async () => {
      if (dead || gpu !== mine) return;
      onLost(true);
      gpu = await device();
      if (dead) return;
      if (!gpu) { onError(new Error("serum-gpu: the GPU did not come back")); return; }
      reset();
      onLost(false);
    });
  }

  /** Uploads an image with smaller copies, so it stays clean when drawn small. */
  function picture(source) {
    const { width, height } = source, levels = 1 + Math.floor(Math.log2(Math.max(width, height)));
    const t = gpu.createTexture({ size: [width, height], format: "rgba8unorm", mipLevelCount: levels,
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
    let from = source;
    for (let mipLevel = 0; mipLevel < levels; mipLevel++) {
      const w = Math.max(1, width >> mipLevel), h = Math.max(1, height >> mipLevel);
      if (mipLevel) {
        const small = new OffscreenCanvas(w, h), c = small.getContext("2d");
        c.imageSmoothingQuality = "high";
        c.drawImage(from, 0, 0, w, h);
        from = small;
      }
      gpu.queue.copyExternalImageToTexture({ source: from }, { texture: t, mipLevel, premultipliedAlpha: true }, [w, h]);
    }
    return t;
  }

  reset();

  function buffer(bytes, usage) {
    const b = gpu.createBuffer({ size: Math.max(16, bytes.byteLength), usage: usage | GPUBufferUsage.COPY_DST });
    gpu.queue.writeBuffer(b, 0, bytes);
    return b;
  }

  function upload(map, id, usage, bytes, make = (b) => ({ b })) {
    const old = map.get(id);
    if (old && old.b.size >= bytes.byteLength) { gpu.queue.writeBuffer(old.b, 0, bytes); return; }
    old?.b.destroy();
    map.set(id, make(buffer(bytes, usage)));
  }

  /** The pipeline for the current kind of target, or null while the browser builds it off the main thread. */
  function variant(id) {
    const x = pipelines.get(id), { format, samples, depth } = current, key = format + samples + depth;
    if (x.built.has(key)) return x.built.get(key);
    x.built.set(key, null);
    const mesh = x.flags & PIPE_MESH;
    const mix = (dstFactor) => ({ color: { srcFactor: "one", dstFactor }, alpha: { srcFactor: "one", dstFactor } });
    gpu.createRenderPipelineAsync({
      layout: pipelineLayout,
      vertex: { module: x.module, entryPoint: "vs", buffers: mesh ? VERTEX_LAYOUT : [] },
      fragment: { module: x.module, entryPoint: "fs", targets: [{ format,
        blend: x.flags & PIPE_ADD ? mix("one") : x.flags & PIPE_BLEND ? mix("one-minus-src-alpha") : undefined }] },
      multisample: { count: samples },
      depthStencil: depth ? { format: "depth24plus", depthWriteEnabled: !!mesh, depthCompare: mesh ? "less" : "always" } : undefined,
    }).then((p) => x.built.set(key, p), async (e) => {
      const log = (await x.module.getCompilationInfo().catch(() => null))?.messages.map((m) => m.lineNum + ": " + m.message).join("\n");
      if (!dead) onError(new Error("serum-gpu: " + (log || e.message)));
    });
    return null;
  }

  function textureGroup(ids) {
    const key = ids.join();
    if (!groups.has(key)) {
      groups.set(key, gpu.createBindGroup({ layout: layouts[1], entries: [{ binding: 0, resource: sampler },
        ...ids.map((id, i) => ({ binding: i + 1,
          resource: ((id >= HOST_IMAGE ? pictures[id - HOST_IMAGE] : targets.get(id)?.texture) ?? blank).createView() }))] }));
    }
    return groups.get(key);
  }

  const drop = (t) => [t.texture, t.smooth, t.depth].forEach((x) => x?.destroy());

  const sink = {
    size(w, h) {
      const most = gpu.limits.maxTextureDimension2D;
      w = Math.min(w, most); h = Math.min(h, most);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      encoder = gpu.createCommandEncoder();
      waiting = false;
    },
    pipeline(id, flags, source) {
      pipelines.set(id, { flags, module: gpu.createShaderModule({ code: source.wgsl }), built: new Map() });
    },
    mesh(id, vertices, indices, count) {
      meshes.set(id, { v: buffer(vertices, GPUBufferUsage.VERTEX), i: buffer(indices, GPUBufferUsage.INDEX), count });
    },
    instances(id, bytes) { upload(buffers, id, GPUBufferUsage.VERTEX, bytes); },
    uniforms(id, bytes) {
      upload(blocks, id, GPUBufferUsage.UNIFORM, bytes, (b) => ({
        b, group: gpu.createBindGroup({ layout: layouts[0], entries: [{ binding: 0, resource: { buffer: b } }] }),
      }));
    },
    target(id, kind, flags, divide, fixed) {
      const [w, h] = targetSize(canvas, divide, fixed), old = targets.get(id);
      if (old && old.w === w && old.h === h) return;
      if (old) { drop(old); groups.clear(); }
      const format = formats[kind], samples = flags & TARGET_SMOOTH ? SAMPLES : 1, usage = GPUTextureUsage.RENDER_ATTACHMENT;
      const make = (f, count, extra = 0) => gpu.createTexture({ size: [w, h], format: f, sampleCount: count, usage: usage | extra });
      targets.set(id, { w, h, format, samples,
        texture: make(format, 1, GPUTextureUsage.TEXTURE_BINDING),
        smooth: samples > 1 ? make(format, samples) : null,
        depth: flags & TARGET_DEPTH ? make("depth24plus", samples) : null });
    },
    pass(id, keep, [r, g, b, a]) {
      pass?.end();
      const t = id ? targets.get(id) : { format: canvasFormat, samples: 1, texture: context.getCurrentTexture() };
      current = { format: t.format, samples: t.samples, depth: !!t.depth };
      const view = t.texture.createView(), start = { loadOp: keep ? "load" : "clear", clearValue: { r, g, b, a } };
      pass = encoder.beginRenderPass({
        colorAttachments: [t.smooth
          ? { view: t.smooth.createView(), resolveTarget: view, storeOp: "discard", ...start }
          : { view, storeOp: "store", ...start }],
        depthStencilAttachment: t.depth
          ? { view: t.depth.createView(), depthClearValue: 1, depthLoadOp: "clear", depthStoreOp: "discard" } : undefined,
      });
    },
    draw(pipeline, uniforms, mesh, instances, first, count, textures) {
      const p = variant(pipeline);
      if (!p) { waiting = true; return; }
      pass.setPipeline(p);
      pass.setBindGroup(0, blocks.get(uniforms).group);
      pass.setBindGroup(1, textureGroup(textures));
      if (!(pipelines.get(pipeline).flags & PIPE_MESH)) { pass.draw(3); return; }
      const m = meshes.get(mesh);
      pass.setVertexBuffer(0, m.v);
      pass.setVertexBuffer(1, buffers.get(instances).b);
      pass.setIndexBuffer(m.i, "uint32");
      pass.drawIndexed(m.count, count, 0, 0, first);
    },
    end() {
      pass?.end();
      pass = null;
      if (!waiting) gpu.queue.submit([encoder.finish()]);
      return !waiting;
    },
  };

  return {
    name: "WebGPU",
    /** False while shaders are still being built and nothing was drawn. */
    play(bytes) { return !!gpu && readFrame(bytes, sink); },
    setImages(list) {
      images = list;
      if (!gpu) return;
      pictures.forEach((t) => t.destroy());
      pictures = images.map(picture);
      groups.clear();
    },
    /** Paints over image `i` with one of the same size, such as the next picture of a film. Smaller copies are left alone. */
    paintImage(i, source) {
      images[i] = source;
      if (gpu) gpu.queue.copyExternalImageToTexture({ source }, { texture: pictures[i], premultipliedAlpha: true }, [source.width, source.height]);
    },
    destroy() {
      dead = true;
      // The device is shared, so only this canvas's objects go.
      for (const m of meshes.values()) { m.v.destroy(); m.i.destroy(); }
      for (const map of [buffers, blocks]) for (const x of map.values()) x.b.destroy();
      for (const t of targets.values()) drop(t);
      pictures.forEach((t) => t.destroy());
      blank.destroy();
      context.unconfigure();
    },
  };
}

// Plays SGF1 frames on WebGL2.
import { readFrame, targetSize, VERTEX_BYTES, INSTANCE_BYTES, HOST_IMAGE, SAMPLES,
  PIPE_MESH, PIPE_BLEND, PIPE_ADD, TARGET_DEPTH, TARGET_SMOOTH } from "./frame.js?v=4";

/** Returns null when the browser has no WebGL2. `onLost(true)` means every GPU object is gone, `onLost(false)` that it is back. */
export function openWebGL2(canvas, { onLost, images = [], transparent = false }) {
  const gl = canvas.getContext("webgl2", { alpha: transparent, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!gl) return null;
  let programs, meshes, buffers, blocks, targets, pictures, empty, vao, blank, formats, parallel, ready, current;

  function reset() {
    programs = new Map(); meshes = new Map(); buffers = new Map(); blocks = new Map(); targets = new Map();
    ready = false;
    current = null;
    empty = gl.createVertexArray();
    vao = gl.createVertexArray();
    parallel = gl.getExtension("KHR_parallel_shader_compile");
    const packed = gl.getExtension("EXT_color_buffer_float");
    const half = packed || gl.getExtension("EXT_color_buffer_half_float");
    // Without float targets the folded light still fits in 8 bits, only coarser.
    formats = [half ? gl.RGBA16F : gl.RGBA8, packed ? gl.R11F_G11F_B10F : half ? gl.RGBA16F : gl.RGBA8, half ? gl.R16F : gl.RGBA8];
    blank = texture(gl.RGBA8, 1, 1);
    pictures = images.map(picture);
  }

  function texture(format, w, h) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    clamp();
    return t;
  }

  function clamp() {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  function picture(source) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    clamp();
    return t;
  }

  function renderbuffer(samples, format, w, h, attachment) {
    const b = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, b);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, attachment, gl.RENDERBUFFER, b);
    return b;
  }

  function drop(t) {
    gl.deleteTexture(t.texture);
    [t.draw, t.resolve].forEach((f) => f && gl.deleteFramebuffer(f));
    t.renderbuffers.forEach((b) => gl.deleteRenderbuffer(b));
  }

  reset();

  function upload(map, id, target, bytes) {
    let b = map.get(id);
    if (!b) map.set(id, b = gl.createBuffer());
    gl.bindBuffer(target, b);
    gl.bufferData(target, bytes, gl.DYNAMIC_DRAW);
  }

  function attribute(slot, size, stride, offset, divisor) {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, size, gl.FLOAT, false, stride, offset);
    gl.vertexAttribDivisor(slot, divisor);
  }

  /** True once every program is built. Asking a program anything sooner would freeze the page. */
  function built() {
    if (ready) return true;
    for (const x of programs.values()) if (parallel && !gl.getProgramParameter(x.p, parallel.COMPLETION_STATUS_KHR)) return false;
    for (const { p, parts } of programs.values()) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        if (gl.isContextLost()) return false;
        throw new Error("serum-gpu: " + (parts.map((s) => gl.getShaderInfoLog(s)).join("") || gl.getProgramInfoLog(p)));
      }
      parts.forEach((s) => gl.deleteShader(s));
      const block = gl.getUniformBlockIndex(p, "Globals");
      if (block !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, block, 0);
      gl.useProgram(p);
      for (let i = 0; i < 4; i++) gl.uniform1i(gl.getUniformLocation(p, "t" + i), i);
    }
    return ready = true;
  }

  function finish() {
    if (!current) return;
    const { target: t } = current;
    current = null;
    if (!t) return;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t.draw);
    if (t.resolve) {
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, t.resolve);
      gl.blitFramebuffer(0, 0, t.w, t.h, 0, 0, t.w, t.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    const spent = [t.resolve && gl.COLOR_ATTACHMENT0, t.depth && gl.DEPTH_ATTACHMENT].filter(Boolean);
    if (spent.length) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, spent);
  }

  const sink = {
    size(w, h) {
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
    },
    pipeline(id, flags, source) {
      const p = gl.createProgram();
      const parts = [[gl.VERTEX_SHADER, source.vert], [gl.FRAGMENT_SHADER, source.frag]].map(([type, code]) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, code.trimStart());
        gl.compileShader(s);
        gl.attachShader(p, s);
        return s;
      });
      gl.linkProgram(p);
      programs.set(id, { p, flags, parts });
      ready = false;
    },
    mesh(id, vertices, indices, count) {
      const m = { v: gl.createBuffer(), i: gl.createBuffer(), count };
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.v);
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      meshes.set(id, m);
    },
    instances(id, bytes) { upload(buffers, id, gl.ARRAY_BUFFER, bytes); },
    uniforms(id, bytes) { upload(blocks, id, gl.UNIFORM_BUFFER, bytes); },
    target(id, format, flags, divide, fixed) {
      const [w, h] = targetSize(canvas, divide, fixed), old = targets.get(id);
      if (old && old.w === w && old.h === h) return;
      if (old) drop(old);
      const t = { w, h, texture: texture(formats[format], w, h), renderbuffers: [], depth: !!(flags & TARGET_DEPTH) };
      const most = gl.getInternalformatParameter(gl.RENDERBUFFER, formats[format], gl.SAMPLES);
      const samples = flags & TARGET_SMOOTH ? Math.min(SAMPLES, most?.[0] ?? 0) : 0;
      t.draw = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.draw);
      if (samples) t.renderbuffers.push(renderbuffer(samples, formats[format], w, h, gl.COLOR_ATTACHMENT0));
      else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.texture, 0);
      if (t.depth) t.renderbuffers.push(renderbuffer(samples, gl.DEPTH_COMPONENT24, w, h, gl.DEPTH_ATTACHMENT));
      if (samples) {
        t.resolve = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.resolve);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.texture, 0);
      }
      targets.set(id, t);
    },
    pass(id, keep, [r, g, b, a]) {
      finish();
      if (!built()) return;
      const t = id ? targets.get(id) : null;
      current = { target: t };
      gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.draw : null);
      gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height);
      if (keep) return;
      gl.clearColor(r, g, b, a);
      gl.clear(gl.COLOR_BUFFER_BIT | (t?.depth ? gl.DEPTH_BUFFER_BIT : 0));
    },
    draw(pipeline, uniforms, mesh, instances, first, count, textures) {
      if (!current) return;
      const { p, flags } = programs.get(pipeline);
      gl.useProgram(p);
      gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, blocks.get(uniforms));
      textures.forEach((id, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, (id >= HOST_IMAGE ? pictures[id - HOST_IMAGE] : targets.get(id)?.texture) ?? blank);
      });
      gl.activeTexture(gl.TEXTURE0);
      if (flags & (PIPE_BLEND | PIPE_ADD)) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, flags & PIPE_ADD ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      } else gl.disable(gl.BLEND);
      if (!(flags & PIPE_MESH)) {
        gl.disable(gl.DEPTH_TEST);
        gl.bindVertexArray(empty);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return;
      }
      gl.enable(gl.DEPTH_TEST);
      const m = meshes.get(mesh);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.v);
      attribute(0, 3, VERTEX_BYTES, 0, 0);
      attribute(1, 4, VERTEX_BYTES, 12, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers.get(instances));
      for (let k = 0; k < 5; k++) attribute(2 + k, 4, INSTANCE_BYTES, first * INSTANCE_BYTES + k * 16, 1);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
      gl.drawElementsInstanced(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0, count);
    },
    end() {
      finish();
      gl.bindVertexArray(null);
      return ready;
    },
  };

  const lost = (e) => { e.preventDefault(); onLost(true); };
  const back = () => { reset(); onLost(false); };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", back);

  return {
    name: "WebGL2",
    /** False while shaders are still being built and nothing was drawn. */
    play(bytes) { return !gl.isContextLost() && readFrame(bytes, sink); },
    setImages(list) {
      images = list;
      if (gl.isContextLost()) return;
      pictures.forEach((t) => gl.deleteTexture(t));
      pictures = images.map(picture);
    },
    /** Paints over image `i` with one of the same size, such as the next picture of a film. Smaller copies are left alone. */
    paintImage(i, source) {
      images[i] = source;
      if (gl.isContextLost()) return;
      gl.bindTexture(gl.TEXTURE_2D, pictures[i]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    },
    destroy() {
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", back);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

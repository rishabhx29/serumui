// Reads an SGF1 frame and calls `sink` for each command. The layout is in gpu/src/frame.blood.
const MAGIC = 0x31464753, VERSION = 2, HEADER = 20;
const decoder = new TextDecoder();

export const VERTEX_BYTES = 28, INSTANCE_BYTES = 80, HOST_IMAGE = 100;
export const PIPE_MESH = 1, PIPE_BLEND = 2, PIPE_ADD = 4;
export const TARGET_DEPTH = 1, TARGET_SMOOTH = 2, SAMPLES = 4;

export function readFrame(bytes, sink) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < HEADER || v.getUint32(0, true) !== MAGIC) throw new Error("serum-gpu: not a frame");
  if (v.getUint32(4, true) !== VERSION) throw new Error("serum-gpu: frame version " + v.getUint32(4, true));
  const end = HEADER + v.getUint32(12, true);
  if (end + v.getUint32(16, true) > bytes.byteLength) throw new Error("serum-gpu: cut-off frame");
  let at = HEADER;
  const u = () => { const x = v.getUint32(at, true); at += 4; return x; };
  const f = () => { const x = v.getFloat32(at, true); at += 4; return x; };
  const blob = () => { const o = u(), n = u(); return bytes.subarray(end + o, end + o + n); };
  const text = () => decoder.decode(blob());
  while (at < end) {
    const op = u();
    switch (op) {
      case 1: { const w = f(), h = f(), d = f(); sink.size(Math.max(1, Math.round(w * d)), Math.max(1, Math.round(h * d))); break; }
      case 2: sink.pipeline(u(), u(), { vert: text(), frag: text(), wgsl: text() }); break;
      case 3: {
        const id = u(), vertices = blob(), o = u(), count = u();
        sink.mesh(id, vertices, bytes.subarray(end + o, end + o + count * 4), count);
        break;
      }
      case 4: sink.instances(u(), blob()); break;
      case 5: sink.uniforms(u(), blob()); break;
      case 6: sink.pass(u(), u() === 1, [f(), f(), f(), f()]); break;
      case 7: sink.draw(u(), u(), u(), u(), u(), u(), [u(), u(), u(), u()]); break;
      case 8: sink.target(u(), u(), u(), u(), u()); break;
      default: throw new Error("serum-gpu: unknown command " + op);
    }
  }
  return sink.end();
}

/** Size of a target: a share of the canvas, or a fixed square. */
export function targetSize(canvas, divide, fixed) {
  return fixed ? [fixed, fixed] : [Math.max(1, Math.ceil(canvas.width / divide)), Math.max(1, Math.ceil(canvas.height / divide))];
}

// Browser host for serumui.gpu components. Blood decides what to draw; this file only
// feeds it time, size and pointer, then hands its frame to WebGPU or WebGL2.
import { openWebGPU } from "./webgpu.js?v=6";
import { openWebGL2 } from "./webgl2.js?v=6";

const modules = new Map();

function load(url) {
  const key = String(url);
  if (!modules.has(key)) {
    const job = fetch(key).then((r) => {
      if (!r.ok) throw new Error("serum-gpu: " + r.status + " for " + key);
      return r.arrayBuffer();
    }).then((b) => WebAssembly.compile(b));
    job.catch(() => modules.delete(key));
    modules.set(key, job);
  }
  return modules.get(key);
}

/** Resolves any CSS colour, `var(--x)` included, to 0xRRGGBB. */
function cssRgb(el, value) {
  const probe = document.createElement("i");
  probe.style.cssText = "display:none";
  probe.style.color = value;
  el.parentNode.appendChild(probe);
  const c = getComputedStyle(probe).color.match(/[\d.]+/g) || [0, 0, 0];
  probe.remove();
  return ((c[0] & 255) << 16) | ((c[1] & 255) << 8) | (c[2] & 255);
}

/**
 * Mounts a component on `canvas`. `prefix` is its export prefix, such as "silk", "arcs", "eclipse", "flood" or "glass".
 * `tints` are CSS colours for base, accent and light. `backend` is "auto" (WebGPU, else WebGL2),
 * "webgpu" or "webgl2". `images` are canvases or bitmaps for components that draw them.
 * `transparent` lets the page show through, for components that draw with alpha.
 * `setup(call)` runs once before the first frame, and `onIndex(i)` whenever another item comes to the front.
 * `onDraw(ask)` runs after every frame, for page elements that follow what is drawn. Rejects when the browser has none of them.
 */
export async function mount(canvas, { wasm, prefix, tints = [], backend = "auto", maxDpr = 2, images = [], transparent = false, setup, onIndex, onDraw, onError } = {}) {
  const x = (await WebAssembly.instantiate(await load(wasm), {})).exports;
  if (x.__wasm_call_ctors) x.__wasm_call_ctors();
  if (!canvas.isConnected) return null;
  const has = (name) => prefix + "_" + name in x;
  const call = (name, ...args) => x[prefix + "_" + name](...args);

  const h = call("open");
  let cap = 16384;
  let ptr = x.blood_alloc(cap, 16) >>> 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: 0.5, y: 0.5, inside: 0 };
  let raf = 0, last = 0, lost = false, paused = false, visible = true, dead = false, frames = 0, drag = null, shown = false, index = -1;

  if (has("calm")) call("calm", h, +reduced.matches);
  setup?.((name, ...args) => call(name, h, ...args));

  /** Asks Blood for a frame. The view is fresh each time, because growing the memory detaches old ones. */
  function frame() {
    const args = [h, canvas.clientWidth, canvas.clientHeight, Math.min(devicePixelRatio || 1, maxDpr)];
    let n = call("frame", ...args, ptr, cap) >>> 0;
    if (n > cap) {
      x.blood_free(ptr, cap);
      cap = n;
      ptr = x.blood_alloc(cap, 16) >>> 0;
      n = call("frame", ...args, ptr, cap) >>> 0;
    }
    if (!n || n > cap) throw new Error("serum-gpu: the component gave no frame");
    return new Uint8Array(x.memory.buffer, ptr, n);
  }

  const options = {
    images,
    transparent,
    onLost(isLost) {
      lost = isLost;
      if (!dead && !isLost) { call("reset", h); wake(); }
    },
    onError: fail,
  };
  let player = null;
  if (backend !== "webgl2") player = await openWebGPU(canvas, options);
  if (!player && backend !== "webgpu") player = openWebGL2(canvas, options);
  if (!player) {
    call("close", h);
    throw new Error("serum-gpu: " + (backend === "auto" ? "neither WebGPU nor WebGL2" : backend) + " is available");
  }
  if (!canvas.isConnected) { player.destroy(); call("close", h); return null; }

  function fail(err) {
    if (dead) return;
    dispose();
    if (onError) onError(err); else console.error(err);
  }

  function tick(now) {
    raf = 0;
    if (dead) return;
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    try {
      call("advance", h, dt, pointer.x, pointer.y, pointer.inside);
      if (canvas.clientWidth && canvas.clientHeight && !lost) {
        // Shaders build in the background. Until they are done the page shows through.
        if (player.play(frame())) { frames++; if (!shown) { shown = true; canvas.style.visibility = ""; } }
      }
    } catch (err) { return fail(err); }
    if (onIndex && has("index")) {
      const now = call("index", h);
      if (now !== index) onIndex(index = now);
    }
    onDraw?.((name, ...args) => call(name, h, ...args) >>> 0);
    if (running() || (!shown && !lost && visible)) raf = requestAnimationFrame(tick);
  }

  // A component that can say it is busy stops asking for frames when it is not, and may cross-fade under reduced motion.
  const running = () => !dead && !lost && !paused && visible && (has("busy") ? call("busy", h) === 1 : !reduced.matches);
  // Always draws at least one frame, so a paused or reduced-motion canvas still shows its palette and size.
  function wake() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(tick); } }

  const turns = has("turn"), drags = has("drag"), holds = turns || drags || has("hold");
  function track(e) {
    const r = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - r.left) / r.width;
    pointer.y = 1 - (e.clientY - r.top) / r.height;
    pointer.inside = 1;
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    const dt = Math.max(0.001, (e.timeStamp - drag.t) / 1000);
    if (drags) { if (drag.moved > 5) { if (!drag.held) { drag.held = true; call("hold", h, 1); } call("drag", h, dx, dy, dt); wake(); } }
    else turn(-dx * 5 / r.width, dy * 3 / r.height, dt);
    drag.x = e.clientX; drag.y = e.clientY; drag.t = e.timeStamp;
  }
  function turn(yaw, pitch, dt) { if (!dead && turns) { call("turn", h, yaw, pitch, dt); wake(); } }
  const leave = () => { pointer.inside = 0; };
  function press(e) {
    if (e.button) return;
    track(e);
    if (!holds) { pulse(pointer.x, pointer.y); return; }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: 0 };
    canvas.setPointerCapture(e.pointerId);
    if (!drags) call("hold", h, 1);
  }
  function release(e) {
    if (e.type === "pointercancel") leave();
    if (!drag || drag.id !== e.pointerId) return;
    if (!dead && (!drags || drag.held)) call("hold", h, 0);
    if (e.type === "pointerup" && drag.moved < 6) pulse(pointer.x, pointer.y);
    drag = null;
    wake();
  }
  function key(e) {
    const by = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key];
    if (!by || e.ctrlKey || e.metaKey || e.altKey) return;
    if (drags && !by[0]) return;
    e.preventDefault();
    if (drags) step(Math.sign(by[0])); else turn(by[0], by[1], 0.1);
  }
  function step(n) { if (!dead && has("step")) { call("step", h, n); wake(); } }
  function pulse(px = 0.5, py = 0.5) {
    if (!has("pulse")) return;
    if (has("busy") ? !dead && !paused : running()) { call("pulse", h, px, py); wake(); }
  }

  function retint(list = tints) {
    if (dead) return;
    tints = list;
    tints.forEach((t, i) => call("tint", h, i, cssRgb(canvas, t)));
    wake();
  }

  const sizes = new ResizeObserver(wake);
  const sight = new IntersectionObserver((es) => {
    visible = es[es.length - 1].isIntersecting;
    if (visible) wake();
  });
  const events = { pointermove: track, pointerleave: leave, pointerdown: press, pointerup: release, pointercancel: release };
  if (holds) events.keydown = key;
  const calm = () => { if (!dead && has("calm")) call("calm", h, +reduced.matches); wake(); };

  function dispose() {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(raf);
    sizes.disconnect();
    sight.disconnect();
    reduced.removeEventListener("change", calm);
    for (const name in events) canvas.removeEventListener(name, events[name]);
    try { call("close", h); } catch (_) { /* a trapped instance is discarded whole */ }
    player.destroy();
  }

  canvas.style.visibility = "hidden";
  for (const name in events) canvas.addEventListener(name, events[name]);
  reduced.addEventListener("change", calm);
  sizes.observe(canvas);
  sight.observe(canvas);
  retint();

  return {
    dispose, pulse, retint, turn, step,
    /** Calls any other export of the component, such as `send("scrub", 0.5)`, and draws again. */
    send(name, ...args) { if (!dead && has(name)) { call(name, h, ...args); wake(); } },
    backend: player.name,
    /** Swaps the images, after a font has loaded or a palette has changed. */
    setImages(list) { if (!dead) { player.setImages(list); wake(); } },
    /** Paints over one image with another of the same size, for films. */
    paintImage(i, source) { if (!dead) { player.paintImage(i, source); wake(); } },
    /** Asks the component for a number, such as `ask("rgb", 0)`. */
    ask: (name, ...args) => (!dead && has(name) ? call(name, h, ...args) >>> 0 : 0),
    select(i) { if (!dead && has("select")) { call("select", h, i); wake(); } },
    /** Autoplay, for components that have it. */
    setAuto(on) { if (!dead && has("auto")) { call("auto", h, +on); wake(); } },
    setPaused(v) { paused = v; if (!v) wake(); },
    isPaused: () => paused,
    isStill: () => reduced.matches,
    frames: () => frames,
  };
}

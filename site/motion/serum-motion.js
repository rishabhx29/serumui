// Browser host for serumui.motion. Blood works out every position; this file reads
// input, calls it once a frame and writes the result to the page.
const EASES = ["linear", "quadOut", "cubicOut", "quartOut", "quintOut", "expoOut", "circOut", "backOut",
  "cubicInOut", "quintInOut", "cubicIn", "smoothstep"];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

/** Loads the module once for the page and returns `{ timeline, scroll, drag, layout }`. */
export async function loadMotion(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("serum-motion: " + r.status + " for " + url);
  const x = (await WebAssembly.instantiate(await r.arrayBuffer(), {})).instance.exports;
  if (x.__wasm_call_ctors) x.__wasm_call_ctors();

  /** Room for `n` floats, read through a fresh view because growing the memory detaches old ones. */
  function floats(n) {
    const size = Math.max(16, n * 4), ptr = x.blood_alloc(size, 16) >>> 0;
    return { ptr, n, view: () => new Float32Array(x.memory.buffer, ptr, n), free: () => x.blood_free(ptr, size) };
  }

  /** Calls `step(seconds)` each frame until it returns false. */
  function loop(step) {
    let raf = 0, last = 0;
    function tick(now) {
      raf = 0;
      const dt = last ? (now - last) / 1000 : 1 / 60;
      last = now;
      if (step(dt) !== false && !raf) raf = requestAnimationFrame(tick);
    }
    return {
      wake() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } },
      stop() { cancelAnimationFrame(raf); raf = 0; },
    };
  }

  const TRANSFORMS = { x: "px", y: "px", scale: "", scaleX: "", scaleY: "", rotate: "deg" };
  const FUNCTIONS = { x: "translateX", y: "translateY" };

  /**
   * A timeline of tweens. `to(targets, { y: [40, 0], opacity: [0, 1] }, { duration, ease, at, stagger })`.
   * `at` is a time in seconds, "+=0.2" or "-=0.2" from the end, or "<", "<0.1" from the previous tween.
   */
  function timeline({ repeat = 0, yoyo = false, rate = 1, onUpdate, onDone } = {}) {
    const h = x.tl_open(), tracks = [], props = new Map();
    let out = null, dead = false;
    x.tl_setup(h, repeat, +yoyo, rate);

    function track(el, name) {
      if (!props.has(el)) props.set(el, new Map());
      const own = props.get(el);
      if (!own.has(name)) { own.set(name, tracks.length); tracks.push({ el, name, value: NaN }); }
      return own.get(name);
    }
    function place(at) {
      if (typeof at === "number") return [2, at];
      const m = /^(<|\+=|-=)?\s*(-?[\d.]+)?$/.exec(at ?? "") || [];
      const n = parseFloat(m[2] ?? 0) || 0;
      return m[1] === "<" ? [1, n] : [0, m[1] === "-=" ? -n : n];
    }
    function write() {
      const v = out.view(), touched = new Set();
      tracks.forEach((t, i) => {
        if (Number.isNaN(v[i + 2]) || t.value === v[i + 2]) return;
        t.value = v[i + 2];
        touched.add(t.el);
      });
      for (const el of touched) {
        let transform = "";
        for (const [name, i] of props.get(el)) {
          const value = tracks[i].value;
          if (name in TRANSFORMS) transform += `${FUNCTIONS[name] ?? name}(${value}${TRANSFORMS[name]}) `;
          else if (typeof el === "function") el(value);
          else el.style.setProperty(name, value);
        }
        if (transform) el.style.transform = transform.trim();
      }
      onUpdate?.(v[0], v[1]);
    }
    function step(dt) {
      if (dead) return false;
      if (!out || out.n !== tracks.length + 2) { out?.free(); out = floats(tracks.length + 2); }
      const playing = x.tl_frame(h, dt, out.ptr, out.n) !== 0;
      write();
      if (!playing && dt > 0) onDone?.();
      return playing;
    }
    const run = loop(step);
    const api = {
      to(targets, values, { duration = 0.6, ease = "quintOut", at, stagger = 0 } = {}) {
        const code = EASES.indexOf(ease);
        if (code < 0) throw new Error("serum-motion: unknown ease " + ease);
        const list = typeof targets === "function" || targets instanceof Element ? [targets] : [...targets];
        let [kind, offset] = place(at), start = 0;
        list.forEach((el, i) => Object.entries(values).forEach(([name, [from, to]], k) => {
          const id = track(el, name);
          const s = i || k
            ? x.tl_add(h, id, from, to, duration, code, 2, start + i * stagger)
            : x.tl_add(h, id, from, to, duration, code, kind, offset);
          if (!i && !k) start = s;
        }));
        return api;
      },
      /** Reduced motion goes straight to the last frame. */
      play() {
        if (dead) return api;
        if (reduced.matches) { x.tl_seek(h, 1e9); step(0); onDone?.(); return api; }
        x.tl_control(h, 1); run.wake(); return api;
      },
      pause() { if (!dead) { x.tl_control(h, 0); run.stop(); } return api; },
      reverse() { if (!dead) { x.tl_control(h, 2); run.wake(); } return api; },
      seek(seconds) { if (!dead) { run.stop(); x.tl_control(h, 0); x.tl_seek(h, seconds); step(0); } return api; },
      setRate(r) { if (!dead) x.tl_setup(h, repeat, +yoyo, r); return api; },
      dispose() { if (dead) return; dead = true; run.stop(); x.tl_close(h); out?.free(); },
    };
    return api;
  }

  /**
   * Smooth wheel scrolling for `el`. Touch, keyboard and the scrollbar stay native,
   * and so does the wheel under reduced motion.
   */
  function scroll(el, { rate, onUpdate } = {}) {
    const limit = () => Math.max(0, el.scrollHeight - el.clientHeight);
    const h = x.scroll_open(limit()), out = floats(3);
    let dead = false, moving = false, wrote = -1;
    if (rate) x.scroll_control(h, 4, rate, 0);
    x.scroll_control(h, 3, el.scrollTop, 0);

    function step(dt) {
      if (dead) return false;
      moving = x.scroll_frame(h, dt, out.ptr, 3) !== 0;
      const [offset, velocity, progress] = out.view();
      el.scrollTop = offset;
      wrote = el.scrollTop;
      onUpdate?.({ offset, velocity: moving ? velocity : 0, progress });
      return moving;
    }
    const run = loop(step);
    function wheel(e) {
      if (reduced.matches || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const most = limit(), top = el.scrollTop;
      // At either end the page around it scrolls on as usual.
      if ((e.deltaY < 0 && top <= 0 && !moving) || (e.deltaY > 0 && top >= most - 1 && !moving)) return;
      e.preventDefault();
      x.scroll_control(h, 0, most, 0);
      x.scroll_control(h, 1, e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? el.clientHeight : 1), 0);
      run.wake();
    }
    function native() {
      if (dead || (moving && Math.abs(el.scrollTop - wrote) < 2) || Math.abs(el.scrollTop - wrote) < 1) return;
      x.scroll_control(h, 0, limit(), 0);
      x.scroll_control(h, 3, el.scrollTop, 0);
      run.wake();
    }
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("scroll", native, { passive: true });
    run.wake();
    return {
      to(target, { duration = 1 } = {}) {
        if (dead) return;
        const y = target instanceof Element
          ? el.scrollTop + target.getBoundingClientRect().top - el.getBoundingClientRect().top : target;
        x.scroll_control(h, 0, limit(), 0);
        x.scroll_control(h, 2, y, reduced.matches ? 0 : duration);
        run.wake();
      },
      dispose() {
        if (dead) return;
        dead = true;
        run.stop();
        el.removeEventListener("wheel", wheel);
        el.removeEventListener("scroll", native);
        x.scroll_close(h);
        out.free();
      },
    };
  }

  /** Makes `el` draggable. `x` and `y` are `{ min, max, snap: [] }`; a missing one does not move. */
  function drag(el, { x: ax, y: ay, onMove, onRest } = {}) {
    const h = x.drag_open(), out = floats(4);
    let dead = false, hand = null;
    function axis(i, a) {
      const s = a?.snap ?? [], list = floats(s.length);
      list.view().set(s);
      x.drag_axis(h, i, a?.min ?? 0, a?.max ?? 0, list.ptr, s.length);
      list.free();
    }
    axis(0, ax); axis(1, ay);
    function step(dt) {
      if (dead) return false;
      const moving = x.drag_frame(h, dt, out.ptr, 4) !== 0;
      const [px, py] = out.view();
      el.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      onMove?.(px, py);
      if (!moving) onRest?.(px, py);
      return moving;
    }
    const run = loop(step);
    function down(e) {
      if (e.button || hand) return;
      el.setPointerCapture(e.pointerId);
      hand = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
      x.drag_grab(h);
      run.wake();
    }
    function move(e) {
      if (hand?.id !== e.pointerId) return;
      x.drag_move(h, ax ? e.clientX - hand.x : 0, ay ? e.clientY - hand.y : 0, Math.max(0.001, (e.timeStamp - hand.t) / 1000));
      hand.x = e.clientX; hand.y = e.clientY; hand.t = e.timeStamp;
    }
    function up(e) {
      if (hand?.id !== e.pointerId) return;
      x.drag_release(h, reduced.matches ? 1 : (e.timeStamp - hand.t) / 1000);
      hand = null;
    }
    const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up };
    for (const n in events) el.addEventListener(n, events[n]);
    run.wake();
    return {
      go(px, py = 0) { if (!dead) { x.drag_go(h, px, py); run.wake(); } },
      dispose() {
        if (dead) return;
        dead = true;
        run.stop();
        for (const n in events) el.removeEventListener(n, events[n]);
        x.drag_close(h);
        out.free();
      },
    };
  }

  /** Animates the children of `parent` whenever `change()` rearranges them. */
  function layout(parent) {
    const h = x.layout_open(), ids = new Map();
    let out = floats(4), dead = false, width = parent.clientWidth;
    const id = (el) => { if (!ids.has(el)) ids.set(el, ids.size); return ids.get(el); };
    /** Reads each child's box without the transform that is on it now. */
    function measure() {
      for (const el of parent.children) x.layout_place(h, id(el), el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight);
      if (out.n < ids.size * 4) { out.free(); out = floats(ids.size * 4); }
    }
    function step(dt) {
      if (dead) return false;
      const moving = x.layout_frame(h, dt, out.ptr, out.n) !== 0, v = out.view();
      for (const el of parent.children) {
        const i = id(el) * 4;
        el.style.transformOrigin = "0 0";
        el.style.transform = moving ? `translate(${v[i]}px, ${v[i + 1]}px) scale(${v[i + 2]}, ${v[i + 3]})` : "";
      }
      return moving;
    }
    const run = loop(step);
    measure();
    const resized = new ResizeObserver(() => {
      if (dead || parent.clientWidth === width) return;
      width = parent.clientWidth;
      measure();
      x.layout_settle(h);
      step(0);
    });
    resized.observe(parent);
    return {
      change(edit) {
        if (dead) return;
        edit();
        measure();
        if (reduced.matches) x.layout_settle(h);
        // Draws the old places before the browser paints, so nothing flashes.
        step(0);
        run.wake();
      },
      dispose() { if (dead) return; dead = true; run.stop(); resized.disconnect(); x.layout_close(h); out.free(); },
    };
  }

  return { timeline, scroll, drag, layout };
}

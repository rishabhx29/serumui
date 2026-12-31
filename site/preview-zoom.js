/* Zoom for fullscreen component previews: on-screen buttons, two-finger pinch, keyboard.
   PreviewZoom.bind(frame) works on any .pv-frame containing a .preview-stage.
   PreviewZoom.scale(el) is the zoom applied to el, so demos can turn pointer pixels into their own CSS pixels. */
(function () {
  "use strict";
  const MIN = 0.5, MAX = 4, STEP = 0.25;

  function bind(frame) {
    const stage = frame?.querySelector(".preview-stage");
    if (!stage) return { reset() {}, destroy() {} };
    let zoom = 1, pinch = null;

    const tools = document.createElement("div");
    tools.className = "pv-icon-group pv-zoom";
    tools.setAttribute("role", "group");
    tools.setAttribute("aria-label", "Preview zoom");
    tools.innerHTML = `
      <button type="button" class="pv-icon-btn" data-zoom="out" title="Zoom out (-)" aria-label="Zoom out"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M5 12h14"/></svg></button>
      <button type="button" class="pv-icon-btn pv-zoom-level" data-zoom="reset" title="Reset zoom (0)"></button>
      <button type="button" class="pv-icon-btn" data-zoom="in" title="Zoom in (+)" aria-label="Zoom in"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 5v14M5 12h14"/></svg></button>`;
    frame.appendChild(tools);
    const level = tools.querySelector(".pv-zoom-level");

    const isFs = () => frame.classList.contains("is-fullscreen");

    // Scale the stage content, keeping the content under (fromX, fromY) at (toX, toY), in stage pixels.
    function set(next, fromX = stage.clientWidth / 2, fromY = stage.clientHeight / 2, toX = fromX, toY = fromY) {
      const content = stage.firstElementChild;
      if (!content) return;
      const old = zoom;
      // below 100% the content stays centred; above it, it grows from the top left and the stage scrolls
      const shift = (z, size) => Math.max(0, (size * (1 - z)) / 2);
      const x = (stage.scrollLeft + fromX - content.offsetLeft - shift(old, content.offsetWidth)) / old;
      const y = (stage.scrollTop + fromY - content.offsetTop - shift(old, content.offsetHeight)) / old;
      zoom = Math.min(MAX, Math.max(MIN, next));
      const dx = shift(zoom, content.offsetWidth), dy = shift(zoom, content.offsetHeight);
      content.style.transformOrigin = zoom === 1 ? "" : "0 0";
      content.style.transform = zoom === 1 ? "" : `translate(${dx}px, ${dy}px) scale(${zoom})`;
      content.dataset.pvZoom = zoom;
      frame.classList.toggle("is-zoomed", zoom > 1);
      stage.scrollLeft = x * zoom + content.offsetLeft + dx - toX;
      stage.scrollTop = y * zoom + content.offsetTop + dy - toY;
      const pct = Math.round(zoom * 100) + "%";
      level.textContent = pct;
      level.setAttribute("aria-label", `Zoom ${pct}, reset to 100%`);
      tools.querySelector('[data-zoom="out"]').disabled = zoom <= MIN;
      tools.querySelector('[data-zoom="in"]').disabled = zoom >= MAX;
    }
    const step = (dir) => set((dir > 0 ? Math.floor(zoom / STEP + 1.001) : Math.ceil(zoom / STEP - 1.001)) * STEP);
    const reset = () => set(1);

    tools.addEventListener("click", (e) => {
      const action = e.target.closest("[data-zoom]")?.dataset.zoom;
      if (action === "in") step(1);
      else if (action === "out") step(-1);
      else if (action === "reset") reset();
    });

    const fingers = (e) => {
      const [a, b] = e.touches, r = stage.getBoundingClientRect();
      return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top };
    };
    const onTouchStart = (e) => { pinch = isFs() && e.touches.length === 2 ? fingers(e) : null; };
    const onTouchMove = (e) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const now = fingers(e);
      set((zoom * now.d) / Math.max(1, pinch.d), pinch.x, pinch.y, now.x, now.y);
      pinch = now;
    };
    const onTouchEnd = (e) => { if (e.touches.length < 2) pinch = null; };
    stage.addEventListener("touchstart", onTouchStart, { passive: true });
    stage.addEventListener("touchmove", onTouchMove, { passive: false });
    stage.addEventListener("touchend", onTouchEnd);
    stage.addEventListener("touchcancel", onTouchEnd);

    const PAN = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] };
    const onKey = (e) => {
      if (!isFs() || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (e.target.closest?.("input, textarea, select, [contenteditable], .cmd-overlay")) return;
      if (e.key === "+" || e.key === "=") step(1);
      else if (e.key === "-") step(-1);
      else if (e.key === "0") reset();
      // arrows pan only when no component control has focus
      else if (PAN[e.key] && zoom > 1 && (e.target === document.body || tools.contains(e.target))) stage.scrollBy(...PAN[e.key]);
      else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", onKey);

    const reapply = () => { if (zoom !== 1) set(zoom); };
    window.addEventListener("resize", reapply);
    // the refresh button swaps the stage content
    const observer = new MutationObserver(reapply);
    observer.observe(stage, { childList: true });

    reset();
    return {
      reset,
      destroy() {
        document.removeEventListener("keydown", onKey);
        window.removeEventListener("resize", reapply);
        observer.disconnect();
        tools.remove();
      },
    };
  }

  const scale = (el) => Number(el.closest("[data-pv-zoom]")?.dataset.pvZoom) || 1;

  window.PreviewZoom = { bind, scale };
})();

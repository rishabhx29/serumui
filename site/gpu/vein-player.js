// A film whose time line is a vein. Paused, the colour drains out of the picture.
import { pictureStage } from "./picture-stage.js?v=12";

const ICONS = {
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  pause: '<path d="M6 4.5h4v15H6zM14 4.5h4v15h-4z"/>',
  loud: '<path d="M4 9v6h4l5 4.5v-15L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 6a8.6 8.6 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  mute: '<path d="M4 9v6h4l5 4.5v-15L8 9z"/><path d="m16.5 9.5 5 5m0-5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
};
const icon = name => `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">${ICONS[name]}</svg>`;
const clock = t => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");

/**
 * Fills `host` with the player. `src` is the film, which must allow drawing (same origin, or CORS). `tints` are the page, the blood and the light.
 * It starts muted when `autoplay` is on, as browsers ask.
 */
export async function veinPlayer(host, { wasm, src, title = "Film", tints = ["#0a0708", "#d3121f", "#f6ece6"], rates = [0.5, 1, 1.5, 2], autoplay = false, loop = false, backend = "auto", onError } = {}) {
  const video = document.createElement("video");
  Object.assign(video, { crossOrigin: "anonymous", playsInline: true, loop, muted: autoplay, preload: "auto", src });
  try {
    await new Promise((done, failed) => {
      video.addEventListener("loadeddata", done, { once: true });
      video.addEventListener("error", () => failed(new Error("vein-player: could not load " + src)), { once: true });
    });
  } catch (error) {
    host.classList.add("picture-stage", "is-fallback");
    if (onError) onError(error); else console.warn(error);
    return null;
  }
  if (!host.isConnected) return null;
  // Both players take a canvas, and WebGPU does not take every film directly.
  const screen = document.createElement("canvas");
  screen.width = video.videoWidth;
  screen.height = video.videoHeight;
  const paint = screen.getContext("2d");
  paint.drawImage(video, 0, 0);

  const bar = document.createElement("div");
  bar.className = "vein-bar";
  bar.innerHTML =
    '<span class="vein-chip" aria-hidden="true"></span><input class="vein-seek" type="range" min="0" max="1000" value="0" aria-label="Seek">' +
    '<div class="vein-row"><button type="button" class="vein-play"></button><button type="button" class="vein-mute"></button>' +
    '<input class="vein-volume" type="range" min="0" max="100" aria-label="Volume"><span class="vein-time"></span><span class="vein-grow"></span>' +
    '<div class="vein-rates" role="group" aria-label="Speed">' + rates.map(r => `<button type="button" data-rate="${r}">${r}×</button>`).join("") + "</div></div>";
  host.append(bar);
  const at = name => bar.querySelector(".vein-" + name);
  const seek = at("seek"), chip = at("chip"), play = at("play"), mute = at("mute"), volume = at("volume"), time = at("time");
  const stop = new AbortController(), on = (el, names, fn) => names.split(" ").forEach(n => el.addEventListener(n, fn, { signal: stop.signal }));

  const view = await pictureStage(host, {
    prefix: "vein", wasm, tints, backend, images: [screen], onError, kind: "",
    label: title + ". Space plays and pauses, arrow keys seek.",
    setup: call => call("film", screen.width, screen.height),
    say: () => "",
    onState: () => {},
  });
  if (!view) { stop.abort(); bar.remove(); video.src = ""; return null; }
  view.canvas.style.cursor = "pointer";

  const long = () => (Number.isFinite(video.duration) ? video.duration : 0);
  function tell() {
    view.send("time", video.currentTime, long());
    if (document.activeElement !== seek || !video.paused) seek.value = long() ? video.currentTime / long() * 1000 : 0;
    seek.setAttribute("aria-valuetext", clock(video.currentTime) + " of " + clock(long()));
    time.textContent = clock(video.currentTime) + " / " + clock(long());
  }
  function look() {
    const paused = video.paused, quiet = video.muted || !video.volume;
    view.send("play", +!paused, video.playbackRate);
    play.innerHTML = icon(paused ? "play" : "pause");
    play.setAttribute("aria-label", paused ? "Play" : "Pause");
    mute.innerHTML = icon(quiet ? "mute" : "loud");
    mute.setAttribute("aria-label", quiet ? "Unmute" : "Mute");
    volume.value = quiet ? 0 : video.volume * 100;
    volume.style.setProperty("--at", volume.value + "%");
    bar.querySelectorAll("[data-rate]").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.rate === video.playbackRate)));
    host.classList.toggle("is-paused", paused);
  }
  function show() {
    paint.drawImage(video, 0, 0);
    view.paintImage(0, screen);
    tell();
  }
  let next = 0;
  const each = video.requestVideoFrameCallback
    ? () => { next = video.requestVideoFrameCallback(() => { show(); each(); }); }
    : () => { next = requestAnimationFrame(() => { if (!video.paused) show(); each(); }); };
  each();
  const toggle = () => (video.paused ? video.play().catch(() => {}) : video.pause());
  const jump = s => { video.currentTime = Math.min(long(), Math.max(0, video.currentTime + s)); };

  on(video, "play pause ratechange volumechange ended", look);
  on(video, "seeked durationchange", show);
  on(view.canvas, "click", toggle);
  on(play, "click", toggle);
  on(mute, "click", () => { if (video.muted || !video.volume) { video.muted = false; if (!video.volume) video.volume = 0.6; } else video.muted = true; });
  on(volume, "input", () => { video.volume = volume.value / 100; video.muted = !+volume.value; });
  on(seek, "input", () => { video.currentTime = seek.value / 1000 * long(); view.send("time", video.currentTime, long()); });
  on(bar, "click", e => { const b = e.target.closest("[data-rate]"); if (b) video.playbackRate = +b.dataset.rate; });
  on(seek, "pointermove", e => {
    const r = seek.getBoundingClientRect(), u = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    view.send("touch", u, 1);
    chip.textContent = clock(u * long());
    chip.style.left = r.left - bar.getBoundingClientRect().left + u * r.width + "px";
    chip.classList.add("on");
  });
  on(seek, "pointerleave pointercancel", () => { view.send("touch", 0.5, 0); chip.classList.remove("on"); });
  on(host, "keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest("button, input")) return;
    const act = { " ": toggle, k: toggle, ArrowLeft: () => jump(-2), ArrowRight: () => jump(2), m: () => mute.click() }[e.key];
    if (act) { e.preventDefault(); act(); }
  });
  look();
  tell();
  if (autoplay && !view.isStill()) video.play().catch(() => {});

  const off = view.remove;
  return Object.assign(view, {
    video, toggle, step: jump,
    remove() {
      stop.abort();
      if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(next); else cancelAnimationFrame(next);
      video.pause();
      video.removeAttribute("src");
      video.load();
      off();
      bar.remove();
    },
  });
}

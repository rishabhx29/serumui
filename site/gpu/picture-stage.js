// What the picture components share: loading and cropping pictures, the canvas, the wheel, and saying what is in front.
import { mount } from "./serum-gpu.js?v=12";

/** Loads `cards[i].image` and crops each to `wide` by `tall` pixels. A picture that fails to load becomes a plain one. */
export function pictures(cards, wide, tall) {
  return Promise.all(cards.map(async card => {
    const canvas = document.createElement("canvas");
    canvas.width = wide;
    canvas.height = tall;
    const c = canvas.getContext("2d");
    c.fillStyle = card.color || "#2a0a0d";
    c.fillRect(0, 0, wide, tall);
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = card.image;
    try {
      await image.decode();
      const k = Math.max(wide / image.naturalWidth, tall / image.naturalHeight);
      const w = image.naturalWidth * k, h = image.naturalHeight * k;
      c.drawImage(image, (wide - w) * (card.focus ?? 0.5), (tall - h) / 2, w, h);
    } catch (_) { console.warn("picture-stage: could not load " + card.image); }
    return canvas;
  }));
}

/** Waits for `fonts`, such as "400 60px Inter". A stylesheet that is still on its way gets two seconds. */
export async function fontsReady(...fonts) {
  const ask = () => Promise.all(fonts.map(f => document.fonts.load(f))).then(got => got.every(faces => faces.length), () => false);
  if (await ask() || document.readyState === "complete") return;
  await Promise.race([new Promise(done => addEventListener("load", done, { once: true })), new Promise(done => setTimeout(done, 2000))]);
  await ask();
}

/** Breaks `text` into lines no wider than `room`, with the font already set on `c`. */
export function wrapText(c, text, room) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    const longer = line ? line + " " + word : word;
    if (line && c.measureText(longer).width > room) { lines.push(line); line = word; } else line = longer;
  }
  return line ? [...lines, line] : lines;
}

/**
 * Puts a component on a canvas inside `host`. `say(state)` returns what is in front as text for screen readers.
 * The wheel moves it sideways only, so the page around it still scrolls. With `wholeWheel` it takes every turn.
 * `kind` is what screen readers call it.
 * Resolves to the mounted view with `remove()`, or null where there is no GPU. Then `host` gets the class `is-fallback`.
 */
export async function pictureStage(host, { prefix, wasm, tints, backend, label, images, setup, onState, onDraw, say, onError, wholeWheel = false, kind = "carousel" }) {
  const canvas = document.createElement("canvas");
  canvas.className = "picture-canvas";
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "group");
  if (kind) canvas.setAttribute("aria-roledescription", kind);
  canvas.setAttribute("aria-label", label);
  const voice = document.createElement("p");
  voice.className = "picture-voice";
  voice.setAttribute("aria-live", "polite");
  host.classList.add("picture-stage");
  host.classList.remove("is-fallback", "is-drawn");
  host.prepend(canvas);
  host.append(voice);

  let view = null, words = "", gone = false;
  const wheel = e => {
    if (e.ctrlKey) return;
    const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
    if (!sideways && !wholeWheel) return;
    e.preventDefault();
    const by = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    view?.send("nudge", by * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1));
  };
  const finger = e => view?.send("touch", +(e.pointerType === "touch"));

  function remove() {
    if (gone) return;
    gone = true;
    canvas.removeEventListener("wheel", wheel);
    canvas.removeEventListener("pointerdown", finger, true);
    view?.dispose();
    canvas.remove();
    voice.remove();
  }
  function failed(error) {
    remove();
    host.classList.add("is-fallback");
    if (onError) onError(error); else console.warn(error);
  }

  const over = state => {
    canvas.style.cursor = state & 512 ? "pointer" : "grab";
    const now = say(state);
    if (now !== words) voice.textContent = words = now;
    onState?.(state, view);
  };
  const drawn = ask => {
    // The canvas is hidden while the browser builds the shaders.
    if (!canvas.style.visibility) host.classList.add("is-drawn");
    onDraw?.(ask);
  };
  try {
    view = await mount(canvas, { wasm, tints, backend, prefix, images, setup, onIndex: over, onDraw: drawn, onError: failed });
  } catch (error) {
    failed(error);
    return null;
  }
  if (!view || gone) { view?.dispose(); return null; }
  canvas.addEventListener("wheel", wheel, { passive: false });
  canvas.addEventListener("pointerdown", finger, true);
  return Object.assign(view, { canvas, remove });
}

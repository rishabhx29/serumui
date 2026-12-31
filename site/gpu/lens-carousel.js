// A row of pictures behind one big tilted lens. Click one and it opens on its own.
import { pictures, pictureStage } from "./picture-stage.js?v=12";

const OPEN = 256, OVER = 512, READY = 1024;

/**
 * Fills `host` with the carousel. `cards` are `{ title, image }`, 1 to 16. `tints` are the page, the glow round the rim
 * and the light in the glass. Drag, use the arrow keys or wheel sideways to move, Enter opens and Escape closes.
 */
export async function lensCarousel(host, { wasm, cards, tints = ["#ffffff", "#009dff", "#ffffff"], backend = "auto", onError } = {}) {
  const make = (tag, name, text = "") => {
    const el = document.createElement(tag);
    el.className = name;
    el.textContent = text;
    return el;
  };
  const title = make("p", "picture-title"), count = make("p", "picture-count"), chip = make("span", "picture-chip", "View");
  const close = make("button", "picture-close", "Close");
  close.type = "button";
  chip.setAttribute("aria-hidden", "true");
  title.setAttribute("aria-hidden", "true");
  count.setAttribute("aria-hidden", "true");
  title.style.opacity = count.style.opacity = "0";
  const extras = [title, count, chip, close];
  const images = await pictures(cards, 720, 960);
  if (!host.isConnected) return null;
  host.append(...extras);

  const pad = n => String(n).padStart(2, "0");
  const view = await pictureStage(host, {
    prefix: "lens", wasm, tints, backend, images, onError,
    label: "Pictures behind a lens. Arrow keys move, Enter opens, Escape closes.",
    setup: call => call("cards", cards.length),
    say: state => state & READY ? cards[state & 255].title + (state & OPEN ? ", open" : "") : "",
    onState(state) {
      const i = state & 255, open = !!(state & OPEN);
      title.textContent = cards[i].title;
      count.textContent = pad(i + 1) + "/" + pad(cards.length);
      title.style.opacity = count.style.opacity = state & READY ? "" : "0";
      chip.classList.toggle("on", !!(state & OVER));
      close.classList.toggle("on", open);
      if (!open && document.activeElement === close) host.querySelector("canvas")?.focus();
    },
  });
  if (!view) { extras.forEach(el => el.remove()); return null; }

  const move = e => {
    const r = host.getBoundingClientRect();
    chip.style.translate = `calc(${e.clientX - r.left}px - 50%) calc(${e.clientY - r.top}px - 50%)`;
  };
  const key = e => {
    if (e.key === "Escape") view.send("focus", 0);
    else if (e.key === "Enter" && e.target === view.canvas) view.send("focus", 1);
  };
  close.onclick = () => view.send("focus", 0);
  host.addEventListener("pointermove", move);
  host.addEventListener("keydown", key);
  const off = view.remove;
  view.remove = () => {
    host.removeEventListener("pointermove", move);
    host.removeEventListener("keydown", key);
    off();
    extras.forEach(el => el.remove());
  };
  return view;
}

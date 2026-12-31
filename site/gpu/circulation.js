// A beating heart that draws blood in from the places on its left and drives it out to those on its right.
import { pictureStage } from "./picture-stage.js?v=12";

const NOWHERE = 99;

/**
 * Fills `host` with the heart and its places. `from` and `to` are `{ title, icon }`, 8 in all, and `icon` is the path data
 * of a 24 by 24 outline. A click on a place cuts its vessel or heals it, and `onChange(place, open)` hears of it.
 * `tints` are the page, the blood and the light.
 */
export async function circulation(host, { wasm, from, to, tints = ["#0a0708", "#c4101d", "#f6ece6"], backend = "auto", onChange, onError } = {}) {
  const places = [...from, ...to];
  if (places.length > 8) throw new Error("circulation: at most 8 places");
  const box = document.createElement("div");
  box.className = "organs";
  const rate = document.createElement("p");
  rate.className = "organ-rate";
  rate.setAttribute("aria-hidden", "true");
  let view = null, last = "";
  const buttons = places.map((place, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "organ";
    b.setAttribute("aria-pressed", "true");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS(svg.namespaceURI, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    path.setAttribute("d", place.icon);
    svg.append(path);
    const name = document.createElement("span");
    name.textContent = place.title;
    b.append(svg, name);
    b.onclick = () => set(i, b.getAttribute("aria-pressed") !== "true");
    const over = () => view?.send("over", i), out = () => view?.send("over", NOWHERE);
    b.onpointerenter = over;
    b.onpointerleave = out;
    b.onfocus = over;
    b.onblur = out;
    return b;
  });
  function set(i, open) {
    if (!view || !buttons[i]) return;
    buttons[i].setAttribute("aria-pressed", String(open));
    view.send("cut", i, +!open);
    onChange?.(places[i], open);
  }
  box.append(...buttons);
  host.append(box, rate);
  view = await pictureStage(host, {
    prefix: "heart", wasm, tints, backend, images: [], onError, kind: "",
    label: "A heart joined to " + places.map(p => p.title).join(", "),
    setup: call => call("join", from.length, to.length),
    say: () => "",
    onState(state) { rate.textContent = (state >>> 16) + " bpm"; },
    onDraw(ask) {
      const spots = buttons.map((_, i) => ask("place", i));
      const now = spots.join();
      if (now === last) return;
      last = now;
      spots.forEach((at, i) => { buttons[i].style.transform = `translate(${at >>> 16}px, ${at & 65535}px) translate(-50%, -50%)`; });
      box.classList.add("on");
    },
  });
  if (!view) { box.remove(); rate.remove(); return null; }
  view.canvas.setAttribute("role", "img");
  view.canvas.tabIndex = -1;
  const off = view.remove;
  return Object.assign(view, {
    /** Opens or cuts the vessel of place `i`, counted through `from` and then `to`. */
    set,
    isOpen: i => buttons[i]?.getAttribute("aria-pressed") === "true",
    step(n) { if (n > 0) view.pulse(0.5, 0.5); else places.forEach((_, i) => set(i, true)); },
    remove() { off(); box.remove(); rate.remove(); },
  });
}

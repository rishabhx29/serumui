// A colour picker you mix in: drops of pigment in a dish. More than one drop is a gradient.
import { pictureStage } from "./picture-stage.js?v=12";

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const KINDS = ["Solid", "Linear", "Radial", "Conic"];
const hex = rgb => "#" + rgb.toString(16).padStart(6, "0");

/** The CSS for `colors`, of a kind 0 solid, 1 linear, 2 radial or 3 conic. */
function css(colors, kind, picked) {
  if (!kind || colors.length < 2) return colors[picked] ?? colors[0];
  const list = colors.join(", ");
  return [`linear-gradient(135deg in oklab, ${list})`, `radial-gradient(circle at 35% 30% in oklab, ${list})`, `conic-gradient(in oklab, ${list}, ${colors[0]})`][kind - 1];
}

/**
 * Fills `host` with the mixer. `colors` are up to 5 hex colours to begin with and `onChange({ css, colors, picked })` hears of every change.
 * `tints` are the page, an accent for the controls and the light on the glass.
 */
export async function bloodMixer(host, { wasm, colors = ["#c4101d"], tints = ["#0a0708", "#e02424", "#f6ece6"], backend = "auto", onChange, onError } = {}) {
  host.classList.add("mixer");
  const dish = document.createElement("div");
  dish.className = "mixer-dish";
  const panel = document.createElement("div");
  panel.className = "mixer-panel";
  panel.innerHTML =
    '<div class="mixer-swatch"></div>' +
    '<div class="mixer-kinds" role="group" aria-label="Fill">' + KINDS.map((k, i) => `<button type="button" data-kind="${i}">${k}</button>`).join("") + "</div>" +
    '<div class="mixer-row"><input class="mixer-hex" aria-label="Colour as hex" maxlength="7" spellcheck="false" autocomplete="off">' +
    '<button type="button" class="mixer-copy">Copy CSS</button></div>' +
    '<label class="mixer-light"><span>Lightness</span><input type="range" min="0" max="1000"></label>' +
    '<div class="mixer-shades" role="group" aria-label="Shades">' + STEPS.map(n => `<button type="button" aria-label="Shade ${n}"></button>`).join("") + "</div>" +
    '<div class="mixer-row"><button type="button" class="mixer-add">Add a drop</button><button type="button" class="mixer-out">Take it out</button></div>';
  host.append(dish, panel);
  const at = name => panel.querySelector(".mixer-" + name);
  const swatch = at("swatch"), field = at("hex"), copy = at("copy"), light = panel.querySelector("input[type=range]"), add = at("add"), out = at("out");
  const shades = [...at("shades").children], kinds = [...at("kinds").children];
  let kind = colors.length > 1 ? 1 : 0, raf = 0, last = "", timer = 0;

  const view = await pictureStage(dish, {
    prefix: "mixer", wasm, tints, backend, onError, kind: "", images: [],
    label: "Dish of colour. Arrow keys move the picked drop. Angle is the hue, distance from the middle the strength.",
    say: () => "",
    setup(call) {
      colors.slice(0, 5).forEach((c, i) => {
        if (i) call("add");
        call("put", parseInt(c.slice(1), 16));
      });
      call("pick", 0);
    },
  });
  if (!view) { panel.remove(); return null; }

  /** Reads what Blood has and shows it. Runs every frame, but touches the page only when something changed. */
  function read() {
    raf = requestAnimationFrame(read);
    const state = view.ask("index"), count = state & 255, picked = state >> 8 & 255;
    const list = Array.from({ length: count }, (_, i) => hex(view.ask("rgb", i)));
    const lightness = view.ask("lightness"), now = [list, picked, kind, lightness].join();
    dish.classList.toggle("is-held", !!(state & 65536));
    if (now === last) return;
    last = now;
    const value = css(list, kind, picked);
    swatch.style.background = value;
    if (document.activeElement !== field) field.value = list[picked];
    light.value = lightness;
    light.setAttribute("aria-valuetext", Math.round(lightness / 10) + "%");
    panel.style.setProperty("--picked", list[picked]);
    shades.forEach((b, k) => { b.style.background = b.dataset.hex = hex(view.ask("shade", k)); });
    kinds.forEach((b, k) => { b.setAttribute("aria-pressed", String(k === kind)); });
    add.disabled = count > 4;
    out.disabled = count < 2;
    onChange?.({ css: value, colors: list, picked });
  }
  const put = value => view.send("put", parseInt(value.slice(1), 16));

  panel.addEventListener("click", async e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.kind) {
      kind = +b.dataset.kind;
      // A gradient needs a second colour.
      if (kind && (view.ask("index") & 255) < 2) view.send("add");
    } else if (b === add) { view.send("add"); if (!kind) kind = 1; }
    else if (b === out) { view.send("remove"); if ((view.ask("index") & 255) < 2) kind = 0; }
    else if (b === copy) {
      const { css: text } = value();
      const done = await navigator.clipboard.writeText(text).then(() => true, () => false);
      copy.textContent = done ? "Copied" : "Could not copy";
      clearTimeout(timer);
      timer = setTimeout(() => { copy.textContent = "Copy CSS"; }, 1400);
    } else if (b.dataset.hex) put(b.dataset.hex);
  });
  field.addEventListener("input", () => {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(field.value.trim());
    field.setAttribute("aria-invalid", String(!m));
    if (m) put("#" + (m[1].length === 3 ? [...m[1]].map(c => c + c).join("") : m[1]));
  });
  field.addEventListener("blur", () => { field.setAttribute("aria-invalid", "false"); last = ""; });
  light.addEventListener("input", () => view.send("light", light.value / 1000));
  view.canvas.addEventListener("keydown", e => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!by || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    const step = e.shiftKey ? 0.1 : 0.02;
    view.send("shift", by[0] * step, by[1] * step);
  });

  /** What is mixed now: `{ css, colors, picked }`. */
  function value() {
    const state = view.ask("index"), picked = state >> 8 & 255;
    const list = Array.from({ length: state & 255 }, (_, i) => hex(view.ask("rgb", i)));
    return { css: css(list, kind, picked), colors: list, picked };
  }
  read();
  const off = view.remove;
  return Object.assign(view, { value, put, step: n => view.send(n > 0 ? "add" : "remove"), remove() { cancelAnimationFrame(raf); clearTimeout(timer); off(); dish.remove(); panel.remove(); host.classList.remove("mixer"); } });
}

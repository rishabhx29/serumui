// Sanguis: scrolling drives scenes that serumui.gpu draws. This file only says where each scene is on the page.
import { mount } from "../../gpu/serum-gpu.js?v=9";
import { floodWords } from "../../gpu/flood-words.js?v=9";
import { bloodGlass } from "../../gpu/blood-glass.js?v=9";

const wasm = new URL("../../gpu/serum_gpu.wasm?v=9", import.meta.url).href;
const INK = "#080506", BLOOD = "#c4101d", LIGHT = "#f3ece4", BONE = "#e9e1d6";
const COMMAND = "npx skills add rishabhx29/serumui --skill serumui";
const STEPS = ["NO GARBAGE", "COLLECTOR", "NO LIFETIMES", "TO WRITE", "JUST", "BLOOD"];
const still = matchMedia("(prefers-reduced-motion: reduce)");
const $ = (query) => document.querySelector(query);

const SCENES = {
  eclipse: { prefix: "eclipse", tints: [INK, "#d3121f", LIGHT, BONE], maxDpr: 1.5 },
  flood: {
    prefix: "flood", tints: [BONE, BLOOD, LIGHT], maxDpr: 1.5,
    setup: (call) => { call("faces", STEPS.length); call("scrub", still.matches ? 1 : 0); },
    images: async () => { await document.fonts.load("900 40px Archivo").catch(() => {}); return [floodWords(STEPS)]; },
  },
  silk: { prefix: "silk", tints: [INK, BLOOD, LIGHT] },
  relic: { prefix: "relic", tints: [INK, BLOOD, LIGHT] },
  arcs: { prefix: "arcs", tints: [INK, BLOOD, LIGHT] },
  storm: { prefix: "ink", tints: [INK, BLOOD, LIGHT], setup: (call) => call("select", 1) },
};
const live = {};

async function start(canvas) {
  const name = canvas.dataset.scene, { images, ...scene } = SCENES[name];
  try {
    live[name] = await mount(canvas, { wasm, ...scene, images: images ? await images() : [] });
    update();
  } catch (error) {
    // Without a GPU the words and colours still carry the page.
    console.warn(error);
  }
}

// A scene starts when it is about a screen away, so nothing is built that nobody scrolls to.
// They start one after another, so two never compile in the same moment.
let queue = Promise.resolve();
const near = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    near.unobserve(entry.target);
    queue = queue.then(() => start(entry.target));
  }
}, { rootMargin: "120% 60%" });
// The stairs are what the hole opens onto, so they are made right after it.
const opening = document.querySelectorAll('[data-scene="eclipse"], [data-scene="flood"]');
opening.forEach((canvas) => { queue = queue.then(() => start(canvas)); });
document.querySelectorAll(".rail [data-scene]").forEach((canvas) => near.observe(canvas));

/* ---- scrolling ---- */
const fall = $(".fall"), flood = $(".flood"), organs = $(".organs"), rail = $(".rail"), fill = $(".fill");
fill.innerHTML = fill.textContent.split(" ").map((word) => `<span>${word}</span>`).join(" ");
const words = [...fill.children];

/** How far a tall section has gone past its pinned screen, 0..1. */
function progress(section) {
  const box = section.getBoundingClientRect();
  return Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - innerHeight)));
}

let queued = 0;
function update() {
  queued = 0;
  // The header is dark over the bone page and light everywhere else.
  const stairs = flood.getBoundingClientRect(), open = still.matches ? stairs.top < 40 : progress(fall) > 0.86;
  document.documentElement.dataset.page = open && stairs.bottom > 60 ? "bone" : "ink";
  if (still.matches) {
    words.forEach((word) => word.style.setProperty("--on", 1));
    return;
  }
  const down = progress(fall), poured = progress(flood), across = progress(organs);
  fall.style.setProperty("--p", down);
  flood.style.setProperty("--p", poured);
  organs.style.setProperty("--p", across);
  fall.toggleAttribute("data-done", down === 1);
  // The hole is wide open a little before the flood's page has slid over it.
  live.eclipse?.send("scrub", Math.min(1, down / 0.88));
  live.flood?.send("scrub", Math.max(0, (poured - 0.2) / 0.66));
  const box = fill.getBoundingClientRect(), read = (innerHeight * 0.82 - box.top) / (box.height + innerHeight * 0.22);
  words.forEach((word, i) => word.style.setProperty("--on", read * words.length > i ? 1 : 0));
}
function measure() {
  organs.style.setProperty("--run", Math.max(0, rail.offsetLeft + rail.offsetWidth - innerWidth) + "px");
  update();
}
addEventListener("scroll", () => { queued ||= requestAnimationFrame(update); }, { passive: true });
addEventListener("resize", measure);
document.fonts.ready.then(measure);
measure();

/* ---- the button ---- */
const press = $(".press"), copied = $(".copied"), pool = $(".pool");
let presses = 0;
new IntersectionObserver(([entry], watcher) => {
  if (!entry.isIntersecting) return;
  watcher.disconnect();
  bloodGlass(press, { wasm, tints: [INK, BLOOD, LIGHT], drop: Math.min(720, innerHeight * 0.8) });
}, { rootMargin: "60%" }).observe(press);

press.addEventListener("click", async () => {
  presses++;
  pool.style.setProperty("--pool", Math.min(22, 3 + presses * 2.4));
  const code = Object.assign(document.createElement("code"), { textContent: COMMAND });
  try {
    await navigator.clipboard.writeText(COMMAND);
    copied.replaceChildren("Copied. Paste it in your terminal: ", code);
  } catch {
    copied.replaceChildren("Run this in your terminal: ", code);
  }
});

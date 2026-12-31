// A row of pictures that rides a heartbeat. Move it faster and the heart races.
import { fontsReady, pictures, pictureStage, wrapText } from "./picture-stage.js?v=12";

// The panel's shape, as pulse_reel.blood has it: name, picture, two lines of text.
const WIDE = 960, TALL = WIDE * 0.99, HEAD = WIDE * 0.11, PICTURE = WIDE * 0.675;

function words({ title, text = "" }, ink, soft, font) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDE;
  canvas.height = Math.round(TALL);
  const c = canvas.getContext("2d");
  c.textBaseline = "top";
  c.fillStyle = ink;
  c.font = `500 58px ${font}`;
  c.fillText(title, 2, 16);
  c.fillStyle = soft;
  c.font = `400 42px ${font}`;
  wrapText(c, text, WIDE * 0.86).slice(0, 2).forEach((line, i) => c.fillText(line, 2, HEAD + PICTURE + 42 + i * 56));
  return canvas;
}

/**
 * Fills `host` with the reel. `cards` are `{ title, text, image }`, 1 to 16. `tints` are the page, the trace and the light.
 * `ink` and `soft` are the colours of the names and the text under the pictures.
 */
export async function pulseReel(host, { wasm, cards, tints = ["#0a0708", "#e02424", "#f6ece6"], ink = "#f6ece6", soft = "#b9a8a4", backend = "auto", onError } = {}) {
  const font = getComputedStyle(host).fontFamily;
  await fontsReady("500 58px " + font);
  const images = await pictures(cards, WIDE, Math.round(PICTURE));
  if (!host.isConnected) return null;
  const rate = document.createElement("p");
  rate.className = "picture-rate";
  rate.style.margin = "0";
  rate.setAttribute("aria-hidden", "true");
  rate.innerHTML = "<b></b><span>bpm</span>";
  host.append(rate);
  const view = await pictureStage(host, {
    prefix: "reel", wasm, tints, backend, onError,
    images: [...images, ...cards.map(card => words(card, ink, soft, font))],
    label: "Pictures on a heartbeat. Arrow keys move.",
    setup: call => call("cards", cards.length),
    say: state => cards[state & 255].title,
    onState: state => { rate.firstChild.textContent = state >> 16; },
  });
  if (!view) { rate.remove(); return null; }
  const off = view.remove;
  view.remove = () => { off(); rate.remove(); };
  return view;
}

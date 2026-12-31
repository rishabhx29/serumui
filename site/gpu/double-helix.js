// Two strands of pictures wound round each other like DNA. Click one and the strands unzip to let it out.
import { pictures, pictureStage } from "./picture-stage.js?v=12";

const OPEN = 256;

/** Fills `host` with the helix. `cards` are `{ title, image }`, 2 to 16. `tints` are the page and the two colours of the rungs. */
export async function doubleHelix(host, { wasm, cards, tints = ["#0a0708", "#e02424", "#f6ece6"], backend = "auto", onError } = {}) {
  const images = await pictures(cards, 1120, 700);
  if (!host.isConnected) return null;
  const view = await pictureStage(host, {
    prefix: "helix", wasm, tints, backend, images, onError,
    label: "Pictures on a double helix. Arrow keys turn it, Enter brings one out, Escape puts it back.",
    setup: call => call("cards", cards.length),
    // It turns by itself, so only a picture that is out is worth saying.
    say: state => state & OPEN ? cards[state & 255].title : "",
  });
  if (!view) return null;
  const key = e => {
    if (e.key === "Escape") view.send("focus", 0);
    else if (e.key === "Enter") view.send("focus", 1);
  };
  view.canvas.addEventListener("keydown", key);
  return view;
}

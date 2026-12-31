// Pages stand in a pool of blood. Each one tips over, slaps down, sends rings across and sinks.
import { pictures, pictureStage } from "./picture-stage.js?v=12";

/** Fills `host` with the deck. `cards` are `{ title, image }`, 1 to 16. `tints` are the page, the blood and the light on it. */
export async function bloodDeck(host, { wasm, cards, tints = ["#0a0708", "#c4101d", "#f6ece6"], backend = "auto", onError } = {}) {
  const images = await pictures(cards, 1120, 700);
  if (!host.isConnected) return null;
  return pictureStage(host, {
    prefix: "deck", wasm, tints, backend, images, onError,
    label: "Pages in a pool. Click or use the arrow keys to turn them.",
    setup: call => call("cards", cards.length),
    say: state => cards[state & 255].title,
  });
}

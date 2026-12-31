// A row of pictures that are born as round cells, pinch off from one another and grow into pictures.
import { pictures, pictureStage } from "./picture-stage.js?v=12";

/** Fills `host` with the row. `cards` are `{ title, text, image }`, 1 to 16. `tints` are the page, the cells and their light. */
export async function mitosisRow(host, { wasm, cards, tints = ["#0a0708", "#c4101d", "#f6ece6"], backend = "auto", onError } = {}) {
  const images = await pictures(cards, 1000, 940);
  if (!host.isConnected) return null;
  const words = document.createElement("div");
  words.className = "cell-words";
  words.setAttribute("aria-hidden", "true");
  words.innerHTML = '<p class="cell-number"></p><p class="cell-title"></p><p class="cell-text"></p>';
  const parts = [...words.children];
  host.append(words);
  let named = -1;
  const view = await pictureStage(host, {
    prefix: "mitosis", wasm, tints, backend, images, onError,
    label: "Pictures that grow from cells. Arrow keys move the row.",
    setup: call => call("cards", cards.length),
    say: state => cards[state & 255].title,
    onState(state) {
      const i = state & 255;
      if (i === named) return;
      named = i;
      [String(i + 1).padStart(2, "0"), cards[i].title, cards[i].text ?? ""].forEach((text, k) => { parts[k].textContent = text; });
      // Starts the entrance again.
      words.classList.remove("on");
      void words.offsetWidth;
      words.classList.add("on");
    },
    onDraw(ask) {
      const at = ask("corner");
      words.style.visibility = at ? "" : "hidden";
      if (!at) return;
      // A picture that is leaving keeps its name on the stage.
      const x = Math.max(8, Math.min((at >>> 16) - 1000, host.clientWidth - words.offsetWidth - 8));
      const y = Math.min((at & 65535) - 1000, host.clientHeight - words.offsetHeight - 20);
      words.style.transform = `translate(${x}px, ${-y - 12}px)`;
    },
  });
  if (!view) { words.remove(); return null; }
  const off = view.remove;
  view.remove = () => { off(); words.remove(); };
  return view;
}

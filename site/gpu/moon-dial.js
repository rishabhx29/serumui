// Pictures stand round the rim of a blood moon and turn past like the numbers of a clock.
import { pictures, pictureStage } from "./picture-stage.js?v=12";

/** Fills `host` with the dial. `cards` are `{ title, text, image }`, 1 to 16. `tints` are the page, the moon and the light on it. */
export async function moonDial(host, { wasm, cards, tints = ["#0a0708", "#c4101d", "#f6ece6"], backend = "auto", onError } = {}) {
  const images = await pictures(cards, 960, 600);
  if (!host.isConnected) return null;
  const words = document.createElement("div");
  words.className = "dial-words";
  words.setAttribute("aria-hidden", "true");
  words.innerHTML = '<p class="dial-number"></p><p class="dial-title"></p><p class="dial-text"></p>';
  const parts = [...words.children];
  host.append(words);
  // The measure Dial.plan lays the ring out with.
  const sizes = new ResizeObserver(() => words.style.setProperty("--unit", Math.min(host.clientHeight, host.clientWidth / 1.5) + "px"));
  sizes.observe(host);
  let front = -1;
  const view = await pictureStage(host, {
    prefix: "dial", wasm, tints, backend, images, onError,
    label: "Pictures round a moon. Arrow keys turn it.",
    setup: call => call("cards", cards.length),
    say: state => cards[state & 255].title,
    onState(state) {
      const i = state & 255;
      if (i === front) return;
      front = i;
      const two = n => String(n).padStart(2, "0");
      [two(i + 1) + " / " + two(cards.length), cards[i].title, cards[i].text ?? ""].forEach((text, k) => { parts[k].textContent = text; });
      // Starts the entrance again.
      words.classList.remove("on");
      void words.offsetWidth;
      words.classList.add("on");
    },
  });
  if (!view) { sizes.disconnect(); words.remove(); return null; }
  const off = view.remove;
  view.remove = () => { off(); sizes.disconnect(); words.remove(); };
  return view;
}

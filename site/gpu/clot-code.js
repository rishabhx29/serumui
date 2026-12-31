// Blood cells drift loose until they are called, then clot into a QR code that scans.
import { pictureStage } from "./picture-stage.js?v=12";

const ARRIVALS = ["clot", "beat", "drip", "vein"];

/**
 * Fills `host` with the code for `text`, up to 213 bytes. `arrival` is "clot", "beat", "drip" or "vein".
 * `tints` are the page, the blood and the plate. Keep the plate light and the blood dark, or readers will not see it.
 * `onReady(ready)` hears when the code can be scanned and when it no longer can.
 */
export async function clotCode(host, { wasm, text, shown = false, arrival = "clot", tints = ["#0a0708", "#c4101d", "#f8f0ea"], backend = "auto", onReady, onError } = {}) {
  let words = text, size = 0, ready = false;
  const write = (call, value) => {
    for (const b of new TextEncoder().encode(value)) call("byte", b);
    return call("make");
  };
  const view = await pictureStage(host, {
    prefix: "code", wasm, tints, backend, images: [], onError, kind: "",
    label: "QR code",
    setup(call) {
      call("arrival", Math.max(0, ARRIVALS.indexOf(arrival)));
      size = write(call, words);
      if (!size) throw new Error("clot-code: the text is longer than 213 bytes");
      if (shown) call("show", 1);
    },
    say: state => (state & 1 ? "QR code for " + words : state & 2 ? "" : "The code is hidden"),
    onState(state) {
      if (ready === !!(state & 1)) return;
      ready = !ready;
      onReady?.(ready);
    },
  });
  if (!view) return null;
  view.canvas.setAttribute("role", "img");
  view.canvas.tabIndex = -1;
  view.canvas.style.cursor = "pointer";
  return Object.assign(view, {
    show(on = true) { shown = on; view.send("show", +on); },
    isShown: () => shown,
    setArrival(name) { view.send("arrival", Math.max(0, ARRIVALS.indexOf(name))); },
    /** Makes a code of another text. Returns false, and keeps the old one, when it is too long. */
    setText(value) {
      if (!write((name, ...args) => view.ask(name, ...args), value)) return false;
      words = value;
      view.send("show", +shown);
      return true;
    },
    step(n) { view.show(n > 0); },
  });
}

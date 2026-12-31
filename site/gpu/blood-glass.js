// Fills a button with blood behind glass. Every press makes it run over and drip.
import { mount } from "./serum-gpu.js?v=10";

const SIDE = 26, ABOVE = 14;

/**
 * Dresses `button`, which stays a normal button with its own label and clicks. `drop` is how far drips can fall,
 * in CSS pixels. `tints` are base, accent and light. Resolves to the mounted scene, or null where there is no GPU;
 * the button then keeps its plain CSS look.
 */
export async function bloodGlass(button, { wasm, tints, backend = "auto", drop = 260 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "absolute", left: -SIDE + "px", top: -ABOVE + "px", width: `calc(100% + ${SIDE * 2}px)`,
    height: `calc(100% + ${ABOVE + drop}px)`, maxWidth: "none", pointerEvents: "none", zIndex: 0,
  });
  button.classList.add("blood-glass");
  button.prepend(canvas);

  // The button's own size, before any transform on it or around it.
  const shape = send => {
    const w = button.offsetWidth / 2, h = button.offsetHeight / 2;
    send("shape", SIDE + w, ABOVE + h, w, h);
  };
  let world;
  try {
    world = await mount(canvas, { wasm, tints, backend, prefix: "glass", transparent: true, setup: shape, onError: undress });
  } catch (error) {
    undress(error);
    return null;
  }
  if (!world) return null;
  button.dataset.live = "";

  let last = 0;
  const move = e => { if (last) world.send("sway", (e.clientX - last) * -0.004); last = e.clientX; };
  const leave = () => { last = 0; };
  // A key press has no place, so it spills from the middle.
  const press = e => {
    const r = button.getBoundingClientRect();
    world.send("pulse", e.detail ? (e.clientX - r.left) / r.width : 0.5, 0.5);
  };
  const sizes = new ResizeObserver(() => shape(world.send));
  sizes.observe(button);
  button.addEventListener("pointermove", move);
  button.addEventListener("pointerleave", leave);
  button.addEventListener("click", press);

  function undress(error) {
    canvas.remove();
    delete button.dataset.live;
    if (error) console.warn(error);
  }
  return Object.assign(world, {
    remove() {
      sizes.disconnect();
      button.removeEventListener("pointermove", move);
      button.removeEventListener("pointerleave", leave);
      button.removeEventListener("click", press);
      world.dispose();
      undress();
    },
  });
}

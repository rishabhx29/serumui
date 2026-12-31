// A shelf of books. Click one: it comes out, falls open, and its first lines write themselves in blood.
import { fontsReady, pictureStage, wrapText } from "./picture-stage.js?v=12";

// The book's shape and the lines on a page, as blood_library.blood has them.
const TALL = 1024, WIDE = Math.round(TALL * 0.68), LINES = 12;
const OPEN = 256, WRITTEN = 1024;
const SERIF = '"Instrument Serif", Georgia, serif';

function sheet(wide, tall, color) {
  const canvas = document.createElement("canvas");
  canvas.width = wide;
  canvas.height = tall;
  const c = canvas.getContext("2d");
  if (color) {
    c.fillStyle = color;
    c.fillRect(0, 0, wide, tall);
    // Cloth: a fine weave, darker along the edges.
    c.globalAlpha = 0.05;
    c.fillStyle = "#fff";
    for (let y = 0; y < tall; y += 4) c.fillRect(0, y, wide, 1);
    c.fillStyle = "#000";
    for (let x = 0; x < wide; x += 4) c.fillRect(x, 0, 1, tall);
    c.globalAlpha = 1;
  }
  return [canvas, c];
}

function fit(c, text, weight, size, room) {
  do c.font = `${weight} ${size}px ${SERIF}`; while (c.measureText(text).width > room && (size -= 2) > 12);
  return size;
}

function spine(book, foil) {
  const wide = Math.round(TALL * book.thick), [canvas, c] = sheet(wide, TALL, book.color);
  const round = c.createLinearGradient(0, 0, wide, 0);
  [[0, "#0009"], [0.18, "#0000"], [0.36, "#ffffff2e"], [0.6, "#0000"], [1, "#000a"]].forEach(([at, color]) => round.addColorStop(at, color));
  c.fillStyle = round;
  c.fillRect(0, 0, wide, TALL);
  c.fillStyle = foil;
  for (const y of [52, 64, TALL - 66, TALL - 54]) c.fillRect(0, y, wide, 3);
  c.save();
  c.translate(wide / 2, 0);
  c.rotate(Math.PI / 2);
  c.textBaseline = "middle";
  fit(c, book.title, 400, Math.min(76, wide * 0.62), TALL * 0.56);
  c.fillText(book.title, 104, 0);
  c.textAlign = "right";
  c.globalAlpha = 0.8;
  const name = book.author.split(" ").pop();
  fit(c, name, 400, Math.min(42, wide * 0.38), TALL * 0.24);
  c.fillText(name, TALL - 96, 0);
  c.restore();
  return canvas;
}

/** One drop, with its middle at (x, y). */
function drop(c, x, y, r) {
  c.beginPath();
  c.moveTo(x, y - r * 1.9);
  c.bezierCurveTo(x + r * 0.35, y - r * 0.95, x + r, y - r * 0.45, x + r, y + r * 0.15);
  c.arc(x, y + r * 0.15, r, 0, Math.PI);
  c.bezierCurveTo(x - r, y - r * 0.45, x - r * 0.35, y - r * 0.95, x, y - r * 1.9);
  c.fill();
}

function cover(book, foil) {
  const [canvas, c] = sheet(WIDE, TALL, book.color);
  const light = c.createLinearGradient(0, 0, WIDE, TALL);
  light.addColorStop(0, "#ffffff24");
  light.addColorStop(0.5, "#0000");
  light.addColorStop(1, "#0007");
  c.fillStyle = light;
  c.fillRect(0, 0, WIDE, TALL);
  c.fillStyle = "#0004";
  c.fillRect(34, 0, 8, TALL);
  c.strokeStyle = c.fillStyle = foil;
  c.lineWidth = 3;
  c.strokeRect(72, 48, WIDE - 116, TALL - 96);
  c.lineWidth = 1;
  c.strokeRect(82, 58, WIDE - 136, TALL - 116);
  const mid = (72 + WIDE - 44) / 2;
  c.textAlign = "center";
  c.font = `400 92px ${SERIF}`;
  const lines = wrapText(c, book.title, WIDE - 190);
  const size = fit(c, lines.reduce((a, b) => (b.length > a.length ? b : a)), 400, 92, WIDE - 180);
  lines.forEach((line, i) => c.fillText(line, mid, 210 + i * size));
  drop(c, mid, TALL * 0.64, 40);
  c.font = `400 38px ${SERIF}`;
  c.fillText(book.author, mid, TALL - 110);
  return canvas;
}

function plate(book, ink) {
  const [canvas, c] = sheet(WIDE, TALL);
  c.fillStyle = ink;
  drop(c, WIDE / 2, TALL * 0.38, 74);
  c.textAlign = "center";
  fit(c, book.title, 400, 56, WIDE - 130);
  c.fillText(book.title, WIDE / 2, TALL * 0.56);
  c.globalAlpha = 0.7;
  c.font = `400 34px ${SERIF}`;
  c.fillText(String(book.year), WIDE / 2, TALL * 0.62);
  return canvas;
}

function page(book, ink) {
  const [canvas, c] = sheet(WIDE, TALL), row = TALL / LINES, left = 74, room = WIDE - left - 52;
  c.fillStyle = ink;
  c.textBaseline = "middle";
  // Every line stays inside its own row, because the pen writes row by row.
  let size = 62, lines;
  do { c.font = `italic 400 ${size}px ${SERIF}`; lines = wrapText(c, book.text, room); } while (lines.length > LINES - 3 && (size -= 2) > 20);
  const top = Math.floor((LINES - lines.length) / 2);
  lines.forEach((line, i) => c.fillText(line, left, row * (top + i + 0.5)));
  return canvas;
}

/**
 * Fills `host` with the shelf. `books` are `{ title, author, year, text, color, thick }`, 1 to 16; `text` is what gets written
 * and `thick` the thickness over the height. `tints` are the page, the accent and the light. `ink` is the writing.
 */
export async function bloodLibrary(host, { wasm, books, tints = ["#0a0708", "#e02424", "#f6ece6"], ink = "#9c0b18", foil = "#e9cf9b", backend = "auto", onError } = {}) {
  await fontsReady('400 60px "Instrument Serif"', 'italic 400 60px "Instrument Serif"');
  if (!host.isConnected) return null;
  const view = await pictureStage(host, {
    prefix: "shelf", wasm, tints, backend, onError,
    images: [spine, cover, plate, page].flatMap((paint, i) => books.map(book => paint(book, i < 2 ? foil : ink))),
    label: "A shelf of books. Arrow keys and Enter open them, Escape puts one back.",
    setup(call) {
      call("cards", books.length);
      books.forEach((book, i) => call("book", i, parseInt(book.color.slice(1), 16), book.thick));
    },
    say(state) {
      const book = books[state & 255];
      if (!(state & OPEN)) return "";
      return `${book.title}, ${book.author}` + (state & WRITTEN ? `. ${book.text}` : "");
    },
  });
  if (!view) return null;
  view.canvas.addEventListener("keydown", e => {
    if (e.key === "Escape") view.send("focus", 0);
    else if (e.key === "Enter") view.send("focus", 1);
  });
  return view;
}

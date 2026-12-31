// The picture serumui.gpu's blood flood reads its words from: one row for each face of the stairs.
/** Paints `words` in white. The first lies on the top tread, the next stands on the riser below it, and so on. */
export function floodWords(words, { font = 'Archivo, "Arial Black", sans-serif', weight = 900, stretch = "expanded", size = 0.98 } = {}) {
  const row = 256, canvas = document.createElement("canvas");
  canvas.width = row * 8;
  canvas.height = row * words.length;
  const c = canvas.getContext("2d");
  c.fillStyle = "#fff";
  c.textAlign = "center";
  words.forEach((word, i) => {
    c.font = weight + " 200px " + font;
    if ("fontStretch" in c) c.fontStretch = stretch;
    const m = c.measureText(word), tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    // As tall as the step, and never wider than the picture.
    const s = Math.min((row * size * 0.86) / tall, (row * 7.7) / m.width);
    c.save();
    c.translate(row * 4, row * (i + 0.5));
    c.scale(s, s);
    c.fillText(word, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    c.restore();
  });
  return canvas;
}

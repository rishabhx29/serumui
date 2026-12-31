/* Group A — faithful web demos (tilt_card, ascii_art, cards_block,
   text_hover_effect, comet_card, container_text_flip, draggable_card, footer_four_grids) */
(function () {
  "use strict";

  window.V04_DEMOS = Object.assign(window.V04_DEMOS || {}, {});

  var uidCounter = 0;
  function uid(prefix) {
    uidCounter += 1;
    return "rv-" + prefix + "-" + uidCounter;
  }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function makeLifecycle(d) {
    if (typeof d._rvCleanup === "function") {
      try { d._rvCleanup(); } catch (e) { /* noop */ }
      d._rvCleanup = null;
    }
    var cleanups = [];
    var done = false;
    return {
      on: function (target, ev, fn, opts) {
        if (!target) return;
        target.addEventListener(ev, fn, opts);
        cleanups.push(function () { target.removeEventListener(ev, fn, opts); });
      },
      add: function (fn) { cleanups.push(fn); },
      finish: function () {
        var run = function () {
          if (done) return;
          done = true;
          cleanups.forEach(function (fn) { try { fn(); } catch (e) { /* noop */ } });
          cleanups = [];
          if (d._rvCleanup === run) d._rvCleanup = null;
        };
        d._rvCleanup = run;
        return run;
      }
    };
  }

  /* ─────────────────────────────────────────────────────────────────────────
     1. tilt_card — 3D Card Effect 
  ───────────────────────────────────────────────────────────────────────── */
  var TILT_ART_SVG = '<img src="assets/cyber.webp" alt="Rain-slicked crimson Tokyo rooftop" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">';

  var tilt_card = {
    html: function () {
      return '<div class="stage-inner rv-tilt-stage" id="d">' +
        '<div class="rv-tilt-persp">' +
          '<div class="rv-tilt-rot rv-tilt-body" data-rot>' +
            '<div class="rv-tilt-sheen"></div>' +
            '<div class="rv-tilt-item rv-tilt-z50">' +
              '<h3 class="rv-tilt-title">Make things float in air</h3>' +
              '<p class="rv-tilt-sub">Hover over this card to unleash the power of CSS perspective</p>' +
            '</div>' +
            '<div class="rv-tilt-item rv-tilt-z80">' +
              '<div class="rv-tilt-hero">' + TILT_ART_SVG + '</div>' +
            '</div>' +
            '<div class="rv-tilt-bottom">' +
              '<div class="rv-tilt-item rv-tilt-z30"><button type="button" class="rv-tilt-cta-dark" data-try>Try now →</button></div>' +
              '<div class="rv-tilt-item rv-tilt-z30"><button type="button" class="rv-tilt-cta-ghost" data-sign>Sign up</button></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="rv-out mono" data-out>Hover card to lift Z layers (50 / 80 / 30px) · /25° rotation</div>' +
      '</div>';
    },
    mount: function (d, out) {
      var lc = makeLifecycle(d);
      var persp = d.querySelector(".rv-tilt-persp");
      var rot = d.querySelector("[data-rot]");
      var tryBtn = d.querySelector("[data-try]");
      var signBtn = d.querySelector("[data-sign]");
      var entered = false;

      lc.on(persp, "mouseenter", function () {
        entered = true;
        rot.classList.add("rv-is-entered");
        out("tilt_card: isMouseEntered = true · translateZ(50/80/30px) active");
      });
      lc.on(persp, "mousemove", function (e) {
        var r = rot.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var z = window.PreviewZoom.scale(rot);
        var x = (e.clientX - r.left - r.width / 2) / z / 25;
        var y = (e.clientY - r.top - r.height / 2) / z / 25;
        rot.style.transform = "rotateY(" + x.toFixed(2) + "deg) rotateX(" + y.toFixed(2) + "deg)";
        rot.style.setProperty("--rv-sx", (((e.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
        rot.style.setProperty("--rv-sy", (((e.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
        if (entered) out("rotateY(" + x.toFixed(1) + "deg) rotateX(" + y.toFixed(1) + "deg) · Z-lift 50/80/30");
      });
      lc.on(persp, "mouseleave", function () {
        entered = false;
        rot.classList.remove("rv-is-entered");
        rot.style.transform = "rotateY(0deg) rotateX(0deg)";
        out("tilt_card: reset to rotateY(0deg) rotateX(0deg)");
      });
      lc.on(tryBtn, "click", function (e) {
        e.stopPropagation();
        out("message emitted: .TryNow → Try now clicked");
      });
      lc.on(signBtn, "click", function (e) {
        e.stopPropagation();
        out("message emitted: .SignUp → Sign up clicked");
      });
      return lc.finish();
    }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     2. ascii_art — Live 3D & Image-to-ASCII Renderer
  ───────────────────────────────────────────────────────────────────────── */
  var ASCII_CHARSETS = {
    standard: " .:-=+*#%@",
    blocks: " ░▒▓█",
    dots: " ·•●",
    binary: " 01",
    minimal: " .-+#"
  };
  var MATRIX_CHARS = "01/\\|+*=<>#";

  function drawAsciiArtwork(kind) {
    var c = document.createElement("canvas");
    c.width = 320;
    c.height = 320;
    var g = c.getContext("2d");
    g.fillStyle = "#000000";
    g.fillRect(0, 0, 320, 320);

    if (kind === "drop") {
      // High-contrast SerumUI split-drop emblem with arterial depth
      var glow = g.createRadialGradient(160, 178, 18, 160, 178, 152);
      glow.addColorStop(0, "rgba(232,96,91,0.34)");
      glow.addColorStop(0.55, "rgba(180,28,34,0.12)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = glow;
      g.fillRect(0, 0, 320, 320);

      // Outer subtle precision ring
      g.strokeStyle = "rgba(255,255,255,0.22)";
      g.lineWidth = 3;
      g.beginPath();
      g.arc(160, 170, 134, 0, Math.PI * 2);
      g.stroke();

      // Main crimson drop half
      var dg = g.createRadialGradient(128, 150, 12, 155, 185, 145);
      dg.addColorStop(0, "#ffffff");
      dg.addColorStop(0.28, "#ff7a75");
      dg.addColorStop(0.68, "#d92626");
      dg.addColorStop(1, "#4c0b0e");
      g.fillStyle = dg;
      g.beginPath();
      g.moveTo(160, 32);
      g.bezierCurveTo(160, 32, 66, 138, 66, 200);
      g.bezierCurveTo(66, 249, 104, 286, 151, 290);
      g.lineTo(151, 154);
      g.lineTo(246, 196);
      g.bezierCurveTo(236, 138, 160, 32, 160, 32);
      g.closePath();
      g.fill();

      // Secondary crisp silver/white shard
      var sg = g.createLinearGradient(170, 188, 250, 286);
      sg.addColorStop(0, "#ffffff");
      sg.addColorStop(0.6, "#d4d4d8");
      sg.addColorStop(1, "#52525b");
      g.fillStyle = sg;
      g.beginPath();
      g.moveTo(173, 188);
      g.lineTo(173, 289);
      g.bezierCurveTo(214, 283, 249, 252, 254, 220);
      g.closePath();
      g.fill();
    } else if (kind === "orb") {
      // Shaded planetary orb with tilted double orbital ring
      var bgGlow = g.createRadialGradient(160, 160, 30, 160, 160, 155);
      bgGlow.addColorStop(0, "rgba(224,36,36,0.22)");
      bgGlow.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = bgGlow;
      g.fillRect(0, 0, 320, 320);

      // Back ring arc
      g.save();
      g.translate(160, 160);
      g.rotate(-0.42);
      g.strokeStyle = "rgba(255,255,255,0.42)";
      g.lineWidth = 7;
      g.beginPath();
      g.ellipse(0, 0, 138, 36, 0, Math.PI, Math.PI * 2);
      g.stroke();
      g.restore();

      // Sphere body
      var sp = g.createRadialGradient(124, 118, 10, 160, 160, 96);
      sp.addColorStop(0, "#ffffff");
      sp.addColorStop(0.24, "#ffd1cf");
      sp.addColorStop(0.55, "#c93b41");
      sp.addColorStop(0.84, "#360c13");
      sp.addColorStop(1, "#090406");
      g.fillStyle = sp;
      g.beginPath();
      g.arc(160, 160, 88, 0, Math.PI * 2);
      g.fill();

      // Front ring arc
      g.save();
      g.translate(160, 160);
      g.rotate(-0.42);
      g.strokeStyle = "#ffffff";
      g.lineWidth = 9;
      g.beginPath();
      g.ellipse(0, 0, 138, 36, 0, 0, Math.PI);
      g.stroke();
      g.restore();
    }
    return c;
  }

  function crimsonColor(lum, invert) {
    var v = invert ? (1 - lum) : lum;
    var r, g, b;
    if (v < 0.35) {
      var t = v / 0.35;
      r = Math.round(72 + t * 145);
      g = Math.round(14 + t * 26);
      b = Math.round(18 + t * 26);
    } else if (v < 0.72) {
      var t2 = (v - 0.35) / 0.37;
      r = Math.round(217 + t2 * 31);
      g = Math.round(40 + t2 * 88);
      b = Math.round(44 + t2 * 80);
    } else {
      var t3 = (v - 0.72) / 0.28;
      r = Math.round(248 + t3 * 7);
      g = Math.round(128 + t3 * 120);
      b = Math.round(124 + t3 * 124);
    }
    // Quantize to group color spans cleanly
    r = Math.min(255, Math.round(r / 16) * 16);
    g = Math.min(255, Math.round(g / 16) * 16);
    b = Math.min(255, Math.round(b / 16) * 16);
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function monoColor(lum, invert) {
    var v = invert ? (1 - lum) : lum;
    var c = Math.min(255, Math.max(52, Math.round((0.28 + v * 0.72) * 255)));
    c = Math.min(255, Math.round(c / 16) * 16);
    return "rgb(" + c + "," + c + "," + c + ")";
  }

  var ascii_art = {
    html: function () {
      var charBtns = [["standard", "ASCII"], ["blocks", "Blocks"], ["dots", "Dots"], ["binary", "Binary"], ["minimal", "Minimal"]].map(function (pair) {
        return '<button type="button" class="rv-pill-btn' + (pair[0] === "standard" ? " rv-on" : "") + '" data-cs="' + pair[0] + '">' + pair[1] + '</button>';
      }).join("");
      var artBtns = [["torus", "Torus 3D"], ["drop", "Serum"], ["orb", "Orb"], ["wave", "Wave"]].map(function (pair, i) {
        return '<button type="button" class="rv-pill-btn' + (i === 0 ? " rv-on" : "") + '" data-art="' + pair[0] + '">' + pair[1] + '</button>';
      }).join("");
      var palBtns = [["crimson", "Crimson"], ["mono", "Mono"], ["rgb", "RGB"]].map(function (pair, i) {
        return '<button type="button" class="rv-pill-btn' + (i === 0 ? " rv-on" : "") + '" data-pal="' + pair[0] + '">' + pair[1] + '</button>';
      }).join("");
      var animBtns = [["live", "Live"], ["fade", "Fade"], ["typewriter", "Type"], ["matrix", "Matrix"]].map(function (pair, i) {
        return '<button type="button" class="rv-pill-btn' + (i === 0 ? " rv-on" : "") + '" data-anim="' + pair[0] + '">' + pair[1] + '</button>';
      }).join("");

      return '<div class="stage-inner rv-tilt-stage" id="d">' +
        '<div class="rv-ascii-frame" data-frame>' +
          '<div class="rv-ascii-hd">' +
            '<span class="rv-ascii-hd-l"><b>ASCII</b><span data-meta>TORUS 3D · 78×30</span></span>' +
            '<span class="rv-ascii-hd-r">' +
              '<button type="button" class="rv-ascii-act" data-upload>Upload</button>' +
              '<button type="button" class="rv-ascii-act" data-copy>Copy</button>' +
              '<input type="file" accept="image/*" class="rv-ascii-file" data-file>' +
            '</span>' +
          '</div>' +
          '<div class="rv-ascii-viewport" data-vp>' +
            '<pre class="rv-ascii-pre" data-pre></pre>' +
            '<div class="rv-ascii-scan"></div>' +
            '<div class="rv-ascii-drop-hint">Drop image to convert to ASCII</div>' +
          '</div>' +
        '</div>' +
        '<div class="rv-ascii-controls">' +
          '<div class="rv-ctrl-row">' + artBtns + '<span class="rv-ascii-sep"></span>' + palBtns + '<span class="rv-ascii-sep"></span><button type="button" class="rv-pill-btn" data-invert>Invert</button></div>' +
          '<div class="rv-ctrl-row">' + charBtns + '<span class="rv-ascii-sep"></span>' + animBtns + '</div>' +
        '</div>' +
        '<div class="rv-out mono" data-out>Move cursor to tilt 3D torus · drop or upload any image to convert locally</div>' +
      '</div>';
    },
    mount: function (d, out) {
      var lc = makeLifecycle(d);
      var frame = d.querySelector("[data-frame]");
      var vp = d.querySelector("[data-vp]");
      var pre = d.querySelector("[data-pre]");
      var meta = d.querySelector("[data-meta]");
      var fileInp = d.querySelector("[data-file]");
      var copyBtn = d.querySelector("[data-copy]");
      var uploadBtn = d.querySelector("[data-upload]");
      var invertBtn = d.querySelector("[data-invert]");

      var COLS = 78;
      var ROWS = 30;
      var sampleCanvas = document.createElement("canvas");
      sampleCanvas.width = COLS;
      sampleCanvas.height = ROWS;
      var sctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
      var arts = {
        drop: drawAsciiArtwork("drop"),
        orb: drawAsciiArtwork("orb")
      };

      var state = {
        cs: "standard",
        anim: "live",
        art: "torus",
        pal: "crimson",
        invert: false,
        customImg: null
      };

      var grid = new Array(COLS * ROWS);
      var zbuf = new Float32Array(COLS * ROWS);
      var raf = 0;
      var angleA = 0.65;
      var angleB = 0.25;
      var pointerX = 0;
      var pointerY = 0;
      var lastFrame = 0;
      var plainCache = "";

      function pickChar(lum) {
        var chars = ASCII_CHARSETS[state.cs];
        var v = state.invert ? (1 - lum) : lum;
        if (v < 0.08) return " ";
        var norm = (v - 0.08) / 0.92;
        var idx = Math.min(chars.length - 1, Math.max(0, Math.round(norm * (chars.length - 1))));
        return chars[idx];
      }

      function cellColor(cell) {
        if (state.pal === "mono") return monoColor(cell.lum, state.invert);
        if (state.pal === "rgb" && cell.hasRgb) {
          var r = Math.min(255, Math.round(cell.r * 1.12 + 12));
          var g = Math.min(255, Math.round(cell.g * 1.12 + 12));
          var b = Math.min(255, Math.round(cell.b * 1.12 + 12));
          r = Math.min(255, Math.round(r / 16) * 16);
          g = Math.min(255, Math.round(g / 16) * 16);
          b = Math.min(255, Math.round(b / 16) * 16);
          return "rgb(" + r + "," + g + "," + b + ")";
        }
        return crimsonColor(cell.lum, state.invert);
      }

      function buildHTML(limitFront, matrixProg, matrixSeeds, frameNo) {
        var html = "";
        var plain = [];
        for (var y = 0; y < ROWS; y++) {
          var curColor = null;
          var buf = "";
          var prow = "";
          for (var x = 0; x < COLS; x++) {
            var idx = y * COLS + x;
            var cell = grid[idx];
            var ch = cell.ch;
            var col = null;

            if (limitFront !== null) {
              if (idx >= limitFront) { ch = " "; }
              else if (ch !== " ") { col = idx > limitFront - 42 ? "rgb(255,255,255)" : cellColor(cell); }
            } else if (matrixProg !== null) {
              var s = matrixSeeds[idx];
              if (matrixProg >= s.lock) {
                col = ch === " " ? null : cellColor(cell);
              } else if (matrixProg >= s.start) {
                if (ch === " ") { col = null; }
                else {
                  ch = MATRIX_CHARS[((idx * 31 + frameNo * 17) >>> 0) % MATRIX_CHARS.length];
                  col = "rgb(255,95,90)";
                }
              } else {
                ch = " ";
              }
            } else {
              col = ch === " " ? null : cellColor(cell);
            }

            prow += ch;
            if (col !== curColor) {
              if (buf) html += curColor ? '<span style="color:' + curColor + '">' + buf + '</span>' : buf;
              buf = "";
              curColor = col;
            }
            buf += ch;
          }
          if (buf) html += curColor ? '<span style="color:' + curColor + '">' + buf + '</span>' : buf;
          plain.push(prow);
          if (y < ROWS - 1) html += "\n";
        }
        plainCache = plain.join("\n");
        return html;
      }

      function computeTorus(A, B) {
        for (var i = 0; i < COLS * ROWS; i++) {
          zbuf[i] = 0;
          grid[i] = { ch: " ", lum: 0, r: 0, g: 0, b: 0, hasRgb: false };
        }
        var cA = Math.cos(A), sA = Math.sin(A);
        var cB = Math.cos(B), sB = Math.sin(B);
        var R1 = 1.0, R2 = 2.15, K2 = 5.1;
        var K1y = ROWS * 0.98;
        var K1x = K1y * 1.24; // exact monospace cell aspect compensation

        for (var theta = 0; theta < 6.283; theta += 0.085) {
          var ct = Math.cos(theta), st = Math.sin(theta);
          for (var phi = 0; phi < 6.283; phi += 0.032) {
            var cp = Math.cos(phi), sp = Math.sin(phi);
            var cx = R2 + R1 * ct;
            var cy = R1 * st;
            var x = cx * (cB * cp + sA * sB * sp) - cy * cA * sB;
            var y = cx * (sB * cp - sA * cB * sp) + cy * cA * cB;
            var z = K2 + cA * cx * sp + cy * sA;
            var ooz = 1 / z;
            var xp = Math.floor(COLS / 2 + K1x * ooz * x);
            var yp = Math.floor(ROWS / 2 - K1y * ooz * y * 0.78);
            if (xp < 0 || xp >= COLS || yp < 0 || yp >= ROWS) continue;
            var idx = yp * COLS + xp;
            if (ooz > zbuf[idx]) {
              zbuf[idx] = ooz;
              // Diffuse + subtle Phong highlight
              var nx = cp * ct * cB - cA * ct * sp * sB - sA * st * sB;
              var ny = cp * ct * sB + cA * ct * sp * cB + sA * st * cB;
              var nz = -cA * ct * sp + sA * st;
              var L = cp * ct * sB - cA * ct * sp - sA * st + cB * (cA * st - ct * sA * sp);
              var rawL = Math.max(0, (L + 0.15) / 1.62);
              var lum = Math.max(0.08, Math.min(1, Math.pow(rawL, 1.55)));
              var spec = Math.pow(Math.max(0, (nx * -0.25 + ny * -0.5 + nz * -0.82)), 8) * 0.38;
              lum = Math.min(1, lum + spec);
              // RGB gradient across surface if RGB mode selected
              var cr = Math.round(180 + 75 * (0.5 + 0.5 * st));
              var cg = Math.round(52 + 160 * (0.5 + 0.5 * cp));
              var cb = Math.round(96 + 150 * lum);
              grid[idx] = { ch: pickChar(lum), lum: lum, r: cr, g: cg, b: cb, hasRgb: true };
            }
          }
        }
      }

      function computeWave(t) {
        for (var y = 0; y < ROWS; y++) {
          var ny = (y / ROWS - 0.5) * 2.0;
          for (var x = 0; x < COLS; x++) {
            var nx = (x / COLS - 0.5) * 2.0 * 1.45;
            var dist = Math.hypot(nx - pointerX * 0.6, ny - pointerY * 0.5);
            var h = Math.sin(dist * 7.2 - t * 2.8) * Math.exp(-dist * 0.65);
            var ridge = Math.cos(nx * 2.8 + t * 1.2) * Math.sin(ny * 3.1 - t * 0.9) * 0.32;
            var lum = Math.max(0, Math.min(1, (h + ridge + 0.58) / 1.42));
            if (dist > 1.72) lum *= Math.max(0, 1 - (dist - 1.72) * 2.4);
            var idx = y * COLS + x;
            var cr = Math.round(120 + lum * 135);
            var cg = Math.round(40 + Math.sin(dist * 4 - t) * 55 + lum * 90);
            var cb = Math.round(90 + (1 - lum) * 120 + lum * 55);
            grid[idx] = { ch: pickChar(lum), lum: lum, r: cr, g: cg, b: cb, hasRgb: true };
          }
        }
      }

      function sampleStatic(sourceCanvasOrImg) {
        sctx.fillStyle = "#000000";
        sctx.fillRect(0, 0, COLS, ROWS);
        var sw = sourceCanvasOrImg.width || 320;
        var sh = sourceCanvasOrImg.height || 320;
        // Account for monospace char aspect (~0.62 width/height) so circles stay circular
        var charAspect = 0.62;
        var targetAspect = (COLS * charAspect) / ROWS;
        var srcAspect = sw / sh;
        var dw = COLS, dh = ROWS, dx = 0, dy = 0;
        if (srcAspect > targetAspect) {
          dh = (COLS * charAspect) / srcAspect;
          dy = (ROWS - dh) / 2;
        } else {
          dw = (ROWS * srcAspect) / charAspect;
          dx = (COLS - dw) / 2;
        }
        sctx.drawImage(sourceCanvasOrImg, 0, 0, sw, sh, dx, dy, dw, dh);
        var data = sctx.getImageData(0, 0, COLS, ROWS).data;
        for (var i = 0; i < COLS * ROWS; i++) {
          var r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
          var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          lum = Math.pow(lum, 0.9);
          grid[i] = { ch: pickChar(lum), lum: lum, r: r, g: g, b: b, hasRgb: true };
        }
      }

      function resampleCurrent() {
        if (state.art === "torus") computeTorus(angleA, angleB);
        else if (state.art === "wave") computeWave(lastFrame * 0.001);
        else if (state.art === "custom" && state.customImg) sampleStatic(state.customImg);
        else sampleStatic(arts[state.art] || arts.drop);
      }

      function updateMeta() {
        var name = state.art === "custom" ? "CUSTOM" : (state.art === "torus" ? "TORUS 3D" : state.art.toUpperCase());
        meta.textContent = name + " · " + COLS + "×" + ROWS + " · " + state.pal.toUpperCase();
      }

      function stopLoop() {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
      }

      function startMode(mode) {
        stopLoop();
        updateMeta();
        if (mode === "live" && (state.art === "torus" || state.art === "wave")) {
          var tickLive = function (now) {
            if (now - lastFrame >= 33) {
              lastFrame = now;
              if (state.art === "torus") {
                angleA += 0.032 + pointerY * 0.015;
                angleB += 0.018 + pointerX * 0.018;
                computeTorus(angleA, angleB);
              } else {
                computeWave(now * 0.001);
              }
              pre.innerHTML = buildHTML(null, null, null, 0);
            }
            raf = requestAnimationFrame(tickLive);
          };
          raf = requestAnimationFrame(tickLive);
          return;
        }

        resampleCurrent();
        if (mode === "fade") {
          pre.innerHTML = buildHTML(null, null, null, 0);
          var lines = pre.innerHTML.split("\n");
          pre.innerHTML = lines.map(function (ln) { return '<span style="display:block;opacity:0">' + ln + '</span>'; }).join("");
          var rows = Array.prototype.slice.call(pre.children);
          var delays = rows.map(function (_, ri) { return (ri / ROWS) * 320 + Math.random() * 140; });
          var t0 = performance.now();
          var stepFade = function (now) {
            var el = now - t0, done = true;
            for (var i = 0; i < rows.length; i++) {
              var p = (el - delays[i]) / 380;
              if (p < 1) done = false;
              rows[i].style.opacity = p <= 0 ? "0" : (p >= 1 ? "1" : (1 - Math.pow(1 - p, 3)).toFixed(3));
            }
            if (!done) raf = requestAnimationFrame(stepFade);
            else { raf = 0; pre.innerHTML = buildHTML(null, null, null, 0); }
          };
          raf = requestAnimationFrame(stepFade);
        } else if (mode === "typewriter") {
          var total = COLS * ROWS, t1 = performance.now();
          var stepTw = function (now) {
            var p = Math.min(1, (now - t1) / 900);
            pre.innerHTML = buildHTML(Math.floor(p * (total + 30)), null, null, 0);
            if (p < 1) raf = requestAnimationFrame(stepTw);
            else { raf = 0; pre.innerHTML = buildHTML(null, null, null, 0); }
          };
          raf = requestAnimationFrame(stepTw);
        } else if (mode === "matrix") {
          var seeds = new Array(COLS * ROWS);
          for (var k = 0; k < seeds.length; k++) {
            var h = (((k * 2654435761) >>> 0) % 10000) / 10000;
            var st = ((k % COLS) / COLS) * 0.22 + ((k / COLS | 0) / ROWS) * 0.16 + h * 0.2;
            seeds[k] = { start: st, lock: Math.min(0.95, st + 0.24 + (1 - h) * 0.24) };
          }
          var t2 = performance.now();
          var stepMx = function (now) {
            var p = Math.min(1, (now - t2) / 1150);
            pre.innerHTML = buildHTML(null, p, seeds, Math.floor((now - t2) / 45));
            if (p < 1) raf = requestAnimationFrame(stepMx);
            else { raf = 0; pre.innerHTML = buildHTML(null, null, null, 0); }
          };
          raf = requestAnimationFrame(stepMx);
        } else {
          pre.innerHTML = buildHTML(null, null, null, 0);
        }
      }

      function loadFile(file) {
        if (!file || !file.type.startsWith("image/")) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
          var img = new Image();
          img.onload = function () {
            state.customImg = img;
            state.art = "custom";
            d.querySelectorAll("[data-art]").forEach(function (b) { b.classList.remove("rv-on"); });
            startMode(state.anim === "live" ? "fade" : state.anim);
            out("ascii-art: loaded custom image (" + img.width + "×" + img.height + ")");
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      }

      lc.add(stopLoop);

      lc.on(vp, "pointermove", function (e) {
        var r = vp.getBoundingClientRect();
        pointerX = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
        pointerY = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
      });
      lc.on(vp, "pointerleave", function () { pointerX = 0; pointerY = 0; });

      lc.on(uploadBtn, "click", function () { fileInp.click(); });
      lc.on(fileInp, "change", function () { if (fileInp.files && fileInp.files[0]) loadFile(fileInp.files[0]); });

      lc.on(frame, "dragover", function (e) { e.preventDefault(); frame.classList.add("is-drop"); });
      lc.on(frame, "dragleave", function () { frame.classList.remove("is-drop"); });
      lc.on(frame, "drop", function (e) {
        e.preventDefault();
        frame.classList.remove("is-drop");
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]);
      });

      lc.on(copyBtn, "click", function () {
        if (navigator.clipboard && plainCache) {
          navigator.clipboard.writeText(plainCache).then(function () {
            var old = copyBtn.textContent;
            copyBtn.textContent = "Copied";
            setTimeout(function () { copyBtn.textContent = old; }, 1200);
          }).catch(function () {});
        }
      });

      d.querySelectorAll("[data-art]").forEach(function (btn) {
        lc.on(btn, "click", function () {
          d.querySelectorAll("[data-art]").forEach(function (b) { b.classList.remove("rv-on"); });
          btn.classList.add("rv-on");
          state.art = btn.getAttribute("data-art");
          startMode(state.anim);
          out("ascii-art: source=" + state.art);
        });
      });
      d.querySelectorAll("[data-pal]").forEach(function (btn) {
        lc.on(btn, "click", function () {
          d.querySelectorAll("[data-pal]").forEach(function (b) { b.classList.remove("rv-on"); });
          btn.classList.add("rv-on");
          state.pal = btn.getAttribute("data-pal");
          if (state.anim === "live" && (state.art === "torus" || state.art === "wave")) updateMeta();
          else { startMode("static"); }
          out("ascii-art: palette=" + state.pal);
        });
      });
      d.querySelectorAll("[data-cs]").forEach(function (btn) {
        lc.on(btn, "click", function () {
          d.querySelectorAll("[data-cs]").forEach(function (b) { b.classList.remove("rv-on"); });
          btn.classList.add("rv-on");
          state.cs = btn.getAttribute("data-cs");
          startMode(state.anim === "live" && (state.art === "torus" || state.art === "wave") ? "live" : "static");
          out("ascii-art: charset=" + state.cs);
        });
      });
      d.querySelectorAll("[data-anim]").forEach(function (btn) {
        lc.on(btn, "click", function () {
          d.querySelectorAll("[data-anim]").forEach(function (b) { b.classList.remove("rv-on"); });
          btn.classList.add("rv-on");
          state.anim = btn.getAttribute("data-anim");
          startMode(state.anim);
          out("ascii-art: anim=" + state.anim);
        });
      });
      lc.on(invertBtn, "click", function () {
        state.invert = !state.invert;
        invertBtn.classList.toggle("rv-on", state.invert);
        startMode(state.anim === "live" && (state.art === "torus" || state.art === "wave") ? "live" : "static");
        out("ascii-art: invert=" + state.invert);
      });

      startMode("live");
      return lc.finish();
    }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     3. cards_block — Content Card & Background Overlay Card
  ───────────────────────────────────────────────────────────────────────── */
  var CB_SCENE_1 = '<img src="assets/japan.webp" alt="Mount Fuji at crimson dusk" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">';

  var CB_SCENE_2 = '<img src="assets/cyber.webp" alt="Moody crimson Tokyo skyline" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">';

  var AVATAR_SVG = '<svg viewBox="0 0 34 34" xmlns="http://www.w3.org/2000/svg">' +
    '<defs><linearGradient id="cb-av" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f97316"/><stop offset="100%" stop-color="#be123c"/></linearGradient></defs>' +
    '<rect width="34" height="34" fill="url(#cb-av)"/>' +
    '<circle cx="17" cy="13" r="6" fill="#ffe4d6" opacity=".92"/>' +
    '<path d="M4 34 C6 23 28 23 30 34 Z" fill="#fff1eb" opacity=".95"/>' +
  '</svg>';

  var cards_block = {
    html: function () {
      return '<div class="stage-inner rv-wide" id="d">' +
        '<div class="rv-cb-grid">' +
          '<div class="rv-cb-cell">' +
            '<div class="rv-cb-label">Content Card</div>' +
            '<div class="rv-cb-card rv-cb-content" data-card="Content Card" tabindex="0" role="button">' +
              '<div class="rv-cb-bg rv-cb-zoom">' + CB_SCENE_1 + '</div>' +
              '<div class="rv-cb-dim"></div><div class="rv-cb-scrim-grad"></div>' +
              '<div class="rv-cb-top">' +
                '<div class="rv-cb-author">' +
                  '<div class="rv-cb-avatar">' + AVATAR_SVG + '</div>' +
                  '<div><div class="rv-cb-name">Maya Lindqvist</div><div class="rv-cb-read">4 min read</div></div>' +
                '</div>' +
                '<div class="rv-cb-bookmark"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h12v18l-6-4-6 4V3z"/></svg></div>' +
              '</div>' +
              '<div class="rv-cb-bottom">' +
                '<h3 class="rv-cb-title">Chasing light beyond the ridge</h3>' +
                '<p class="rv-cb-desc">Aurora trails, glacier valleys, and the quiet craft of building interfaces that feel alive.</p>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="rv-cb-cell">' +
            '<div class="rv-cb-label">Background Overlay</div>' +
            '<div class="rv-cb-card rv-cb-overlay" data-card="Background Overlay" tabindex="0" role="button">' +
              '<div class="rv-cb-bg">' + CB_SCENE_2 + '</div>' +
              '<div class="rv-cb-dyn"><canvas data-cb-canvas></canvas></div>' +
              '<div class="rv-cb-scrim-grad"></div>' +
              '<div class="rv-cb-hover-scrim"></div>' +
              '<div class="rv-cb-top"><span class="rv-cb-badge"><i></i>Hover to animate</span></div>' +
              '<div class="rv-cb-bottom">' +
                '<h3 class="rv-cb-title">Motion, on demand</h3>' +
                '<p class="rv-cb-desc">Flowing ribbons and drifting particles emerge beneath a soft overlay.</p>' +
                '<div class="rv-cb-cta">Explore component →</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="rv-out mono" data-out>Hover cards: 500ms scale 1.06 + rgba(0,0,0,0.6) / animated ribbon scene</div>' +
      '</div>';
    },
    mount: function (d, out) {
      var lc = makeLifecycle(d);
      d.querySelectorAll(".rv-cb-card").forEach(function (card) {
        lc.on(card, "click", function () {
          out("cards_block: clicked \"" + card.getAttribute("data-card") + "\" → .SelectCard");
        });
        lc.on(card, "keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            out("cards_block: activated \"" + card.getAttribute("data-card") + "\" via keyboard");
          }
        });
      });
      d.querySelectorAll(".rv-cb-content .rv-cb-bookmark").forEach(function (bm) {
        lc.on(bm, "click", function (e) { e.stopPropagation(); });
      });

      var canvas = d.querySelector("[data-cb-canvas]");
      var ctx = canvas.getContext("2d");
      var raf = 0;
      var particles = [];
      for (var i = 0; i < 34; i++) {
        particles.push({
          x: (i * 67.3) % 340, y: (i * 43.9) % 320,
          r: 1.2 + (i % 4) * 0.9, s: 0.25 + (i % 5) * 0.12,
          c: i % 3 === 0 ? "255,120,90" : (i % 3 === 1 ? "110,231,249" : "196,181,253")
        });
      }
      function resize() {
        var rect = canvas.parentNode.getBoundingClientRect();
        canvas.width = Math.max(10, Math.round(rect.width));
        canvas.height = Math.max(10, Math.round(rect.height));
      }
      resize();
      lc.on(window, "resize", resize);

      var drawRibbon = function (t, baseY, amp, colA, colB, phase) {
        var w = canvas.width, h = canvas.height;
        ctx.beginPath();
        for (var x = -10; x <= w + 10; x += 8) {
          var y = baseY + Math.sin(x * 0.018 + t * 0.0011 + phase) * amp + Math.cos(x * 0.031 - t * 0.0007 + phase) * amp * 0.45;
          if (x === -10) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        for (var x2 = w + 10; x2 >= -10; x2 -= 8) {
          var y2 = baseY + 44 + Math.sin(x2 * 0.016 + t * 0.0013 + phase + 1.4) * (amp * 1.15);
          ctx.lineTo(x2, y2);
        }
        ctx.closePath();
        var g = ctx.createLinearGradient(0, baseY - amp, w, baseY + amp);
        g.addColorStop(0, colA);
        g.addColorStop(1, colB);
        ctx.fillStyle = g;
        ctx.fill();
      };

      var loop = function (t) {
        var w = canvas.width, h = canvas.height;
        var bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, "#1a0b2e");
        bg.addColorStop(0.5, "#3b0f3f");
        bg.addColorStop(1, "#0b1528");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        drawRibbon(t, h * 0.34, 26, "rgba(236,72,153,0.72)", "rgba(99,102,241,0.28)", 0);
        drawRibbon(t, h * 0.5, 32, "rgba(56,189,248,0.62)", "rgba(244,63,94,0.42)", 2.1);
        drawRibbon(t, h * 0.66, 24, "rgba(251,146,60,0.55)", "rgba(139,92,246,0.45)", 4.2);

        particles.forEach(function (p) {
          p.y -= p.s;
          if (p.y < -4) p.y = h + 4;
          ctx.fillStyle = "rgba(" + p.c + ",0.8)";
          ctx.beginPath();
          ctx.arc(p.x + Math.sin(t * 0.001 + p.r) * 6, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        });
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      lc.add(function () { if (raf) cancelAnimationFrame(raf); });
      return lc.finish();
    }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     4. text_hover_effect — TextHoverEffect 
  ───────────────────────────────────────────────────────────────────────── */
  var text_hover_effect = {
    html: function () {
      var u = uid("the");
      var text = "BLOOD";
      return '<div class="stage-inner rv-the-wrap" id="d">' +
        '<div class="rv-the-box" data-box>' +
          '<svg viewBox="0 0 340 120" width="100%" class="rv-svg" data-svg xmlns="http://www.w3.org/2000/svg">' +
            '<defs>' +
              '<linearGradient id="' + u + '-grad" x1="0%" y1="0%" x2="100%" y2="0%">' +
                '<stop offset="0%" stop-color="#eab308"/>' +
                '<stop offset="25%" stop-color="#ef4444"/>' +
                '<stop offset="50%" stop-color="#3b82f6"/>' +
                '<stop offset="75%" stop-color="#06b6d4"/>' +
                '<stop offset="100%" stop-color="#8b5cf6"/>' +
              '</linearGradient>' +
              '<radialGradient id="' + u + '-rg" gradientUnits="userSpaceOnUse" r="72" cx="170" cy="60">' +
                '<stop offset="0%" stop-color="white"/>' +
                '<stop offset="100%" stop-color="black"/>' +
              '</radialGradient>' +
              '<mask id="' + u + '-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="340" height="120">' +
                '<rect x="0" y="0" width="340" height="120" fill="url(#' + u + '-rg)"/>' +
              '</mask>' +
            '</defs>' +
            '<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" class="rv-the-base" style="font:700 76px Helvetica, Arial, sans-serif; fill:transparent; stroke:var(--border)" stroke-width="0.8" opacity="0.5">' + text + '</text>' +
            '<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" class="rv-the-draw" style="font:700 76px Helvetica, Arial, sans-serif; fill:transparent; stroke:var(--text)" stroke-width="0.8" stroke-dasharray="1000" stroke-dashoffset="1000">' + text + '</text>' +
            '<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" style="font:700 76px Helvetica, Arial, sans-serif; fill:transparent" stroke="url(#' + u + '-grad)" stroke-width="1.4" mask="url(#' + u + '-mask)">' + text + '</text>' +
          '</svg>' +
        '</div>' +
        '<div class="rv-ctrl-row">' +
          '<button type="button" class="rv-pill-btn rv-on" data-auto>Auto</button>' +
          '<button type="button" class="rv-pill-btn" data-hover>Hover</button>' +
          '<span class="rv-ctrl-label" style="margin-left:6px">Radial spotlight r=72</span>' +
        '</div>' +
        '<div class="rv-out mono" data-out>Auto Lissajous sweep active · move pointer over letters to take control</div>' +
      '</div>';
    },
    mount: function (d, out) {
      var lc = makeLifecycle(d);
      var svg = d.querySelector("[data-svg]");
      var rg = svg.querySelector("radialGradient");
      var autoBtn = d.querySelector("[data-auto]");
      var hoverBtn = d.querySelector("[data-hover]");
      var autoMode = true;
      var hovered = false;
      var curX = 170, curY = 60;
      var tgtX = 170, tgtY = 60;
      var raf = 0;

      var tickFn = function (now) {
        var t = now * 0.001;
        if (autoMode && !hovered) {
          tgtX = 170 + Math.sin(t * 1.05) * 108;
          tgtY = 60 + Math.sin(t * 1.85) * 26;
        }
        curX += (tgtX - curX) * 0.22;
        curY += (tgtY - curY) * 0.22;
        rg.setAttribute("cx", curX.toFixed(2));
        rg.setAttribute("cy", curY.toFixed(2));
        raf = requestAnimationFrame(tickFn);
      };
      raf = requestAnimationFrame(tickFn);
      lc.add(function () { if (raf) cancelAnimationFrame(raf); });

      var toViewBox = function (clientX, clientY) {
        var r = svg.getBoundingClientRect();
        var scale = Math.min(r.width / 340, r.height / 120) || 1;
        var offX = (r.width - 340 * scale) / 2;
        var offY = (r.height - 120 * scale) / 2;
        return {
          x: Math.max(0, Math.min(340, (clientX - r.left - offX) / scale)),
          y: Math.max(0, Math.min(120, (clientY - r.top - offY) / scale))
        };
      };

      lc.on(svg, "mouseenter", function () {
        hovered = true;
        if (!autoMode) out("text_hover_effect: spotlight follows pointer");
      });
      lc.on(svg, "mousemove", function (e) {
        var p = toViewBox(e.clientX, e.clientY);
        tgtX = p.x; tgtY = p.y;
        if (!autoMode || hovered) {
          out("mask cx=" + p.x.toFixed(0) + " cy=" + p.y.toFixed(0) + " · rainbow gradient reveal");
        }
      });
      lc.on(svg, "mouseleave", function () {
        hovered = false;
        if (autoMode) out("text_hover_effect: auto sweep resumed");
      });
      lc.on(autoBtn, "click", function () {
        autoMode = true;
        autoBtn.classList.add("rv-on");
        hoverBtn.classList.remove("rv-on");
        out("text_hover_effect: automatic sweep enabled");
      });
      lc.on(hoverBtn, "click", function () {
        autoMode = false;
        hoverBtn.classList.add("rv-on");
        autoBtn.classList.remove("rv-on");
        if (!hovered) { tgtX = 170; tgtY = 60; }
        out("text_hover_effect: hover-only mode · sweep paused");
      });
      return lc.finish();
    }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     5. comet_card — CometCard 
        rotateDepth = 17.5, translateDepth = 20, spring tilt + translate + glare
  ───────────────────────────────────────────────────────────────────────── */
  var COMET_ART_SVG = '<img src="assets/comet.webp" alt="Blood moon anime key visual" style="width:100%;height:100%;object-fit:cover;display:block"><div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,6,7,.36) 0%,rgba(6,6,7,0) 34%,rgba(6,6,7,0) 56%,rgba(6,6,7,.82) 100%)"></div>';

  var comet_card = {
    html: function () {
      return '<div class="stage-inner rv-tilt-stage" id="d">' +
        '<div class="rv-comet-stage">' +
          '<div class="rv-comet" data-comet>' +
            '<div class="rv-comet-inner">' +
              '<div class="rv-comet-art">' + COMET_ART_SVG + '</div>' +
              '<div class="rv-comet-top"><span>SERUM</span><span class="rv-comet-tag-r">№ 05 / 17.5°</span></div>' +
              '<div class="rv-comet-bottom">' +
                '<h3 class="rv-comet-title">Comet Card</h3>' +
                '<div class="rv-comet-sub">17.5° spring rotation · radial glare</div>' +
              '</div>' +
            '</div>' +
            '<div class="rv-comet-glare" data-glare></div>' +
          '</div>' +
        '</div>' +
        '<div class="rv-out mono" data-out>Spring 3D tilt: rotateDepth=17.5 · translateDepth=20 · move cursor over card</div>' +
      '</div>';
    },
    mount: function (d, out) {
      var lc = makeLifecycle(d);
      var card = d.querySelector("[data-comet]");
      var glare = d.querySelector("[data-glare]");
      // Spring state for normalized pointer (x, y in [-0.5, 0.5]) and scale delta
      var x = 0, y = 0, vx = 0, vy = 0, s = 0, vs = 0;
      var tx = 0, ty = 0, ts = 0;
      var hovering = false;
      var raf = 0;
      var lastT = 0;

      function render() {
        var rotateX = y * 35;       // [-17.5, 17.5] mapped from y [-0.5, 0.5]
        var rotateY = -x * 35;      // [17.5, -17.5] mapped from x [-0.5, 0.5]
        var translateX = x * 40;    // [-20, 20]
        var translateY = -y * 40;   // [20, -20]
        var scale = 1 + s;          // spring toward 0.05 on hover, 0 on leave
        card.style.transform =
          "translate3d(" + translateX.toFixed(2) + "px," + translateY.toFixed(2) + "px,0) " +
          "rotateX(" + rotateX.toFixed(2) + "deg) rotateY(" + rotateY.toFixed(2) + "deg) " +
          "scale(" + scale.toFixed(4) + ")";
        var gx = Math.max(0, Math.min(100, (x + 0.5) * 100));
        var gy = Math.max(0, Math.min(100, (y + 0.5) * 100));
        glare.style.background =
          "radial-gradient(circle at " + gx.toFixed(1) + "% " + gy.toFixed(1) + "%, " +
          "rgba(255,255,255,.85) 0%, rgba(255,255,255,.35) 22%, transparent 65%)";
      }

      function wake() {
        if (!raf) {
          lastT = performance.now();
          raf = requestAnimationFrame(step);
        }
      }

      function step(now) {
        raf = 0;
        var dt = Math.min(0.04, Math.max(0.001, (now - lastT) / 1000));
        lastT = now;
        var k = 180, c = 22; // stiffness, damping (spec: stiffness ~180, damping ~22)
        // Substep for numerical stability
        var sub = Math.max(1, Math.ceil(dt / (1 / 120)));
        var h = dt / sub;
        for (var i = 0; i < sub; i++) {
          vx += (-k * (x - tx) - c * vx) * h;
          vy += (-k * (y - ty) - c * vy) * h;
          vs += (-k * (s - ts) - c * vs) * h;
          x += vx * h;
          y += vy * h;
          s += vs * h;
        }
        render();
        var resting = Math.abs(x - tx) < 0.0004 && Math.abs(y - ty) < 0.0004 && Math.abs(s - ts) < 0.0004 &&
                      Math.abs(vx) < 0.0008 && Math.abs(vy) < 0.0008 && Math.abs(vs) < 0.0008;
        if (!resting || hovering) {
          raf = requestAnimationFrame(step);
        } else {
          x = tx; y = ty; s = ts;
          render();
        }
      }

      lc.add(function () { if (raf) cancelAnimationFrame(raf); });

      lc.on(card, "mouseenter", function () {
        hovering = true;
        ts = 0.05;
        wake();
        out("comet_card: hover → scale 1.05 · spring stiffness 180 / damping 22");
      });
      lc.on(card, "mousemove", function (e) {
        var r = card.getBoundingClientRect();
        if (!r.width || !r.height) return;
        tx = (e.clientX - r.left) / r.width - 0.5;
        ty = (e.clientY - r.top) / r.height - 0.5;
        wake();
      });
      lc.on(card, "mouseleave", function () {
        hovering = false;
        tx = 0; ty = 0; ts = 0;
        wake();
        out("comet_card: mouseleave → spring settle to identity");
      });
      lc.on(card, "click", function () {
        out("comet_card: clicked · transform " + card.style.transform.slice(0, 64) + "…");
      });
      render();
      return lc.finish();
    }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     6. container_text_flip — ContainerTextFlip
  ───────────────────────────────────────────────────────────────────────── */
  var container_text_flip = {
    html: function () {
      return '<div class="stage-inner rv-wide rv-flip-wrap" id="d">' +
        '<p class="rv-flip-line">Build UI that feels' +
          '<button type="button" class="rv-flip-pill" data-pill aria-live="polite">' +
            '<span class="rv-flip-word" data-word></span>' +
            '<span class="rv-flip-sizer" data-sizer></span>' +
          '</button>' +
        '</p>' +
        '<div class="rv-flip-dots" data-dots>' +
          '<i class="rv-flip-dot rv-on"></i><i class="rv-flip-dot"></i><i class="rv-flip-dot"></i><i class="rv-flip-dot"></i>' +
        '</div>' +
        '<div class="rv-out mono" data-out>Cycling ["native","typed","crafted","fearless"] every 2700ms · click pill to advance</div>' +
      '</div>';
    },
    mount: function (d, out) {
      var lc = makeLifecycle(d);
      var pill = d.querySelector("[data-pill]");
      var wordEl = d.querySelector("[data-word]");
      var sizer = d.querySelector("[data-sizer]");
      var dots = Array.prototype.slice.call(d.querySelectorAll(".rv-flip-dot"));
      var words = ["native", "typed", "crafted", "fearless"];
      var idx = 0;
      var timer = null;
      var letterTimer = null;

      function settleLetters() {
        wordEl.querySelectorAll(".rv-flip-letter").forEach(function (el) {
          if (el.getAnimations) {
            el.getAnimations().forEach(function (a) {
              try { a.finish(); } catch (err) { /* noop */ }
            });
          }
          el.style.animation = "none";
          el.style.opacity = "1";
          el.style.filter = "none";
        });
      }

      function applyWord(first) {
        var word = words[idx];
        if (letterTimer) clearTimeout(letterTimer);
        sizer.textContent = word;
        var w = sizer.offsetWidth + 30;
        pill.style.width = Math.round(w) + "px";
        wordEl.innerHTML = Array.prototype.map.call(word, function (ch, i) {
          return '<span class="rv-flip-letter" style="animation-delay:' + (i * 0.02).toFixed(2) + 's">' + esc(ch) + '</span>';
        }).join("");
        // Safety settle so lagging/paused compositor frames never leave hidden glyphs
        letterTimer = setTimeout(settleLetters, 700 + word.length * 20 + 80);
        dots.forEach(function (el, i) { el.classList.toggle("rv-on", i === idx); });
        metaReport(first);
      }
      function metaReport(first) {
        if (!first) out("container_text_flip → word[" + idx + "] = \"" + words[idx] + "\" (width " + pill.style.width + ")");
      }
      function schedule() {
        if (timer) clearInterval(timer);
        timer = setInterval(function () {
          idx = (idx + 1) % words.length;
          applyWord(false);
        }, 2700);
      }
      lc.on(pill, "click", function () {
        idx = (idx + 1) % words.length;
        applyWord(false);
        schedule();
      });
      // Single delegated listener clears blur filter after each glyph settles
      lc.on(pill, "animationend", function (e) {
        if (e.target && e.target.classList && e.target.classList.contains("rv-flip-letter")) {
          e.target.style.animation = "none";
          e.target.style.opacity = "1";
          e.target.style.filter = "none";
        }
      });
      lc.on(window, "resize", function () {
        var prev = pill.style.transition;
        pill.style.transition = "none";
        sizer.textContent = words[idx];
        pill.style.width = Math.round(sizer.offsetWidth + 30) + "px";
        pill.getBoundingClientRect();
        pill.style.transition = prev;
      });
      lc.add(function () { if (timer) clearInterval(timer); if (letterTimer) clearTimeout(letterTimer); });

      applyWord(true);
      pill.style.width = Math.round(sizer.offsetWidth + 30) + "px";
      schedule();
      return lc.finish();
    }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     7. draggable_card — DraggableCard (Polaroid collection)
  ───────────────────────────────────────────────────────────────────────── */
  var POLA_SCENES = {
    iceland: '<img src="assets/iceland.webp" alt="Iceland glacier lagoon" draggable="false" style="width:100%;height:100%;object-fit:cover;display:block">',
    japan: '<img src="assets/japan.webp" alt="Mount Fuji at dusk" draggable="false" style="width:100%;height:100%;object-fit:cover;display:block">',
    norway: '<img src="assets/norway.webp" alt="Lofoten aurora cabin" draggable="false" style="width:100%;height:100%;object-fit:cover;display:block">',
    switzerland: '<img src="assets/switzerland.webp" alt="Alpine peak at sunset" draggable="false" style="width:100%;height:100%;object-fit:cover;display:block">',
    nz: '<img src="assets/nz.webp" alt="Lake Wanaka lone tree" draggable="false" style="width:100%;height:100%;object-fit:cover;display:block">'
  };

  var draggable_card = {
    html: function () {
      return '<div class="stage-inner rv-wide" id="d" style="gap:10px">' +
        '<div class="rv-drag-arena" data-arena>' +
          '<div class="rv-drag-hud">' +
            '<span class="rv-drag-tagline">Drag, fling, and stack. Inertia physics with bounds bounce.</span>' +
            '<button type="button" class="rv-pill-btn rv-drag-reset" data-reset>Reset</button>' +
          '</div>' +
        '</div>' +
        '<div class="rv-out mono" data-out>Drag &amp; fling polaroids. Velocity inertia + bounds bounce + 3D tilt &amp; glare.</div>' +
      '</div>';
    },
    mount: function (d, out) {
      var lc = makeLifecycle(d);
      var arena = d.querySelector("[data-arena]");
      var resetBtn = d.querySelector("[data-reset]");

      var defs = [
        { name: "Iceland", sub: "Jökulsárlón · 64.04°N", art: POLA_SCENES.iceland, nx: -0.30, ny: -0.10, r: -11 },
        { name: "Japan", sub: "Mt Fuji · 35.36°N", art: POLA_SCENES.japan, nx: -0.16, ny: 0.16, r: 8 },
        { name: "Norway", sub: "Lofoten · 68.20°N", art: POLA_SCENES.norway, nx: 0.0, ny: -0.11, r: -4 },
        { name: "Switzerland", sub: "Zermatt · 46.02°N", art: POLA_SCENES.switzerland, nx: 0.16, ny: 0.16, r: 13 },
        { name: "New Zealand", sub: "Lake Wanaka · 44.70°S", art: POLA_SCENES.nz, nx: 0.31, ny: -0.09, r: -6 }
      ];

      var arenaW = 640, arenaH = 430;
      function measureArena() {
        // layout size, not the on-screen size: card positions are CSS px even when the preview is zoomed
        arenaW = arena.offsetWidth || 640;
        arenaH = arena.offsetHeight || 430;
      }
      measureArena();

      var zCounter = 10;
      var cards = defs.map(function (def, i) {
        var el = document.createElement("div");
        el.className = "rv-polaroid";
        el.innerHTML = '<div class="rv-pola-photo">' + def.art + '</div>' +
          '<div class="rv-pola-cap">' + esc(def.name) + '</div>' +
          '<div class="rv-pola-sub">' + esc(def.sub) + '</div>' +
          '<div class="rv-pola-glare"></div>';
        el.style.zIndex = String(10 + i);
        arena.appendChild(el);
        var c = {
          el: el,
          glare: el.querySelector(".rv-pola-glare"),
          def: def,
          x: 0, y: 0, vx: 0, vy: 0, // position offset from arena center (px) + velocity (px/s)
          tx: 0, ty: 0,             // spring targets
          rx: 0, ry: 0, vrx: 0, vry: 0, trx: 0, try_: 0, // tilt rotation X/Y + targets
          scale: 1, tscale: 1, vscale: 0,
          glareO: 0, tglare: 0,
          baseR: def.r,
          hovering: false,
          dragging: false,
          settling: false,
          z: 10 + i
        };
        bindCard(c);
        return c;
      });

      function initialPos(c) {
        var maxX = Math.max(20, arenaW / 2 - 104);
        var maxY = Math.max(12, arenaH / 2 - 142);
        var ix = Math.max(-maxX, Math.min(maxX, c.def.nx * arenaW * 1.18));
        var minY = -arenaH / 2 + 150; // keep top HUD tagline / Reset clear
        var iy = Math.max(minY, Math.min(maxY, c.def.ny * arenaH * 0.95 + 16));
        return { x: ix, y: iy };
      }

      function placeInitial(c) {
        var p = initialPos(c);
        c.x = p.x; c.y = p.y; c.tx = p.x; c.ty = p.y;
        c.vx = 0; c.vy = 0;
        c.rx = 0; c.ry = 0; c.trx = 0; c.try_ = 0; c.vrx = 0; c.vry = 0;
        c.scale = 1; c.tscale = 1; c.vscale = 0;
        c.glareO = 0; c.tglare = 0;
        c.settling = false; c.dragging = false;
      }

      cards.forEach(placeInitial);

      function applyTransform(c) {
        c.el.style.transform =
          "translate3d(" + c.x.toFixed(2) + "px," + c.y.toFixed(2) + "px,0) " +
          "rotateZ(" + (c.baseR * (c.dragging ? 0.5 : 1)).toFixed(2) + "deg) " +
          "rotateX(" + c.rx.toFixed(2) + "deg) rotateY(" + c.ry.toFixed(2) + "deg) " +
          "scale(" + c.scale.toFixed(4) + ")";
        c.glare.style.opacity = c.glareO.toFixed(3);
      }
      cards.forEach(applyTransform);

      var raf = 0;
      var lastT = 0;
      function anyActive() {
        return cards.some(function (c) {
          return c.dragging || c.hovering || c.settling;
        });
      }
      function wake() {
        if (!raf) {
          lastT = performance.now();
          raf = requestAnimationFrame(loop);
        }
      }

      function loop(now) {
        raf = 0;
        var dt = Math.min(0.04, Math.max(0.001, (now - lastT) / 1000));
        lastT = now;

        cards.forEach(function (c) {
          // Smooth spring for hover/drag tilt (stiffness 100, damping 20 approximation)
          var lerpK = Math.min(1, dt * 14);
          c.rx += (c.trx - c.rx) * lerpK;
          c.ry += (c.try_ - c.ry) * lerpK;
          c.scale += (c.tscale - c.scale) * lerpK;
          c.glareO += (c.tglare - c.glareO) * lerpK;

          if (!c.dragging && c.settling) {
            // Real spring integrator (stiffness 50, damping 10) toward fling target
            var sub = Math.max(1, Math.ceil(dt / (1 / 120)));
            var h = dt / sub;
            for (var s = 0; s < sub; s++) {
              var ax = 50 * (c.tx - c.x) - 10 * c.vx;
              var ay = 50 * (c.ty - c.y) - 10 * c.vy;
              c.vx += ax * h;
              c.vy += ay * h;
              c.x += c.vx * h;
              c.y += c.vy * h;

              // Bounds bounce: keep cards mostly inside arena, reverse velocity on hit
              var halfCW = c.el.offsetWidth * 0.5;
              var halfCH = c.el.offsetHeight * 0.5;
              var bx = Math.max(10, arenaW / 2 - halfCW - 10);
              var by = Math.max(10, arenaH / 2 - halfCH - 10);
              var bounced = false;
              if (c.x < -bx) { c.x = -bx + (-bx - c.x) * 0.25; c.vx = Math.abs(c.vx) * 0.48; c.tx = Math.max(-bx + 4, c.tx); bounced = true; }
              else if (c.x > bx) { c.x = bx - (c.x - bx) * 0.25; c.vx = -Math.abs(c.vx) * 0.48; c.tx = Math.min(bx - 4, c.tx); bounced = true; }
              if (c.y < -by) { c.y = -by + (-by - c.y) * 0.25; c.vy = Math.abs(c.vy) * 0.48; c.ty = Math.max(-by + 4, c.ty); bounced = true; }
              else if (c.y > by) { c.y = by - (c.y - by) * 0.25; c.vy = -Math.abs(c.vy) * 0.48; c.ty = Math.min(by - 4, c.ty); bounced = true; }
              if (bounced && now - (c._lastBounce || 0) > 180) {
                c._lastBounce = now;
                out("bounds bounce · " + c.def.name);
              }
            }
            if (Math.abs(c.tx - c.x) < 0.25 && Math.abs(c.ty - c.y) < 0.25 &&
                Math.abs(c.vx) < 3 && Math.abs(c.vy) < 3 &&
                Math.abs(c.trx - c.rx) < 0.1 && Math.abs(c.try_ - c.ry) < 0.1) {
              c.x = c.tx; c.y = c.ty; c.rx = c.trx; c.ry = c.try_;
              c.vx = 0; c.vy = 0;
              if (!c.hovering) c.settling = false;
            }
          }
          applyTransform(c);
        });

        if (anyActive()) raf = requestAnimationFrame(loop);
      }

      var drag = null; // { c, pid, lastX, lastY, startX, startY, offX, offY, lastTime, vx, vy, moved }

      function bindCard(c) {
        lc.on(c.el, "pointerdown", function (e) {
          if (e.button !== 0 && e.pointerType === "mouse") return;
          e.preventDefault();
          e.stopPropagation();
          measureArena();
          c.dragging = true;
          c.settling = false;
          c.hovering = true;
          c.z = ++zCounter;
          c.el.style.zIndex = String(c.z);
          c.el.classList.add("rv-dragging");
          c.tscale = 1.05;
          document.body.style.cursor = "grabbing";
          drag = {
            c: c, pid: e.pointerId,
            lastX: e.clientX, lastY: e.clientY,
            vx: 0, vy: 0, lastTime: e.timeStamp || performance.now(),
            moved: 0
          };
          out("dragging " + c.def.name + "… release to fling");
          wake();
        });
        lc.on(c.el, "pointerenter", function () {
          if (c.dragging) return;
          c.hovering = true;
          c.tscale = 1.04;
          wake();
        });
        lc.on(c.el, "pointermove", function (e) {
          if (c.dragging || drag) return;
          var r = c.el.getBoundingClientRect();
          var centerX = r.left + r.width / 2;
          var centerY = r.top + r.height / 2;
          var z = window.PreviewZoom.scale(c.el);
          var dx = (e.clientX - centerX) / z;
          var dy = (e.clientY - centerY) / z;
          c.trx = -dy / 300 * 25;
          c.try_ = dx / 300 * 25;
          c.tglare = Math.min(0.22, Math.abs(dx) / 300 * 0.22);
          wake();
        });
        lc.on(c.el, "pointerleave", function () {
          if (c.dragging) return;
          c.hovering = false;
          c.trx = 0; c.try_ = 0;
          c.tscale = c.settling ? 1 : 1;
          c.tglare = 0;
          wake();
        });
      }

      lc.on(window, "pointermove", function (e) {
        if (!drag || e.pointerId !== drag.pid) return;
        var c = drag.c;
        var nowT = e.timeStamp || performance.now();
        var dtMs = Math.max(6, nowT - drag.lastTime);
        var z = window.PreviewZoom.scale(c.el);
        var dx = (e.clientX - drag.lastX) / z;
        var dy = (e.clientY - drag.lastY) / z;
        c.x += dx;
        c.y += dy;
        // Exponential moving average of velocity (px/s)
        var ivx = dx / dtMs * 1000;
        var ivy = dy / dtMs * 1000;
        drag.vx = drag.vx * 0.55 + ivx * 0.45;
        drag.vy = drag.vy * 0.55 + ivy * 0.45;
        c.vx = drag.vx;
        c.vy = drag.vy;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        drag.lastTime = nowT;
        drag.moved += Math.abs(dx) + Math.abs(dy);

        // Velocity tilt while dragging
        c.try_ = Math.max(-25, Math.min(25, drag.vx * 0.03));
        c.trx = Math.max(-25, Math.min(25, -drag.vy * 0.03));
        c.tglare = Math.min(0.18, Math.abs(drag.vx) * 0.00006);
        applyTransform(c);
      });

      function endDrag(e, cancelled) {
        if (!drag || (e && e.pointerId !== drag.pid)) return;
        var c = drag.c;
        c.dragging = false;
        c.el.classList.remove("rv-dragging");
        document.body.style.cursor = "";
        drag = null;

        c.trx = 0; c.try_ = 0;
        c.tscale = c.hovering ? 1.04 : 1;
        c.tglare = 0;

        if (!cancelled) {
          // Fling inertia: advance target by velocity * 180ms then spring settle
          c.tx = c.x + c.vx * 0.18;
          c.ty = c.y + c.vy * 0.18;
          // Clamp targets inside arena bounds so captions land cleanly in frame
          var bx = Math.max(10, arenaW / 2 - c.el.offsetWidth / 2 - 10);
          var by = Math.max(10, arenaH / 2 - c.el.offsetHeight / 2 - 10);
          c.tx = Math.max(-bx, Math.min(bx, c.tx));
          c.ty = Math.max(-by, Math.min(by, c.ty));
        }
        c.settling = true;
        out(c.def.name + " released · fling velocity (" + Math.round(c.vx) + ", " + Math.round(c.vy) + ") px/s");
        wake();
      }
      lc.on(window, "pointerup", function (e) { endDrag(e, false); });
      lc.on(window, "pointercancel", function (e) { endDrag(e, true); });
      lc.on(window, "blur", function () { endDrag(null, true); });
      lc.on(window, "resize", function () { measureArena(); wake(); });

      lc.on(resetBtn, "click", function (e) {
        e.stopPropagation();
        zCounter = 10;
        cards.forEach(function (c, i) {
          var p = initialPos(c);
          c.tx = p.x; c.ty = p.y;
          c.vx = 0; c.vy = 0;
          c.trx = 0; c.try_ = 0;
          c.tscale = 1; c.tglare = 0;
          c.z = 10 + i;
          c.el.style.zIndex = String(c.z);
          c.settling = true;
        });
        out("Reset polaroids → initial scattered positions");
        wake();
      });

      lc.add(function () {
        if (raf) cancelAnimationFrame(raf);
        document.body.style.cursor = "";
        cards.forEach(function (c) { if (c.el.parentNode) c.el.parentNode.removeChild(c.el); });
      });

      return lc.finish();
    }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     8. footer_four_grids — Simple Footer With Four Grids
  ───────────────────────────────────────────────────────────────────────── */
  var footer_four_grids = {
    html: function () {
      var cols = [
        { h: "Pages", links: ["Products", "Studio", "Clients", "Pricing"] },
        { h: "Socials", links: ["Facebook", "Instagram", "Twitter", "LinkedIn"] },
        { h: "Legal", links: ["Privacy", "Terms", "Cookies"] },
        { h: "Account", links: ["Sign Up", "Login"] }
      ];
      var colHTML = cols.map(function (c) {
        var links = c.links.map(function (l) {
          return '<a href="#" class="rv-f4-link" data-link="' + esc(l) + '">' + esc(l) + '</a>';
        }).join("");
        return '<div><div class="rv-f4-heading">' + esc(c.h) + '</div>' + links + '</div>';
      }).join("");

      return '<div class="stage-inner rv-footer" id="d">' +
        '<div class="rv-f4-main">' +
          '<div class="rv-f4-brand">' +
            '<div class="rv-f4-logo-row">' +
              '<span class="rv-f4-logo-mark"><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 2.5C12 2.5 5.5 10.5 5.5 15.5a6.5 6.5 0 0 0 13 0C18.5 10.5 12 2.5 12 2.5Z" fill="#fff"/><path d="M12 11v9.5" stroke="#e02424" stroke-width="2.2" stroke-linecap="round"/></svg></span>' +
              '<span class="rv-f4-wordmark">Serum</span>' +
            '</div>' +
            '<div class="rv-f4-tagline">Precision native interfaces for the Blood language. Crafted with ownership and zero GC.</div>' +
          '</div>' +
          '<div class="rv-f4-cols">' + colHTML + '</div>' +
        '</div>' +
        '<div class="rv-f4-bottom">' +
          '<span class="rv-f4-copy">© 2026 Serum Labs. All rights reserved.</span>' +
          '<div class="rv-f4-meta">' +
            '<span class="rv-f4-status"><i></i>All systems operational</span>' +
            '<a href="#" class="rv-f4-icon" data-link="GitHub" aria-label="GitHub" title="GitHub"><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.18-1.49 3.14-1.18 3.14-1.18.63 1.59.24 2.76.12 3.05.73.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.26 5.67.41.35.77 1.05.77 2.12 0 1.53-.01 2.76-.01 3.14 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg></a>' +
            '<a href="#" class="rv-f4-icon" data-link="X" aria-label="X" title="X"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></a>' +
          '</div>' +
        '</div>' +
        '<div class="rv-out mono" data-out style="margin-top:14px;text-align:left">Four link grids · click any link to emit message</div>' +
      '</div>';
    },
    mount: function (d, out) {
      var lc = makeLifecycle(d);
      d.querySelectorAll("[data-link]").forEach(function (a) {
        lc.on(a, "click", function (e) {
          e.preventDefault();
          var label = a.getAttribute("data-link");
          out("footer: " + label);
        });
      });
      return lc.finish();
    }
  };

  window.V04_DEMOS = Object.assign(window.V04_DEMOS || {}, {
    tilt_card: tilt_card,
    ascii_art: ascii_art,
    cards_block: cards_block,
    text_hover_effect: text_hover_effect,
    comet_card: comet_card,
    container_text_flip: container_text_flip,
    draggable_card: draggable_card,
    footer_four_grids: footer_four_grids
  });
})();

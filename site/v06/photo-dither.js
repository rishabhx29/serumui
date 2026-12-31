/* SerumUI — Photo Dither / Halftone.
   True Bayer ordered dithering, Atkinson and Floyd–Steinberg error diffusion,
   rotated CMYK halftone screens, duotone and ASCII — all driven by the active
   Serum palette and live on a local image or a dropped file. */
(function (global) {
  'use strict';

  var MODES = ['bayer', 'atkinson', 'floyd', 'halftone', 'duotone', 'ascii'];
  var SOURCES = ['assets/cyber.webp', 'assets/iceland.webp', 'assets/japan.webp'];
  var BAYER8 = [
     0, 48, 12, 60,  3, 51, 15, 63,
    32, 16, 44, 28, 35, 19, 47, 31,
     8, 56,  4, 52, 11, 59,  7, 55,
    40, 24, 36, 20, 43, 27, 39, 23,
     2, 50, 14, 62,  1, 49, 13, 61,
    34, 18, 46, 30, 33, 17, 45, 29,
    10, 58,  6, 54,  9, 57,  5, 53,
    42, 26, 38, 22, 41, 25, 37, 21
  ];
  var ASCII_RAMP = ' .:-=+*#%@';

  function hex(str, fb) {
    var s = String(str || '').trim();
    if (s.charAt(0) === '#') {
      var n = parseInt(s.slice(1, 7), 16);
      if (!isNaN(n)) return [((n >> 16) & 255), ((n >> 8) & 255), (n & 255)];
    }
    var m = s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    if (m) return [+m[1], +m[2], +m[3]];
    return fb;
  }
  function mix(a, b, t) {
    return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
  }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function readTheme(el) {
    var cs = getComputedStyle(el || document.documentElement);
    return {
      bg: hex(cs.getPropertyValue('--bg'), [6, 6, 7]),
      text: hex(cs.getPropertyValue('--text'), [243, 241, 237]),
      accent: hex(cs.getPropertyValue('--accent'), [224, 36, 36]),
      link: hex(cs.getPropertyValue('--link'), [147, 186, 237]),
      muted: hex(cs.getPropertyValue('--muted'), [155, 153, 149])
    };
  }
  function rampColor(th, t) {
    if (t < 0.45) return mix(th.bg, th.accent, t / 0.45);
    return mix(th.accent, th.text, (t - 0.45) / 0.55);
  }

  function mount(host, options) {
    var opts = Object.assign({ mode: 'atkinson', src: SOURCES[0], cell: 3, contrast: 1.15, onStatus: null }, options || {});
    var mode = opts.mode, cell = opts.cell, contrast = opts.contrast;
    var src = opts.src, theme = readTheme(host), disposed = false;
    var img = new Image();
    var customUrl = null;

    host.innerHTML =
      '<div class="v6-pd">' +
        '<div class="v6-pd-bar">' +
          '<div class="v6-pd-modes">' + MODES.map(function (m) {
            return '<button type="button" class="v6-pd-btn' + (m === mode ? ' on' : '') + '" data-mode="' + m + '">' + m.toUpperCase() + '</button>';
          }).join('') + '</div>' +
          '<div class="v6-pd-tools">' +
            '<label class="v6-pd-sz">CELL <input type="range" min="2" max="8" value="' + cell + '"></label>' +
            '<label class="v6-pd-sz">CONTRAST <input type="range" min="60" max="200" value="' + Math.round(contrast * 100) + '"></label>' +
            '<button type="button" class="v6-pd-btn" data-act="upload">UPLOAD</button>' +
            '<input type="file" accept="image/*" class="v6-pd-file" hidden>' +
          '</div>' +
        '</div>' +
        '<div class="v6-pd-stage"><canvas class="v6-pd-canvas" aria-label="Dithered photo"></canvas></div>' +
        '<div class="v6-pd-foot"><span id="v6PdInfo">ATKINSON · ERROR DIFFUSION</span><span>SERUM DUOTONE RAMP</span></div>' +
      '</div>';

    var root = host.querySelector('.v6-pd');
    var canvas = host.querySelector('.v6-pd-canvas');
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    var info = host.querySelector('#v6PdInfo');
    var fileInput = host.querySelector('.v6-pd-file');
    var btns = Array.prototype.slice.call(root.querySelectorAll('[data-mode]'));
    var ranges = Array.prototype.slice.call(root.querySelectorAll('input[type="range"]'));

    function emit() {
      if (opts.onStatus) opts.onStatus(mode, cell, Math.round(contrast * 100));
      var desc = {
        bayer: 'BAYER 8×8 · ORDERED MATRIX',
        atkinson: 'ATKINSON · 6/8 ERROR DIFFUSION',
        floyd: 'FLOYD–STEINBERG · 16/16 DIFFUSION',
        halftone: 'CMYK · ROTATED HALFTONE SCREENS',
        duotone: 'DUOTONE · SERUM RAMP',
        ascii: 'ASCII · GLYPH LUMINANCE RAMP'
      };
      info.textContent = desc[mode];
    }

    function luminance(r, g, b) {
      var l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      return clamp((l - 0.5) * contrast + 0.5, 0, 1);
    }

    function sampleGrid(w, h) {
      var tmp = document.createElement('canvas');
      tmp.width = w; tmp.height = h;
      var tc = tmp.getContext('2d', { willReadFrequently: true });
      tc.drawImage(img, 0, 0, w, h);
      return tc.getImageData(0, 0, w, h).data;
    }

    function renderDiffusion(w, h, kind) {
      var data = sampleGrid(w, h);
      var err = new Float32Array(w * h * 3);
      var out = ctx.createImageData(w, h);
      var o = out.data;
      for (var y = 0; y < h; y++) {
        for (var x = 0; x < w; x++) {
          var i = y * w + x, p = i * 3;
          var r = data[i * 4] + err[p];
          var g = data[i * 4 + 1] + err[p + 1];
          var b = data[i * 4 + 2] + err[p + 2];
          var l = luminance(r, g, b);
          var threshold = kind === 'bayer' ? (BAYER8[(y & 7) * 8 + (x & 7)] + 0.5) / 64 : 0.5;
          var q = l > threshold ? 1 : 0;
          var col = rampColor(theme, q);
          o[i * 4] = col[0]; o[i * 4 + 1] = col[1]; o[i * 4 + 2] = col[2]; o[i * 4 + 3] = 255;
          if (kind === 'bayer') continue;
          var eR = r - q * 255, eG = g - q * 255, eB = b - q * 255;
          var spread;
          if (kind === 'atkinson') {
            spread = [[1,0,1/8],[2,0,1/8],[-1,1,1/8],[0,1,1/8],[1,1,1/8],[0,2,1/8]];
          } else {
            spread = [[1,0,7/16],[-1,1,3/16],[0,1,5/16],[1,1,1/16]];
          }
          for (var s = 0; s < spread.length; s++) {
            var nx = x + spread[s][0], ny = y + spread[s][1];
            if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
            var np = (ny * w + nx) * 3, f = spread[s][2];
            err[np] += eR * f; err[np + 1] += eG * f; err[np + 2] += eB * f;
          }
        }
      }
      var buf = document.createElement('canvas');
      buf.width = w; buf.height = h;
      buf.getContext('2d').putImageData(out, 0, 0);
      return buf;
    }

    function renderDuotone(w, h) {
      var data = sampleGrid(w, h);
      var out = ctx.createImageData(w, h);
      for (var i = 0; i < w * h; i++) {
        var l = luminance(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
        var q = Math.round(l * 7) / 7;
        var col = rampColor(theme, q);
        out.data[i * 4] = col[0]; out.data[i * 4 + 1] = col[1]; out.data[i * 4 + 2] = col[2]; out.data[i * 4 + 3] = 255;
      }
      var buf = document.createElement('canvas');
      buf.width = w; buf.height = h;
      buf.getContext('2d').putImageData(out, 0, 0);
      return buf;
    }

    function renderHalftone(W, H) {
      ctx.fillStyle = '#' + [theme.bg[0], theme.bg[1], theme.bg[2]].map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
      ctx.fillRect(0, 0, W, H);
      var step = cell * 5 + 4;
      var data = sampleGrid(Math.ceil(W / 4), Math.ceil(H / 4));
      var sw = Math.ceil(W / 4);
      var channels = [
        { c: 0, angle: 15, col: theme.accent },
        { c: 1, angle: 75, col: theme.link },
        { c: 2, angle: 0,  col: theme.text }
      ];
      channels.forEach(function (ch) {
        var a = ch.angle * Math.PI / 180;
        var ca = Math.cos(a), sa = Math.sin(a);
        ctx.fillStyle = 'rgb(' + ch.col.join(',') + ')';
        for (var gy = -H; gy < H * 2; gy += step) {
          for (var gx = -W; gx < W * 2; gx += step) {
            var x = gx * ca - gy * sa;
            var y = gx * sa + gy * ca;
            if (x < 0 || x >= W || y < 0 || y >= H) continue;
            var sx = clamp(Math.floor(x / 4), 0, sw - 1);
            var sy = clamp(Math.floor(y / 4), 0, Math.floor(H / 4));
            var px = data[(sy * sw + sx) * 4 + ch.c] / 255;
            var rad = Math.pow(px, 0.78) * step * 0.58;
            if (rad < 0.4) continue;
            ctx.globalAlpha = 0.72;
            ctx.beginPath();
            ctx.arc(x, y, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });
      ctx.globalAlpha = 1;
    }

    function renderAscii(W, H) {
      ctx.fillStyle = '#' + [theme.bg[0], theme.bg[1], theme.bg[2]].map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
      ctx.fillRect(0, 0, W, H);
      var cw = cell * 3 + 3, chh = cw * 1.55;
      var cols = Math.ceil(W / cw), rows = Math.ceil(H / chh);
      var data = sampleGrid(cols, rows);
      ctx.font = '600 ' + Math.round(cw * 1.05) + 'px "JetBrains Mono", monospace';
      ctx.textBaseline = 'top';
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < cols; x++) {
          var i = (y * cols + x) * 4;
          var l = luminance(data[i], data[i + 1], data[i + 2]);
          var gi = Math.min(ASCII_RAMP.length - 1, Math.floor(l * ASCII_RAMP.length));
          if (gi === 0) continue;
          var col = rampColor(theme, l);
          ctx.fillStyle = 'rgb(' + col.join(',') + ')';
          ctx.fillText(ASCII_RAMP[gi], x * cw, y * chh);
        }
      }
    }

    function render() {
      if (!img.complete || !img.naturalWidth) return;
      theme = readTheme(root);
      var r = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var W = Math.max(1, Math.floor(r.width * dpr));
      var H = Math.max(1, Math.floor(r.height * dpr));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      if (mode === 'halftone') { renderHalftone(W, H); return; }
      if (mode === 'ascii') { renderAscii(W, H); return; }
      var w = Math.max(40, Math.floor(W / cell));
      var h = Math.max(30, Math.floor(H / cell));
      var buf = mode === 'duotone' ? renderDuotone(w, h) : renderDiffusion(w, h, mode);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(buf, 0, 0, W, H);
    }

    function load(u) {
      src = u;
      img.onload = function () { if (!disposed) render(); };
      img.src = u;
      if (img.complete && img.naturalWidth) render();
      emit();
    }

    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        mode = b.dataset.mode;
        btns.forEach(function (x) { x.classList.toggle('on', x === b); });
        render(); emit();
      });
    });
    ranges[0].addEventListener('input', function () { cell = +this.value; render(); emit(); });
    ranges[1].addEventListener('input', function () { contrast = +this.value / 100; render(); emit(); });
    root.querySelector('[data-act="upload"]').addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f) return;
      if (customUrl) URL.revokeObjectURL(customUrl);
      customUrl = URL.createObjectURL(f);
      load(customUrl);
    });
    root.addEventListener('dragover', function (e) { e.preventDefault(); });
    root.addEventListener('drop', function (e) {
      e.preventDefault();
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!f || !f.type.startsWith('image/')) return;
      if (customUrl) URL.revokeObjectURL(customUrl);
      customUrl = URL.createObjectURL(f);
      load(customUrl);
    });

    var ro = new ResizeObserver(function () { render(); });
    ro.observe(root);
    load(src);
    return {
      setMode: function (m) { if (MODES.indexOf(m) >= 0) { mode = m; btns.forEach(function (x) { x.classList.toggle('on', x.dataset.mode === m); }); render(); emit(); } },
      refreshTheme: function () { render(); },
      dispose: function () { disposed = true; ro.disconnect(); if (customUrl) URL.revokeObjectURL(customUrl); }
    };
  }

  global.SerumPhotoDither = { mount: mount, MODES: MODES };
})(window);

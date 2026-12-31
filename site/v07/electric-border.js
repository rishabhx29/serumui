/* SerumUI — Electric Border (ported from React Bits ElectricBorder, MIT).
   Pure Canvas 2D rounded-rect SDF perimeter strands with periodic multi-octave
   value noise, hover-attracted lightning arcs, click-to-surge shockwaves, and
   chaos intensity controls. Zero external dependencies. */
(function () {
  'use strict';

  window.V04_DEMOS = window.V04_DEMOS || {};

  var STYLE_ID = 'v7-eb-styles';
  var HALF_PI = Math.PI / 2;
  var SURGE_SPEED = 560;
  var MARGIN = 44;
  var MAX_ARCS = 4;
  var MAX_PULSES = 3;

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var el = document.createElement('style');
    el.id = STYLE_ID;
    el.textContent = [
      '.v7-eb-stage { min-height: 300px; padding: 36px 24px; }',
      '.v7-eb-wrap { position: relative; width: min(100%, 380px); border-radius: 20px; isolation: isolate; }',
      '.v7-eb-canvas { position: absolute; pointer-events: none; z-index: 2; }',
      '.v7-eb-card {',
      '  position: relative; z-index: 1; display: flex; flex-direction: column; gap: 14px;',
      '  padding: 22px 24px; border-radius: 20px;',
      '  background: color-mix(in srgb, var(--surface) 92%, var(--bg));',
      '  border: 1px solid color-mix(in srgb, var(--border) 78%, var(--link) 22%);',
      '  box-shadow: 0 18px 42px -22px color-mix(in srgb, var(--link) 32%, transparent);',
      '  cursor: pointer; user-select: none; -webkit-user-select: none;',
      '}',
      '.v7-eb-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }',
      '.v7-eb-badge {',
      '  display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px;',
      '  background: color-mix(in srgb, var(--link) 12%, transparent);',
      '  border: 1px solid color-mix(in srgb, var(--link) 38%, transparent);',
      '  font: 600 10px/1 var(--mono); letter-spacing: 0.1em; text-transform: uppercase; color: var(--link);',
      '}',
      '.v7-eb-dot {',
      '  width: 6px; height: 6px; border-radius: 50%; background: var(--accent);',
      '  box-shadow: 0 0 8px var(--accent);',
      '}',
      '.v7-eb-kv { font: 500 10px/1 var(--mono); letter-spacing: 0.09em; color: var(--muted); text-transform: uppercase; }',
      '.v7-eb-title { margin: 0; font: 600 19px/1.15 var(--font); letter-spacing: -0.02em; color: var(--text); }',
      '.v7-eb-desc { margin: 0; font: 400 13px/1.55 var(--font); color: var(--muted); }',
      '.v7-eb-foot {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 10px;',
      '  padding-top: 12px; border-top: 1px solid color-mix(in srgb, var(--border) 65%, transparent);',
      '  font: 500 11px/1 var(--mono); color: var(--muted);',
      '}',
      '.v7-eb-hint { color: var(--accent); }'
    ].join('\n');
    document.head.appendChild(el);
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  // Deterministic integer hash matching ElectricBorder's GLSL scramble().
  function scramble(x) {
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
    return (x ^ (x >>> 16)) >>> 0;
  }

  function slant(x, y, seed) {
    var h = scramble((Math.imul(x, 0x8da6b343) + Math.imul(y, 0xd8163841) + Math.imul(seed, 0xcb1ab31f)) >>> 0);
    return ((h & 255) / 127.5) - 1;
  }

  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }

  function ring1D(x, y, period, seed) {
    var ix = Math.floor(x);
    var iy = Math.floor(y);
    var fx = x - ix;
    var fy = y - iy;
    var ux = fade(fx);
    var uy = fade(fy);
    var x0 = ((ix % period) + period) % period;
    var x1 = (x0 + 1) % period;
    var y0 = iy + 65536;
    var a = slant(x0, y0, seed);
    var b = slant(x1, y0, seed);
    var c = slant(x0, y0 + 1, seed);
    var d = slant(x1, y0 + 1, seed);
    var ab = a + (b - a) * ux;
    var cd = c + (d - c) * ux;
    return ab + (cd - ab) * uy;
  }

  function wobble(x, seed) {
    return ring1D(x, 0.5, 1048576, seed);
  }

  function roundBox(x, y, hx, hy, r) {
    var qx = Math.abs(x) - (hx - r);
    var qy = Math.abs(y) - (hy - r);
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  }

  function pathOf(w, h, radius) {
    var hx = Math.max(1, w / 2);
    var hy = Math.max(1, h / 2);
    var r = clamp(radius, 0, Math.min(hx, hy));
    var vr = Math.min(r + 28, Math.min(hx, hy));
    var ax = hx - vr;
    var ay = hy - vr;
    var quarter = ax + ay + HALF_PI * vr;
    return { hx: hx, hy: hy, r: r, vr: vr, ax: ax, ay: ay, quarter: quarter, perimeter: quarter * 4 };
  }

  function pointOn(path, s) {
    var u = ((s % path.perimeter) + path.perimeter) % path.perimeter;
    var part = Math.min(3, Math.floor(u / path.quarter));
    var rest = u - part * path.quarter;
    var local = (part % 2) ? (path.quarter - rest) : rest;
    var x, y;
    if (local <= path.ax) {
      x = local;
      y = -path.hy;
    } else if (local <= path.ax + HALF_PI * path.vr) {
      var ang = path.vr > 0 ? (local - path.ax) / path.vr : 0;
      var dx = Math.sin(ang);
      var dy = -Math.cos(ang);
      var lo = 0, hi = path.vr + path.r + 2;
      for (var step = 0; step < 12; step++) {
        var mid = (lo + hi) * 0.5;
        if (roundBox(path.ax + dx * mid, -path.ay + dy * mid, path.hx, path.hy, path.r) < 0) lo = mid;
        else hi = mid;
      }
      x = path.ax + dx * lo;
      y = -path.ay + dy * lo;
    } else {
      x = path.hx;
      y = -path.ay + (local - path.ax - HALF_PI * path.vr);
    }
    var flipX = part >= 2 ? -1 : 1;
    var flipY = (part === 1 || part === 2) ? -1 : 1;
    var px = x * flipX;
    var py = y * flipY;
    var nx = roundBox(px + 0.5, py, path.hx, path.hy, path.r) - roundBox(px - 0.5, py, path.hx, path.hy, path.r);
    var ny = roundBox(px, py + 0.5, path.hx, path.hy, path.r) - roundBox(px, py - 0.5, path.hx, path.hy, path.r);
    var len = Math.hypot(nx, ny) || 1;
    return { x: px, y: py, nx: nx / len, ny: ny / len };
  }

  function nearestOn(path, x, y) {
    var qx = Math.abs(x) - path.ax;
    var qy = Math.abs(y) - path.ay;
    var t;
    if (qx > 0 && qy > 0) t = path.ax + path.vr * Math.atan2(qx, qy);
    else if (qx > qy) t = path.ax + HALF_PI * path.vr + path.ay - Math.abs(y);
    else t = Math.abs(x);
    t = clamp(t, 0, path.quarter);
    if (x >= 0) return y < 0 ? t : 2 * path.quarter - t;
    return y < 0 ? 4 * path.quarter - t : 2 * path.quarter + t;
  }

  function parseColor(val, fallback) {
    var s = String(val || '').trim();
    var hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
    if (hex) {
      var full = hex[1].length === 3 ? hex[1].replace(/./g, function (c) { return c + c; }) : hex[1];
      return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
    }
    var rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
    if (rgb) return [Math.round(+rgb[1]), Math.round(+rgb[2]), Math.round(+rgb[3])];
    return fallback;
  }

  function mixRgb(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }

  function rgba(rgb, a) {
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + clamp(a, 0, 1).toFixed(3) + ')';
  }

  function luma(rgb) {
    return (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  }

  var CHAOS_MODES = [
    { key: 'calm', label: 'Calm', chaos: 0.35, spread: 0.45, arcs: 0.7 },
    { key: 'normal', label: 'Normal', chaos: 0.75, spread: 0.72, arcs: 1.3 },
    { key: 'wild', label: 'Overdrive', chaos: 1.35, spread: 1.05, arcs: 2.4 }
  ];

  var STRAND_MODES = [2, 3, 5];

  window.V04_DEMOS.electric_border = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage v7-eb-stage">' +
          '<div class="v7-eb-wrap" id="v7EbWrap">' +
            '<canvas class="v7-eb-canvas" id="v7EbCanvas" aria-hidden="true"></canvas>' +
            '<div class="v7-eb-card" id="v7EbCard" role="button" tabindex="0" aria-label="Electric border card — click or press Enter to trigger surge">' +
              '<div class="v7-eb-top">' +
                '<span class="v7-eb-badge"><span class="v7-eb-dot"></span><span>Live Arc</span></span>' +
                '<span class="v7-eb-kv" id="v7EbKv">3 Strands · Calm</span>' +
              '</div>' +
              '<h4 class="v7-eb-title">High-Voltage Surface</h4>' +
              '<p class="v7-eb-desc">Hover near the edge to attract lightning strands. Click anywhere on the card to launch a perimeter surge.</p>' +
              '<div class="v7-eb-foot">' +
                '<span id="v7EbPulseStat">Pulses: 0</span>' +
                '<span class="v7-eb-hint">Click to surge →</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">ELECTRIC BORDER</span>' +
          '<span class="v7-grow"></span>' +
          '<button class="v7-btn" id="v7EbChaos" type="button">Chaos: Normal</button>' +
          '<button class="v7-btn" id="v7EbStrands" type="button">Strands: 3</button>' +
          '<button class="v7-btn on" id="v7EbSurge" type="button">Surge</button>' +
          '<button class="v7-btn" id="v7EbPause" type="button">Pause</button>' +
        '</div>' +
        '<div class="v7-out" data-out>hover edge to pull arcs · click card for perimeter surge</div>' +
      '</div>';
    },
    mount: function (root, out) {
      ensureStyles();
      var wrap = root.querySelector('#v7EbWrap');
      var card = root.querySelector('#v7EbCard');
      var canvas = root.querySelector('#v7EbCanvas');
      var kvEl = root.querySelector('#v7EbKv');
      var pulseStat = root.querySelector('#v7EbPulseStat');
      var chaosBtn = root.querySelector('#v7EbChaos');
      var strandsBtn = root.querySelector('#v7EbStrands');
      var surgeBtn = root.querySelector('#v7EbSurge');
      var pauseBtn = root.querySelector('#v7EbPause');
      if (!wrap || !card || !canvas) return null;
      var ctx = canvas.getContext('2d');
      if (!ctx) return null;

      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var chaosIdx = 1;
      var strandIdx = 1;
      var paused = false;
      var pulseCount = 0;
      var raf = 0;
      var last = performance.now();
      var time = Math.random() * 40;
      var reveal = reduced ? 1 : 0;

      var size = { w: 320, h: 180, dpr: 1 };
      var path = pathOf(320, 180, 20);
      var samples = [];

      var pointer = { x: 0, y: 0, near: false };
      var hover = { x: 0, y: 0, vx: 0, vy: 0, power: 0 };
      var sparks = [];
      var pulses = [];

      function getPalette() {
        var cs = getComputedStyle(root);
        var bg = parseColor(cs.getPropertyValue('--bg'), [10, 13, 18]);
        var link = parseColor(cs.getPropertyValue('--link'), [147, 186, 237]);
        var accent = parseColor(cs.getPropertyValue('--accent'), [232, 96, 91]);
        var isLight = luma(bg) > 0.55;
        var core = isLight ? mixRgb(link, accent, 0.25) : mixRgb(link, [255, 255, 255], 0.58);
        var glow = mixRgb(link, accent, 0.22);
        return { isLight: isLight, core: core, glow: glow, accent: accent };
      }

      function syncUi() {
        var cm = CHAOS_MODES[chaosIdx];
        var sc = STRAND_MODES[strandIdx];
        chaosBtn.textContent = 'Chaos: ' + cm.label;
        chaosBtn.classList.toggle('on', chaosIdx === 2);
        strandsBtn.textContent = 'Strands: ' + sc;
        kvEl.textContent = sc + ' Strands · ' + cm.label;
        pulseStat.textContent = 'Pulses: ' + pulseCount;
      }

      function rebuildSamples() {
        var n = Math.max(96, Math.round(path.perimeter / 6));
        samples = new Array(n);
        for (var i = 0; i < n; i++) {
          var s = (i / n) * path.perimeter;
          var pt = pointOn(path, s);
          samples[i] = { s: s, u: i / n, x: pt.x, y: pt.y, nx: pt.nx, ny: pt.ny };
        }
      }

      function resize() {
        var w = Math.max(120, Math.round(wrap.offsetWidth));
        var h = Math.max(90, Math.round(wrap.offsetHeight));
        var cw = w + MARGIN * 2;
        var ch = h + MARGIN * 2;
        var dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
        canvas.style.width = cw + 'px';
        canvas.style.height = ch + 'px';
        canvas.style.left = -MARGIN + 'px';
        canvas.style.top = -MARGIN + 'px';
        size = { w: w, h: h, dpr: dpr };
        path = pathOf(w, h, 20);
        rebuildSamples();
      }

      function spawnArc(nearS) {
        var span = Math.min(path.perimeter * 0.28, 56 + Math.random() * 88);
        var center = nearS != null ? nearS : Math.random() * path.perimeter;
        var from = center - span * (0.25 + Math.random() * 0.5);
        var to = from + span;
        var mid = pointOn(path, (from + to) * 0.5);
        var bow = Math.min(MARGIN - 12, span * (0.14 + Math.random() * 0.16) + 6);
        return {
          from: from,
          to: to,
          bow: bow * (Math.random() < 0.22 ? -0.55 : 1),
          seed: 1 + Math.floor(Math.random() * 900),
          born: time,
          life: 0.28 + Math.random() * 0.38,
          side: Math.hypot(mid.nx, mid.ny) > 0 ? 1 : 0
        };
      }

      function triggerSurge(atS, announce) {
        var s = atS != null ? atS : Math.random() * path.perimeter;
        pulses.push({ s: s, born: performance.now() });
        if (pulses.length > MAX_PULSES) pulses.shift();
        if (sparks.length < MAX_ARCS) sparks.push(spawnArc(s));
        pulseCount += 1;
        syncUi();
        if (announce && out) out('surge pulse #' + pulseCount + ' · chaos ' + CHAOS_MODES[chaosIdx].label.toLowerCase());
      }

      function strokeStrand(pts, width, color) {
        if (pts.length < 2) return;
        ctx.beginPath();
        ctx.moveTo(pts[0], pts[1]);
        for (var i = 2; i < pts.length; i += 2) {
          ctx.lineTo(pts[i], pts[i + 1]);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      }

      function render(now) {
        var pal = getPalette();
        var cm = CHAOS_MODES[chaosIdx];
        var strandCount = STRAND_MODES[strandIdx];
        var cx = size.w * 0.5 + MARGIN;
        var cy = size.h * 0.5 + MARGIN;
        var hx = hover.x + MARGIN;
        var hy = hover.y + MARGIN;
        var hoverRad = 105;
        var front = reveal * (path.perimeter * 0.5 + 80);

        ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
        ctx.clearRect(0, 0, size.w + MARGIN * 2, size.h + MARGIN * 2);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.globalCompositeOperation = pal.isLight ? 'source-over' : 'lighter';

        var n = samples.length;
        var cellsA = Math.max(4, Math.round(path.perimeter / 72));
        var cellsB = Math.max(8, Math.round(path.perimeter / 26));
        var cellsC = Math.max(12, Math.round(path.perimeter / 11));
        var bendAmp = cm.spread * 11;
        var rippleAmp = cm.spread * 4.5;
        var crinkleAmp = cm.chaos * 3.8;

        for (var si = 0; si < strandCount; si++) {
          var lead = si === 0;
          var seed = si * 7 + 3;
          var range = lead ? 0.65 : (1.05 + si * 0.16);
          var pts = new Array((n + 1) * 2);
          var avgHeat = 0;

          for (var i = 0; i <= n; i++) {
            var sp = samples[i % n];
            var px = cx + sp.x;
            var py = cy + sp.y;
            var ddx = px - hx;
            var ddy = py - hy;
            var heat = hover.power * Math.exp(-(ddx * ddx + ddy * ddy) / (hoverRad * hoverRad));

            var surge = 0;
            for (var pi = 0; pi < pulses.length; pi++) {
              var pulse = pulses[pi];
              var age = (now - pulse.born) / 1000;
              var gap = Math.abs(sp.s - pulse.s);
              gap = Math.min(gap, path.perimeter - gap);
              var wave = (gap - age * SURGE_SPEED) / 44;
              surge += Math.exp(-wave * wave) * Math.exp(-age * 1.25);
            }
            var hBoost = Math.min(1.3, heat * 0.9 + surge * 1.15);
            avgHeat += hBoost;

            var along = Math.min(sp.s, path.perimeter - sp.s);
            var revScale = along <= front ? 1 : 0;
            var a = ring1D(sp.u * cellsA, time * 0.72 + si * 3.1, cellsA, seed);
            var b = ring1D(sp.u * cellsB, time * 1.95 + si * 1.7, cellsB, seed + 1);
            var c = ring1D(sp.u * cellsC, time * 4.4 + si * 0.9, cellsC, seed + 2);
            var drift = lead ? 0 : wobble(si * 7.3, seed + 9) * 2.2 * cm.spread;
            var off = ((a * bendAmp + b * rippleAmp) * range + c * crinkleAmp) * (1 + hBoost * 0.55) + drift;
            var ox = sp.nx * off * revScale;
            var oy = sp.ny * off * revScale;
            pts[i * 2] = px + ox;
            pts[i * 2 + 1] = py + oy;
          }

          avgHeat /= (n + 1);
          var flicker = reduced ? 1 : (1 - 0.18 * (0.5 + 0.5 * wobble(time * 13 + si * 2.3, seed + 6)));
          var baseAlpha = (lead ? 0.92 : Math.max(0.28, 0.58 - si * 0.08)) * flicker * Math.min(1, 0.85 + avgHeat * 0.5);

          // Glow pass
          strokeStrand(pts, lead ? 7.5 : 5.0, rgba(pal.glow, pal.isLight ? baseAlpha * 0.22 : baseAlpha * 0.30));
          // Mid chromatic pass
          strokeStrand(pts, lead ? 3.0 : 1.7, rgba(mixRgb(pal.glow, pal.accent, avgHeat * 0.45), baseAlpha * (pal.isLight ? 0.72 : 0.65)));
          // Hot core pass
          if (lead || avgHeat > 0.12) {
            strokeStrand(pts, lead ? 1.25 : 0.85, rgba(pal.core, baseAlpha));
          }
        }

        // Bowing electric arcs leaping off the perimeter.
        for (var ai = 0; ai < sparks.length; ai++) {
          var spark = sparks[ai];
          var k = clamp((time - spark.born) / spark.life, 0, 1);
          var alpha = Math.sin(Math.PI * k);
          if (alpha < 0.02) continue;
          var steps = 16;
          var apts = new Array((steps + 1) * 2);
          for (var j = 0; j <= steps; j++) {
            var u = j / steps;
            var pt = pointOn(path, spark.from + (spark.to - spark.from) * u);
            var env = Math.sin(Math.PI * u);
            var jag = (ring1D(u * 4.5, time * 5.2 + spark.seed, 1024, spark.seed) * 0.7 +
                       ring1D(u * 10, time * 8.4 + spark.seed * 2, 1024, spark.seed + 5) * 0.3) *
                      (4 + cm.chaos * 7.5);
            var dist = (spark.bow + jag) * env;
            apts[j * 2] = cx + pt.x + pt.nx * dist;
            apts[j * 2 + 1] = cy + pt.y + pt.ny * dist;
          }
          strokeStrand(apts, 4.5, rgba(pal.accent, alpha * (pal.isLight ? 0.25 : 0.34)));
          strokeStrand(apts, 1.35, rgba(pal.core, alpha * 0.95));
        }

        // Bright surge wavefront dots racing along the card edge.
        for (var si2 = 0; si2 < pulses.length; si2++) {
          var pl = pulses[si2];
          var age2 = (now - pl.born) / 1000;
          var fade2 = Math.exp(-age2 * 1.45);
          if (fade2 < 0.05) continue;
          for (var dir = -1; dir <= 1; dir += 2) {
            var wp = pointOn(path, pl.s + dir * age2 * SURGE_SPEED);
            var gx = cx + wp.x;
            var gy = cy + wp.y;
            var grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, 18);
            grad.addColorStop(0, rgba(pal.core, fade2 * 0.9));
            grad.addColorStop(0.45, rgba(pal.accent, fade2 * 0.45));
            grad.addColorStop(1, rgba(pal.accent, 0));
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(gx, gy, 18, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.globalCompositeOperation = 'source-over';
      }

      function frame(now) {
        raf = requestAnimationFrame(frame);
        var dt = clamp((now - last) / 1000 || 0, 0, 0.05);
        last = now;
        if (!paused && !document.hidden) {
          time += dt * (reduced ? 0.25 : 1);
          if (reveal < 1) reveal = Math.min(1, reveal + dt / 0.85);
        }
        // Spring-damped hover attraction (k=120, c=19 from reference).
        var engaged = pointer.near;
        if (engaged && hover.power < 0.01) {
          hover.x = pointer.x;
          hover.y = pointer.y;
          hover.vx = 0;
          hover.vy = 0;
        }
        hover.vx += ((pointer.x - hover.x) * 120 - hover.vx * 19) * dt;
        hover.vy += ((pointer.y - hover.y) * 120 - hover.vy * 19) * dt;
        hover.x += hover.vx * dt;
        hover.y += hover.vy * dt;
        hover.power += ((engaged ? 1 : 0) - hover.power) * (1 - Math.exp(-dt / (engaged ? 0.22 : 0.45)));

        for (var i = sparks.length - 1; i >= 0; i--) {
          if (time - sparks[i].born > sparks[i].life) sparks.splice(i, 1);
        }
        for (var p = pulses.length - 1; p >= 0; p--) {
          if (now - pulses[p].born > 2000) pulses.splice(p, 1);
        }
        if (!paused && !reduced && reveal >= 1 && sparks.length < MAX_ARCS) {
          var cm = CHAOS_MODES[chaosIdx];
          var chance = dt * cm.arcs;
          if (Math.random() < chance * 4.5 * hover.power) {
            sparks.push(spawnArc(nearestOn(path, hover.x - size.w / 2, hover.y - size.h / 2)));
          } else if (Math.random() < chance * 0.9) {
            sparks.push(spawnArc(null));
          }
        }
        render(now);
      }

      function onMove(e) {
        var r = wrap.getBoundingClientRect();
        pointer.x = e.clientX - r.left;
        pointer.y = e.clientY - r.top;
        pointer.near = pointer.x >= -MARGIN * 0.7 && pointer.y >= -MARGIN * 0.7 &&
                       pointer.x <= r.width + MARGIN * 0.7 && pointer.y <= r.height + MARGIN * 0.7;
      }

      function onCardClick(e) {
        var r = wrap.getBoundingClientRect();
        var s = nearestOn(path, (e.clientX - r.left) - size.w / 2, (e.clientY - r.top) - size.h / 2);
        triggerSurge(s, true);
      }

      function onCardKey(e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerSurge(null, true);
        }
      }

      function onChaos() {
        chaosIdx = (chaosIdx + 1) % CHAOS_MODES.length;
        syncUi();
        if (out) out('chaos set to ' + CHAOS_MODES[chaosIdx].label.toLowerCase() + ' (' + CHAOS_MODES[chaosIdx].chaos + ')');
      }

      function onStrands() {
        strandIdx = (strandIdx + 1) % STRAND_MODES.length;
        syncUi();
        if (out) out('rendering ' + STRAND_MODES[strandIdx] + ' perimeter strands');
      }

      function onSurgeBtn() {
        triggerSurge(Math.random() * path.perimeter, true);
      }

      function onPause() {
        paused = !paused;
        pauseBtn.textContent = paused ? 'Resume' : 'Pause';
        pauseBtn.classList.toggle('on', paused);
        if (out) out(paused ? 'electric field paused' : 'electric field active');
      }

      var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
      if (ro) ro.observe(wrap);
      window.addEventListener('pointermove', onMove, { passive: true });
      card.addEventListener('click', onCardClick);
      card.addEventListener('keydown', onCardKey);
      chaosBtn.addEventListener('click', onChaos);
      strandsBtn.addEventListener('click', onStrands);
      surgeBtn.addEventListener('click', onSurgeBtn);
      pauseBtn.addEventListener('click', onPause);

      resize();
      syncUi();
      raf = requestAnimationFrame(frame);

      return function () {
        cancelAnimationFrame(raf);
        if (ro) ro.disconnect();
        window.removeEventListener('pointermove', onMove);
        card.removeEventListener('click', onCardClick);
        card.removeEventListener('keydown', onCardKey);
        chaosBtn.removeEventListener('click', onChaos);
        strandsBtn.removeEventListener('click', onStrands);
        surgeBtn.removeEventListener('click', onSurgeBtn);
        pauseBtn.removeEventListener('click', onPause);
      };
    }
  };
})();

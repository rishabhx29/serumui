/* SerumUI — Slosh Gauge (ported from React Bits SloshGauge, MIT).
   Draggable vertical calibrated level meter with sub-stepped spring-mass
   sloshing liquid meniscus, dual-tone tick marks, keyboard nudging, numeric
   readout, and preset level buttons. Zero external dependencies. */
(function () {
  'use strict';

  window.V04_DEMOS = window.V04_DEMOS || {};

  var STYLE_ID = 'v7-sg-styles';
  var H = 1 / 120;
  var DT_MAX = 0.05;
  var REST_POS = 0.05;
  var REST_VEL = 2;
  var STEP = 2;
  var BIG = 10;
  var BAND = 14;
  var TICKS = 5;

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var el = document.createElement('style');
    el.id = STYLE_ID;
    el.textContent = [
      '.v7-sg-stage { flex-direction: row; flex-wrap: wrap; gap: 36px; min-height: 310px; padding: 28px 24px; }',
      '.v7-sg-vessel {',
      '  position: relative; width: 132px; height: 248px; border-radius: 24px; overflow: hidden;',
      '  isolation: isolate; background: var(--surface);',
      '  border: 1px solid color-mix(in srgb, var(--border) 90%, var(--text) 10%);',
      '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.06), 0 18px 36px -22px color-mix(in srgb, var(--link) 35%, transparent);',
      '  cursor: ns-resize; outline: none; user-select: none; -webkit-user-select: none; touch-action: none;',
      '}',
      '.v7-sg-vessel:focus-visible { outline: 2px solid color-mix(in srgb, var(--accent) 65%, transparent); outline-offset: 4px; }',
      '.v7-sg-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; pointer-events: none; }',
      '.v7-sg-val {',
      '  position: absolute; bottom: 16px; left: 16px; z-index: 2;',
      '  display: inline-flex; align-items: baseline; gap: 2px;',
      '  font: 600 28px/1 var(--font); font-variant-numeric: tabular-nums; letter-spacing: -0.05em;',
      '  pointer-events: none; transition: color 120ms ease;',
      '}',
      '.v7-sg-unit { font-size: 0.54em; letter-spacing: -0.02em; opacity: 0.78; }',
      '.v7-sg-panel { display: flex; flex-direction: column; gap: 14px; min-width: 196px; max-width: 240px; }',
      '.v7-sg-k { font: 500 10px/1 var(--mono); letter-spacing: 0.14em; text-transform: uppercase; color: var(--accent); }',
      '.v7-sg-copy { margin: 0; font: 400 13px/1.55 var(--font); color: var(--muted); }',
      '.v7-sg-grid {',
      '  display: grid; grid-template-columns: 1fr 1fr; gap: 8px;',
      '  padding: 12px; border-radius: 10px; background: var(--surface);',
      '  border: 1px solid color-mix(in srgb, var(--border) 75%, transparent);',
      '}',
      '.v7-sg-stat { display: flex; flex-direction: column; gap: 4px; }',
      '.v7-sg-stat span:first-child { font: 500 9.5px/1 var(--mono); letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); }',
      '.v7-sg-stat span:last-child { font: 600 13px/1 var(--mono); font-variant-numeric: tabular-nums; color: var(--text); }',
      '.v7-sg-presets { display: flex; flex-wrap: wrap; gap: 6px; }'
    ].join('\n');
    document.head.appendChild(el);
  }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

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

  function onColor(rgb) {
    return (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1000 >= 150 ? '#111111' : '#ffffff';
  }

  var VISC_MODES = [
    { label: 'Low', viscosity: 0.18, tilt: 0.42, splash: 0.42 },
    { label: 'Med', viscosity: 0.35, tilt: 0.32, splash: 0.24 },
    { label: 'Thick', viscosity: 0.72, tilt: 0.22, splash: 0.10 }
  ];

  var PRESETS = [0, 25, 60, 85, 100];

  window.V04_DEMOS.slosh_gauge = {
    html: function () {
      var presetHtml = PRESETS.map(function (v) {
        return '<button class="v7-btn' + (v === 60 ? ' on' : '') + '" type="button" data-sg-preset="' + v + '">' + v + '%</button>';
      }).join('');
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage v7-sg-stage">' +
          '<div class="v7-sg-vessel" id="v7SgVessel" role="slider" tabindex="0" aria-label="Liquid level" aria-valuemin="0" aria-valuemax="100" aria-valuenow="60" aria-orientation="vertical">' +
            '<canvas class="v7-sg-canvas" id="v7SgCanvas" aria-hidden="true"></canvas>' +
            '<span class="v7-sg-val" id="v7SgVal"><span id="v7SgNum">60</span><span class="v7-sg-unit">%</span></span>' +
          '</div>' +
          '<div class="v7-sg-panel">' +
            '<span class="v7-sg-k">Spring-Damped Meniscus</span>' +
            '<p class="v7-sg-copy">Drag vertically inside the vessel — or use arrow keys — to drive coupled tilt &amp; curl wave harmonics.</p>' +
            '<div class="v7-sg-grid">' +
              '<div class="v7-sg-stat"><span>Level</span><span id="v7SgStatLvl">60%</span></div>' +
              '<div class="v7-sg-stat"><span>Velocity</span><span id="v7SgStatVel">0.0</span></div>' +
              '<div class="v7-sg-stat"><span>Lean</span><span id="v7SgStatLean">0.00</span></div>' +
              '<div class="v7-sg-stat"><span>Viscosity</span><span id="v7SgStatVis">Med</span></div>' +
            '</div>' +
            '<div class="v7-sg-presets">' + presetHtml + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">SLOSH GAUGE</span>' +
          '<span class="v7-grow"></span>' +
          '<button class="v7-btn" id="v7SgVisc" type="button">Viscosity: Med</button>' +
          '<button class="v7-btn on" id="v7SgKick" type="button">Slosh!</button>' +
        '</div>' +
        '<div class="v7-out" data-out>level 60% · drag vertically or pick a preset</div>' +
      '</div>';
    },
    mount: function (root, out) {
      ensureStyles();
      var vessel = root.querySelector('#v7SgVessel');
      var canvas = root.querySelector('#v7SgCanvas');
      var valEl = root.querySelector('#v7SgVal');
      var numEl = root.querySelector('#v7SgNum');
      var statLvl = root.querySelector('#v7SgStatLvl');
      var statVel = root.querySelector('#v7SgStatVel');
      var statLean = root.querySelector('#v7SgStatLean');
      var statVis = root.querySelector('#v7SgStatVis');
      var viscBtn = root.querySelector('#v7SgVisc');
      var kickBtn = root.querySelector('#v7SgKick');
      var presetBtns = Array.prototype.slice.call(root.querySelectorAll('[data-sg-preset]'));
      if (!vessel || !canvas) return null;
      var ctx = canvas.getContext('2d');
      if (!ctx) return null;

      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var viscIdx = 1;
      var w = 132;
      var h = 248;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var grip = null;
      var raf = 0;

      var sim = {
        pull: 0.84,
        curl: 0,
        curlRate: 0,
        seconds: 0,
        x: 60,
        v: 0,
        slope: 0,
        rate: 0,
        L: 60,
        last: 0
      };

      function syncSize() {
        w = Math.max(80, Math.round(vessel.offsetWidth || 132));
        h = Math.max(120, Math.round(vessel.offsetHeight || 248));
        dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      function syncReadout() {
        var n = Math.round(sim.L);
        numEl.textContent = String(n);
        vessel.setAttribute('aria-valuenow', String(n));
        vessel.setAttribute('aria-valuetext', n + '%');
        statLvl.textContent = n + '%';
        statVel.textContent = sim.v.toFixed(1);
        statLean.textContent = sim.slope.toFixed(2);
        statVis.textContent = VISC_MODES[viscIdx].label;
        presetBtns.forEach(function (b) {
          b.classList.toggle('on', Number(b.getAttribute('data-sg-preset')) === n);
        });
      }

      function buildTicksPath() {
        var count = TICKS * 5;
        var outArr = [];
        for (var i = 1; i < count; i++) {
          var major = (i % 5) === 0;
          var ty = (i * h) / count;
          var len = Math.min(w * 0.21, major ? 22 : 14);
          var x1 = w - len;
          var x2 = w - Math.min(10, w * 0.08);
          outArr.push({ y: ty, x1: x1, x2: x2, major: major });
        }
        return outArr;
      }

      function paint() {
        var cs = getComputedStyle(root);
        var glassRgb = parseColor(cs.getPropertyValue('--surface'), [21, 25, 30]);
        var linkRgb = parseColor(cs.getPropertyValue('--link'), [147, 186, 237]);
        var accentRgb = parseColor(cs.getPropertyValue('--accent'), [232, 96, 91]);
        var liquidRgb = mixRgb(linkRgb, accentRgb, 0.28);
        var glassInk = onColor(glassRgb);
        var liquidInk = onColor(liquidRgb);

        var vm = VISC_MODES[viscIdx];
        var y = h * (1 - sim.x / 100);
        var edge = clamp(Math.min(y, h - y) / (0.22 * w), 0, 1);
        var moving = !reduced && vm.viscosity > 0 && vm.tilt > 0;
        var lean = moving ? edge * clamp(sim.slope * 0.15, -0.22, 0.22) : 0;
        var kick = moving ? edge * clamp(sim.curl * 0.24, -0.10, 0.10) : 0;
        var swell = moving ? edge * Math.min(0.055, vm.tilt * 0.12) : 0;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        var segs = 36;
        var t = sim.seconds;
        var frontPts = new Array(segs + 1);
        var backPts = new Array(segs + 1);
        for (var i = 0; i <= segs; i++) {
          var u = i / segs;
          var x = u * Math.PI;
          var primary = Math.cos(x);
          var second = Math.cos(2 * x);
          var third = Math.cos(3 * x);
          var roll = Math.sin(t * 1.7 + 1.1) * primary + 0.57 * Math.sin(t * 2.43) * second;
          var drift = 0.27 * Math.cos(t * 3.11 + 0.4) * third;
          var crest = lean * primary + kick * second + swell * (roll + drift);
          var back = 0.52 * lean * primary - kick * third - swell * (roll - drift);
          var front = crest + 0.16 * lean * third;
          frontPts[i] = clamp(y - front * w, 0, h);
          backPts[i] = clamp(y - back * w, 0, h);
        }

        // Back harmonic ripple layer
        if (sim.x > 0.1) {
          ctx.beginPath();
          ctx.moveTo(0, h);
          for (var b = 0; b <= segs; b++) {
            ctx.lineTo((b / segs) * w, backPts[b]);
          }
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.fillStyle = rgba(liquidRgb, 0.42);
          ctx.fill();
        }

        // Front primary meniscus layer
        if (sim.x > 0.1) {
          ctx.beginPath();
          ctx.moveTo(0, h);
          for (var f = 0; f <= segs; f++) {
            ctx.lineTo((f / segs) * w, frontPts[f]);
          }
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.fillStyle = rgba(liquidRgb, 1);
          ctx.fill();

          // Specular meniscus crest edge
          if (sim.x < 99.4) {
            ctx.beginPath();
            for (var s = 0; s <= segs; s++) {
              var sx = (s / segs) * w;
              if (s === 0) ctx.moveTo(sx, frontPts[s]);
              else ctx.lineTo(sx, frontPts[s]);
            }
            ctx.strokeStyle = 'rgba(255,255,255,0.42)';
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
        }

        // Dual-tone calibrated right-edge scale ticks
        var ticks = buildTicksPath();
        ctx.lineCap = 'round';
        // Pass 1: over glass
        for (var k = 0; k < ticks.length; k++) {
          var tk = ticks[k];
          ctx.beginPath();
          ctx.moveTo(tk.x1, tk.y);
          ctx.lineTo(tk.x2, tk.y);
          ctx.strokeStyle = glassInk;
          ctx.globalAlpha = tk.major ? 0.56 : 0.24;
          ctx.lineWidth = tk.major ? 1.5 : 1;
          ctx.stroke();
        }
        // Pass 2: clipped inside liquid surface
        if (sim.x > 0.1 && liquidInk !== glassInk) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(0, h);
          for (var cf = 0; cf <= segs; cf++) {
            ctx.lineTo((cf / segs) * w, frontPts[cf]);
          }
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.clip();
          for (var k2 = 0; k2 < ticks.length; k2++) {
            var tk2 = ticks[k2];
            ctx.beginPath();
            ctx.moveTo(tk2.x1, tk2.y);
            ctx.lineTo(tk2.x2, tk2.y);
            ctx.strokeStyle = liquidInk;
            ctx.globalAlpha = tk2.major ? 0.65 : 0.30;
            ctx.lineWidth = tk2.major ? 1.5 : 1;
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.globalAlpha = 1;

        // Readout ink flips based on liquid coverage
        valEl.style.color = (h - y > Math.min(34, w * 0.28)) ? liquidInk : glassInk;
      }

      function tick(now) {
        raf = requestAnimationFrame(tick);
        var vm = VISC_MODES[viscIdx];
        var dt = sim.last ? Math.min((now - sim.last) / 1000, DT_MAX) : H;
        sim.last = now;

        if (vm.viscosity <= 0 || reduced) {
          sim.x = sim.L;
          sim.v = sim.slope = sim.rate = sim.curl = sim.curlRate = 0;
        } else {
          sim.seconds += dt;
          var frequency = (grip ? 44 : 23) - 13 * clamp(vm.viscosity, 0, 1);
          var k = frequency * frequency;
          var c = 2 * (grip ? 0.84 : 0.68) * frequency;
          var rest = vm.splash * 0.55;
          var steps = Math.max(1, Math.ceil(dt / H));
          var hStep = dt / steps;
          for (var n = steps; n > 0; n--) {
            sim.v += (k * (sim.L - sim.x) - c * sim.v) * hStep;
            var force = Math.tanh(sim.v / 190) * vm.tilt;
            var tiltTarget = force * 3.2 * sim.pull;
            var curlTarget = force * (2 * sim.pull * sim.pull - 1) * (0.9 + vm.splash);
            sim.curlRate += (390 * (curlTarget - sim.curl) - (10 + 8 * vm.viscosity) * sim.curlRate) * hStep;
            sim.curl += sim.curlRate * hStep;
            sim.rate += (192 * (tiltTarget - sim.slope) - (6 + 8 * vm.viscosity) * sim.rate) * hStep;
            sim.slope += sim.rate * hStep;
            sim.x += sim.v * hStep;
            if (sim.x > 100) {
              sim.x = 100;
              sim.v = -sim.v * rest;
            } else if (sim.x < 0) {
              sim.x = 0;
              sim.v = -sim.v * rest;
            }
          }
          if (Math.abs(sim.L - sim.x) < REST_POS && Math.abs(sim.v) < REST_VEL &&
              Math.abs(sim.curlRate) < 0.05 && Math.abs(sim.curl) < 0.004 &&
              Math.abs(sim.rate) < 0.05 && Math.abs(sim.slope) < 0.005) {
            sim.x = sim.L;
            sim.v = sim.rate = sim.slope = sim.curl = sim.curlRate = 0;
          }
        }
        paint();
        statVel.textContent = sim.v.toFixed(1);
        statLean.textContent = sim.slope.toFixed(2);
      }

      function setLevel(next, announce) {
        sim.L = clamp(next, 0, 100);
        if (!grip) sim.pull = 0.84;
        if (reduced) { sim.x = sim.L; sim.v = 0; }
        syncReadout();
        if (announce && out) out('level ' + Math.round(sim.L) + '% · viscosity ' + VISC_MODES[viscIdx].label.toLowerCase());
      }

      function pullAt(clientX, rect) {
        return Math.cos(Math.PI * clamp((clientX - rect.left) / rect.width, 0, 1));
      }

      function levelAt(clientY, g) {
        return clamp(((g.rect.bottom - clientY) / g.scale / (vessel.offsetHeight || g.rect.height)) * 100, 0, 100);
      }

      function onDown(e) {
        if (grip || e.button !== 0) return;
        var rect = vessel.getBoundingClientRect();
        var scale = rect.height / (vessel.offsetHeight || rect.height) || 1;
        vessel.focus({ preventScroll: true });
        var markerY = rect.top + ((100 - sim.L) / 100) * rect.height;
        grip = {
          id: e.pointerId,
          rect: rect,
          scale: scale,
          band: Math.abs(e.clientY - markerY) <= BAND * scale,
          grab: ((e.clientY - markerY) / rect.height) * 100,
          at: sim.L
        };
        sim.pull = pullAt(e.clientX, rect);
        try { vessel.setPointerCapture(e.pointerId); } catch (_) {}
        if (!grip.band) setLevel(levelAt(e.clientY, grip), false);
      }

      function onMove(e) {
        if (!grip || grip.id !== e.pointerId) return;
        sim.pull = pullAt(e.clientX, grip.rect);
        var at = levelAt(e.clientY, grip);
        setLevel(at + (grip.band && at > 0 && at < 100 ? grip.grab : 0), false);
      }

      function onUp(e, cancelled) {
        if (!grip || grip.id !== e.pointerId) return;
        var prev = grip.at;
        grip = null;
        try { vessel.releasePointerCapture(e.pointerId); } catch (_) {}
        if (cancelled) setLevel(prev, true);
        else if (out) out('level ' + Math.round(sim.L) + '% · spring settled');
      }

      function onKey(e) {
        if (e.key === 'Escape' && grip) {
          onUp({ pointerId: grip.id }, true);
          return;
        }
        var d = e.shiftKey ? BIG : STEP;
        var next;
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') next = sim.L + d;
        else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') next = sim.L - d;
        else if (e.key === 'PageUp') next = sim.L + BIG;
        else if (e.key === 'PageDown') next = sim.L - BIG;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = 100;
        else return;
        e.preventDefault();
        setLevel(next, true);
      }

      function onVisc() {
        viscIdx = (viscIdx + 1) % VISC_MODES.length;
        viscBtn.textContent = 'Viscosity: ' + VISC_MODES[viscIdx].label;
        syncReadout();
        if (out) out('viscosity set to ' + VISC_MODES[viscIdx].label.toLowerCase() + ' (' + VISC_MODES[viscIdx].viscosity + ')');
      }

      function onKick() {
        var dir = sim.slope >= 0 ? -1 : 1;
        sim.v += dir * 165;
        sim.rate += dir * 18;
        sim.curlRate -= dir * 24;
        if (out) out('slosh impulse applied · watch meniscus ring down');
      }

      function onPointerUp(e) { onUp(e, false); }
      function onPointerCancel(e) { onUp(e, true); }

      var presetHandlers = presetBtns.map(function (b) {
        var fn = function () { setLevel(Number(b.getAttribute('data-sg-preset')), true); };
        b.addEventListener('click', fn);
        return { el: b, fn: fn };
      });

      var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
      if (ro) ro.observe(vessel);
      vessel.addEventListener('pointerdown', onDown);
      vessel.addEventListener('pointermove', onMove);
      vessel.addEventListener('pointerup', onPointerUp);
      vessel.addEventListener('pointercancel', onPointerCancel);
      vessel.addEventListener('lostpointercapture', onPointerCancel);
      vessel.addEventListener('keydown', onKey);
      viscBtn.addEventListener('click', onVisc);
      kickBtn.addEventListener('click', onKick);

      syncSize();
      syncReadout();
      raf = requestAnimationFrame(tick);

      return function () {
        cancelAnimationFrame(raf);
        if (ro) ro.disconnect();
        vessel.removeEventListener('pointerdown', onDown);
        vessel.removeEventListener('pointermove', onMove);
        vessel.removeEventListener('pointerup', onPointerUp);
        vessel.removeEventListener('pointercancel', onPointerCancel);
        vessel.removeEventListener('lostpointercapture', onPointerCancel);
        vessel.removeEventListener('keydown', onKey);
        viscBtn.removeEventListener('click', onVisc);
        kickBtn.removeEventListener('click', onKick);
        presetHandlers.forEach(function (h) { h.el.removeEventListener('click', h.fn); });
      };
    }
  };
})();

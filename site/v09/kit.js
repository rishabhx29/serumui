/* SerumUI — Round 09 shared helper kit for UI component demos.
   Tiny, dependency-free utilities: math, easing, colour parsing, live Serum
   theme sampling (reads the CSS custom properties the site writes on :root),
   reduced-motion probe, and a compact rAF scheduler. */
(function () {
  'use strict';

  var docEl = document.documentElement;

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInCubic(t) { return t * t * t; }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOutQuint(t) { return 1 - Math.pow(1 - t, 5); }
  function backOut(t, c) {
    c = c == null ? 1.70158 : c;
    var u = t - 1;
    return 1 + (c + 1) * u * u * u + c * u * u;
  }
  // Damped spring evaluation: returns position from 0 -> 1 with overshoot.
  function spring(t, opts) {
    opts = opts || {};
    var bounce = opts.bounce == null ? 0.28 : opts.bounce;
    var damp = opts.damp == null ? 7 : opts.damp;
    var freq = opts.freq == null ? 11 : opts.freq;
    if (t >= 1) return 1;
    return 1 - Math.exp(-damp * t) * Math.cos(freq * t * (0.6 + bounce));
  }
  function wrap(v) { return v - Math.floor(v); }

  function parseColor(input) {
    if (Array.isArray(input)) return input;
    var s = String(input || '').trim();
    if (!s) return null;
    var hex = /^#([0-9a-f]{3,8})$/i.exec(s);
    if (hex) {
      var h = hex[1];
      if (h.length === 3 || h.length === 4) {
        return [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)];
      }
      if (h.length >= 6) {
        return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
      }
    }
    var rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
    if (rgb) return [Math.round(+rgb[1]), Math.round(+rgb[2]), Math.round(+rgb[3])];
    return null;
  }
  function mixRgb(a, b, t) {
    return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];
  }
  function css(rgb, alpha) {
    if (alpha == null) alpha = 1;
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + alpha + ')';
  }
  function luma(rgb) { return (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255; }

  function cssVar(name, fallback) {
    var v = getComputedStyle(docEl).getPropertyValue(name);
    v = v ? v.trim() : '';
    return v || fallback;
  }

  var FALLBACK = {
    bg: '#060607', sunken: '#030304', surface: '#0e0e10', raised: '#151518',
    border: '#2a2a30', text: '#f3f1ed', muted: '#9b9995', faint: '#676561',
    accent: '#e02424', link: '#93baed', ok: '#7ccd8e', warn: '#e0ae57', danger: '#ff5b57'
  };

  function theme() {
    var out = {};
    var keys = Object.keys(FALLBACK);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var rgb = parseColor(cssVar('--' + k, FALLBACK[k])) || parseColor(FALLBACK[k]);
      out[k] = rgb;
      out[k + 'Css'] = css(rgb);
    }
    out.dark = luma(out.bg) < 0.5;
    out.accentSoft = mixRgb(out.accent, out.surface, 0.86);
    out.inkOnAccent = luma(out.accent) > 0.56 ? out.bg : [255, 255, 255];
    return out;
  }

  // Watches Serum palette changes (documentElement inline style / attrs).
  function watchTheme(onChange) {
    var sig = '';
    function snap() {
      var t = theme();
      return t.accent.join(',') + '|' + t.link.join(',') + '|' + t.text.join(',') + '|' + t.bg.join(',') + '|' + t.warn.join(',');
    }
    sig = snap();
    var check = function () {
      var s = snap();
      if (s !== sig) { sig = s; onChange(theme()); }
    };
    var mo = null;
    if (typeof MutationObserver === 'function') {
      mo = new MutationObserver(check);
      mo.observe(docEl, { attributes: true, attributeFilter: ['style', 'class', 'data-pack', 'data-theme'] });
      if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ['style', 'class', 'data-pack', 'data-theme'] });
    }
    var timer = setInterval(check, 600);
    return function stop() {
      clearInterval(timer);
      if (mo) mo.disconnect();
    };
  }

  function reduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function fmt(n) {
    try { return new Intl.NumberFormat('en-US').format(n); } catch (e) { return String(n); }
  }

  // Compact rAF scheduler with visibility pause + deterministic cleanup.
  function ticker(step) {
    var raf = 0;
    var last = 0;
    var running = false;
    function frame(now) {
      raf = 0;
      if (!running) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      var again = step(dt, now);
      if (again !== false && running) raf = requestAnimationFrame(frame);
      else last = 0;
    }
    return {
      wake: function () { if (running && !raf) raf = requestAnimationFrame(frame); },
      start: function () { running = true; if (!raf) raf = requestAnimationFrame(frame); },
      restart: function () { last = 0; if (running && !raf) raf = requestAnimationFrame(frame); },
      stop: function () { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; },
      isRunning: function () { return running; }
    };
  }

  // Deterministic hash in [0, 1) for procedural canvas artwork.
  function hash(n) {
    var s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function debounce(fn, ms) {
    var t = 0;
    return function () {
      clearTimeout(t);
      t = setTimeout(fn, ms);
    };
  }

  window.V09 = {
    clamp: clamp, lerp: lerp, wrap: wrap,
    easeOutCubic: easeOutCubic, easeInCubic: easeInCubic, easeInOutCubic: easeInOutCubic,
    easeOutQuint: easeOutQuint, backOut: backOut, spring: spring,
    parseColor: parseColor, mixRgb: mixRgb, css: css, luma: luma,
    theme: theme, watchTheme: watchTheme, reduced: reduced, fmt: fmt,
    ticker: ticker, hash: hash, debounce: debounce
  };
})();

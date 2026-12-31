/* SerumUI — Agent State Orb.
   Exact 196-dot, 9-formation morphing indicator; themed from active Serum tokens. */
(function (global) {
  'use strict';

  var COUNT = 196;
  var TAU = Math.PI * 2;
  var GOLDEN = Math.PI * (3 - Math.sqrt(5));
  var ACTIONS = ['thinking', 'listening', 'speaking', 'searching', 'working', 'planning', 'building', 'analyzing', 'processing'];
  var TEMPO = 0.7;

  function seeded(i) {
    var x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function rotate(p, ax, ay, az) {
    var x = p[0], y = p[1], z = p[2];
    var cy = Math.cos(ax), sy = Math.sin(ax);
    var y1 = y * cy - z * sy, z1 = y * sy + z * cy;
    cy = Math.cos(ay); sy = Math.sin(ay);
    var x2 = x * cy + z1 * sy, z2 = -x * sy + z1 * cy;
    cy = Math.cos(az || 0); sy = Math.sin(az || 0);
    return [x2 * cy - y1 * sy, x2 * sy + y1 * cy, z2];
  }
  function project(p, size, fov) {
    var k = (fov || 3.2) / ((fov || 3.2) - p[2]);
    var half = size / 2;
    return { x: half + p[0] * k * half * 0.82, y: half - p[1] * k * half * 0.82, depth: (p[2] + 1) / 2, scale: k };
  }
  function fibonacciSphere(count) {
    var out = [];
    for (var i = 0; i < count; i++) {
      var y = 1 - (i / (count - 1)) * 2;
      var r = Math.sqrt(1 - y * y);
      var a = GOLDEN * i;
      out.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    return out;
  }
  function shapes(sphere) {
    function spin(p, t, pitch, speed) { return rotate(p, pitch === undefined ? 0.35 : pitch, t * (speed === undefined ? 0.5 : speed)); }
    return {
      thinking: function (i, t) {
        var p = sphere[i];
        var r = spin([p[0] * 0.85, p[1] * 0.85, p[2] * 0.85], t);
        return [r[0], r[1], r[2], 0.55 + Math.exp(-Math.pow(p[1] - Math.sin(t * 1.6), 2) * 9) * 0.8];
      },
      listening: function (i, t) {
        var ring = i % 4;
        var k = Math.floor(i / 4) / (COUNT / 4);
        var phase = (ring / 4 + t * 0.28) % 1;
        var r = 0.95 * (1 - phase);
        var a = k * TAU + ring;
        return [Math.cos(a) * r, Math.sin(a) * r, 0, 0.25 + Math.sin(phase * Math.PI) * 0.9];
      },
      speaking: function (i, t) {
        var p = sphere[i];
        var swell = 0.78 + 0.14 * Math.sin(p[1] * 7 + t * 7) * (0.6 + 0.4 * Math.sin(t * 2.3));
        var r = spin([p[0] * swell, p[1] * 0.85, p[2] * swell], t, 0.2, 0.35);
        return [r[0], r[1], r[2], 0.7 + (swell - 0.78) * 2.5];
      },
      searching: function (i, t) {
        var r = Math.sqrt((i + 0.5) / COUNT) * 0.95;
        var a = i * GOLDEN;
        var beam = (((t * 1.4 - a) % TAU) + TAU) % TAU;
        var p = rotate([Math.cos(a) * r, 0, Math.sin(a) * r], -0.95, t * 0.15);
        return [p[0], p[1], p[2], 0.3 + Math.exp(-beam * 1.6) * 1.1];
      },
      working: function (i, t) {
        var r = 0.35 + seeded(i) * 0.6;
        var tilt = (seeded(i + 99) - 0.5) * 2.2;
        var speed = 0.6 + seeded(i + 7) * 1.4;
        var a = seeded(i + 3) * TAU + t * speed * (0.9 / r);
        var p = rotate([Math.cos(a) * r, 0, Math.sin(a) * r], tilt, seeded(i + 11) * TAU);
        return [p[0], p[1], p[2], 0.7];
      },
      planning: function (i, t) {
        var strand = i % 2;
        var k = Math.floor(i / 2) / (COUNT / 2);
        var a = k * TAU * 2 + t * 1.1 + strand * Math.PI;
        var head = (t * 0.35) % 1;
        return [Math.cos(a) * 0.42, (k - 0.5) * 1.9, Math.sin(a) * 0.42,
          0.45 + Math.exp(-Math.pow(k - head, 2) * 160) * 1.1];
      },
      building: function (i, t) {
        var p = sphere[i];
        var m = Math.max(Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2]));
        var r = rotate([(p[0] / m) * 0.6, (p[1] / m) * 0.6, (p[2] / m) * 0.6], -0.55, t * 0.6 + 0.8);
        return [r[0], r[1], r[2], 0.75];
      },
      analyzing: function (i, t) {
        var n = 14;
        var gx = ((i % n) / (n - 1)) * 2 - 1;
        var gz = (Math.floor(i / n) / (n - 1)) * 2 - 1;
        var h = Math.sin(gx * 3.2 + t * 2.4) * Math.cos(gz * 2.4 - t * 1.3) * 0.16;
        var r = rotate([gx * 0.8, h, gz * 0.8], -0.8, t * 0.12 + 0.5);
        return [r[0], r[1], r[2], 0.4 + (h + 0.16) * 3];
      },
      processing: function (i, t) {
        var u = (i / COUNT) * TAU;
        var v = ((i * 0.618) % 1) * TAU + t * 2;
        var R = 0.6, rr = 0.24;
        var r = rotate([(R + rr * Math.cos(v)) * Math.cos(u), rr * Math.sin(v),
          (R + rr * Math.cos(v)) * Math.sin(u)], 0.9 + Math.sin(t * 0.4) * 0.2, t * 0.5);
        return [r[0], r[1], r[2], 0.75];
      }
    };
  }

  var FORMATIONS = shapes(fibonacciSphere(COUNT));

  function readRGB(name, fb) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb;
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
    if (m) {
      var h = m[1];
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var n = parseInt(h, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    var r = /rgba?\(([^)]+)\)/.exec(v);
    if (r) {
      var p = r[1].split(',').map(parseFloat);
      return [p[0], p[1], p[2]];
    }
    return fb;
  }
  function rgba(c, a) {
    return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + Math.min(1, Math.max(0, a)).toFixed(3) + ')';
  }
  function mixc(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  function create(canvas, options) {
    var opts = Object.assign({ action: 'thinking', size: 168, onAction: null }, options || {});
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;

    var action = ACTIONS.indexOf(opts.action) >= 0 ? opts.action : 'thinking';
    var from = new Float32Array(COUNT * 3);
    var current = new Float32Array(COUNT * 3);
    var fromLight = new Float32Array(COUNT);
    var currentLight = new Float32Array(COUNT);
    var started = -Infinity;
    var seededOnce = false;
    var time = 0;
    var last = 0;
    var raf = 0;
    var paused = false;
    var disposed = false;
    var visible = true;
    var ink = null, accent = null, highlight = null;

    function setAction(next) {
      if (ACTIONS.indexOf(next) < 0 || next === action) return;
      from.set(current);
      fromLight.set(currentLight);
      action = next;
      started = null;
      if (opts.onAction) opts.onAction(action);
    }

    function refreshTheme() {
      ink = readRGB('--text', [243, 241, 237]);
      accent = readRGB('--accent', [224, 36, 36]);
      highlight = mixc(accent, [255, 255, 255], 0.32);
    }

    function draw() {
      if (disposed) return;
      if (!ink) refreshTheme();
      var size = canvas.clientWidth || opts.size || 168;
      var dpr = Math.min(global.devicePixelRatio || 1, 2);
      var px = Math.max(1, Math.round(size * dpr));
      if (canvas.width !== px || canvas.height !== px) { canvas.width = px; canvas.height = px; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      var shape = FORMATIONS[action];
      if (started === null) started = time;
      var elapsed = time - started;
      var small = size < 32;
      var every = small ? 3 : 1;
      var r = small ? Math.max(0.9, size / 30) : Math.max(0.55, size / 56);
      var drawn = [];

      for (var i = 0; i < COUNT; i++) {
        var pt = shape(i, time);
        var x = pt[0], y = pt[1], z = pt[2], light = pt[3];
        if (seededOnce) {
          var delay = seeded(i + 5) * 0.35;
          var k = smooth(Math.min(1, Math.max(0, (elapsed - delay) / 1.1)));
          if (k < 1) {
            x = from[i * 3] + (x - from[i * 3]) * k;
            y = from[i * 3 + 1] + (y - from[i * 3 + 1]) * k;
            z = from[i * 3 + 2] + (z - from[i * 3 + 2]) * k;
            light = fromLight[i] + (light - fromLight[i]) * k;
          }
        }
        current[i * 3] = x; current[i * 3 + 1] = y; current[i * 3 + 2] = z;
        currentLight[i] = light;
        if (i % every) continue;
        var pr = project([x, y, z], size);
        var a = (small ? 0.45 + pr.depth * 0.55 : 0.2 + pr.depth * 0.6) * light;
        drawn.push({ x: pr.x, y: pr.y, depth: pr.depth, scale: pr.scale, a: a, light: light });
      }
      seededOnce = true;
      drawn.sort(function (a, b) { return a.depth - b.depth; });
      for (var d = 0; d < drawn.length; d++) {
        var q = drawn[d];
        if (q.a <= 0.01 || r <= 0) continue;
        // Light bands sweep in the active accent; base dots stay crisp theme ink.
        var col = q.light > 0.95 ? mixc(ink, highlight, Math.min(1, (q.light - 0.95) * 1.4)) : ink;
        ctx.fillStyle = rgba(col, q.a);
        ctx.beginPath();
        ctx.arc(q.x, q.y, r * q.scale, 0, TAU);
        ctx.fill();
      }
    }

    function frame(now) {
      if (disposed) return;
      raf = global.requestAnimationFrame(frame);
      if (!last) last = now;
      var dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      if (paused || !visible || document.hidden) return;
      time += dt * TEMPO;
      draw();
    }

    var io = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(function (e) { visible = !!(e[0] && e[0].isIntersecting); }, { threshold: 0.01 });
      io.observe(canvas);
    }
    var ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(function () { draw(); });
      ro.observe(canvas);
    }
    var mo = null;
    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(function () { refreshTheme(); draw(); });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] });
    }
    draw();
    raf = global.requestAnimationFrame(frame);

    return {
      setAction: setAction,
      getAction: function () { return action; },
      refreshTheme: function () { refreshTheme(); draw(); },
      pause: function () { paused = true; },
      resume: function () { paused = false; last = 0; },
      dispose: function () {
        disposed = true;
        global.cancelAnimationFrame(raf);
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        if (mo) mo.disconnect();
      }
    };
  }

  global.SerumAgentOrb = { create: create, ACTIONS: ACTIONS, COUNT: COUNT };
})(window);

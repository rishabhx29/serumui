/* SerumUI — Hypnotic Pattern.
   Seamless 60 FPS op-art tile loops: kaleidoscopic lotus, moiré rings,
   pinwheel spirals, warped checker, wave lattice and starburst rays —
   coloured strictly from the active Serum tokens. */
(function (global) {
  'use strict';

  var STYLES = ['lotus', 'moire', 'spiral', 'checker', 'lattice', 'rays'];
  var VS = `#version 300 es
  in vec2 aPos;
  out vec2 vUv;
  void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

  var FS = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 o;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uStyle;
  uniform float uTiles;
  uniform vec3 uBg;
  uniform vec3 uAccent;
  uniform vec3 uText;
  uniform vec3 uLink;

  const float PI = 3.14159265;

  void main() {
    vec2 uv = vUv;
    float aspect = uRes.x / max(1.0, uRes.y);
    // Seamless repeating tiles across the canvas.
    vec2 t = vec2(uv.x * aspect, uv.y) * uTiles;
    vec2 cell = fract(t) * 2.0 - 1.0;
    float r = length(cell);
    float a = atan(cell.y, cell.x);
    float t1 = uTime;
    vec3 col = uBg;

    if (uStyle < 0.5) {
      // Lotus bloom: 8-fold kaleidoscope with ribbed petals and inner rosette.
      float n = 8.0;
      float af = abs(mod(a + PI / n, 2.0 * PI / n) - PI / n);
      float petal = sin(r * 9.0 - t1 * 0.65 + sin(af * n * 2.0) * 0.6);
      float ribs = sin(af * 46.0 + r * 7.0) * 0.5 + 0.5;
      float ring = smoothstep(0.20, 0.24, r) - smoothstep(0.62, 0.68, r);
      float inner = smoothstep(0.22, 0.26, r);
      vec3 c1 = mix(uAccent, uText, ribs * 0.45);
      vec3 c2 = mix(uLink, uBg, ribs * 0.55);
      col = mix(uBg, c1, smoothstep(-0.1, 0.35, petal) * inner);
      col = mix(col, c2, ring * smoothstep(0.15, 0.55, -petal));
      float core = 1.0 - smoothstep(0.05, 0.24, r);
      col = mix(col, mix(uAccent, uLink, ribs), core);
    } else if (uStyle < 1.5) {
      // Concentric moire interference rings.
      float d1 = sin(r * 42.0 - t1 * 1.4);
      float d2 = sin(length(cell - vec2(0.28 * cos(t1 * 0.4), 0.28 * sin(t1 * 0.4))) * 38.0);
      float m = d1 * d2;
      col = mix(uBg, mix(uAccent, uLink, 0.5 + 0.5 * sin(t1 * 0.3)), smoothstep(-0.2, 0.5, m));
      col = mix(col, uText, smoothstep(0.72, 0.95, m) * 0.55);
    } else if (uStyle < 2.5) {
      // Pinwheel spiral arms.
      float arms = sin(a * 10.0 + r * 16.0 - t1 * 1.6);
      float band = sin(r * 10.0 - t1 * 0.8);
      col = mix(uBg, uAccent, smoothstep(-0.15, 0.4, arms));
      col = mix(col, uLink, smoothstep(0.3, 0.8, band) * 0.65);
      col = mix(col, uText, smoothstep(0.82, 0.99, arms) * 0.5);
    } else if (uStyle < 3.5) {
      // Radially warped checkerboard.
      float w = sin(r * 7.0 - t1 * 0.9) * 0.24;
      vec2 q = vec2(a / PI * 2.0 + w, r * 5.0 - t1 * 0.35);
      float c = mod(floor(q.x * 2.0) + floor(q.y * 4.0), 2.0);
      col = mix(uBg, mix(uAccent, uLink, 0.25 + 0.25 * sin(r * 8.0)), c);
      col = mix(col, uText, (1.0 - smoothstep(0.0, 0.04, abs(fract(q.y * 4.0) - 0.5))) * 0.25);
    } else if (uStyle < 4.5) {
      // Wave lattice interference.
      float w1 = sin(cell.x * 14.0 + sin(cell.y * 9.0 + t1));
      float w2 = sin(cell.y * 14.0 + sin(cell.x * 9.0 - t1));
      float v = w1 * w2;
      col = mix(uBg, uLink, smoothstep(-0.6, 0.2, v) * 0.55);
      col = mix(col, uAccent, smoothstep(0.1, 0.75, v));
      col = mix(col, uText, smoothstep(0.8, 0.98, v) * 0.7);
    } else {
      // Starburst rays with travelling ripple.
      float rays = sin(a * 24.0 + sin(r * 8.0 - t1) * 0.5);
      float ripple = sin(r * 26.0 - t1 * 2.0) * 0.5 + 0.5;
      col = mix(uBg, uAccent, smoothstep(-0.1, 0.6, rays));
      col = mix(col, uText, smoothstep(0.65, 0.98, rays) * (0.35 + 0.65 * ripple));
      col = mix(col, uLink, (1.0 - smoothstep(0.12, 0.5, r)) * 0.45);
    }
    o = vec4(col, 1.0);
  }`;

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function rgb(str, fb) {
    var s = String(str || '').trim();
    if (s.charAt(0) === '#') {
      var n = parseInt(s.slice(1, 7), 16);
      if (!isNaN(n)) return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
    var m = s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    if (m) return [+m[1] / 255, +m[2] / 255, +m[3] / 255];
    return fb;
  }

  function create(host, options) {
    var opts = Object.assign({ style: 'lotus', tiles: 1.2, speed: 1, onStatus: null }, options || {});
    host.innerHTML =
      '<div class="v6-hp">' +
        '<canvas class="v6-hp-canvas" aria-label="Hypnotic op-art tile pattern"></canvas>' +
        '<div class="v6-hp-ui">' +
          '<span class="v6-hp-k">HYPNOTIC · 60 FPS SEAMLESS LOOP</span>' +
          '<div class="v6-hp-pills">' + STYLES.map(function (s) {
            return '<button type="button" class="v6-hp-pill' + (s === opts.style ? ' on' : '') + '" data-style="' + s + '">' + s.toUpperCase() + '</button>';
          }).join('') + '</div>' +
          '<span class="v6-hp-hint">PRESS SPACE TO SHUFFLE</span>' +
        '</div>' +
      '</div>';

    var root = host.querySelector('.v6-hp');
    var canvas = host.querySelector('.v6-hp-canvas');
    var pills = Array.prototype.slice.call(root.querySelectorAll('.v6-hp-pill'));
    var gl = canvas.getContext('webgl2', { alpha: false, antialias: true, preserveDrawingBuffer: true });
    var style = STYLES.indexOf(opts.style) >= 0 ? STYLES.indexOf(opts.style) : 0;
    var tiles = opts.tiles, speed = opts.speed;
    var paused = false, disposed = false, raf = 0;
    var startMs = performance.now();
    var u = {}, prog = null, vao = null;

    function readTheme() {
      var cs = getComputedStyle(root);
      return {
        bg: rgb(cs.getPropertyValue('--bg'), [0.02, 0.02, 0.03]),
        accent: rgb(cs.getPropertyValue('--accent'), [0.88, 0.14, 0.14]),
        text: rgb(cs.getPropertyValue('--text'), [0.95, 0.95, 0.93]),
        link: rgb(cs.getPropertyValue('--link'), [0.58, 0.73, 0.93])
      };
    }
    function emit() { if (opts.onStatus) opts.onStatus(STYLES[style], tiles); }
    function syncUi() {
      pills.forEach(function (b) { b.classList.toggle('on', STYLES.indexOf(b.dataset.style) === style); });
      emit();
    }
    function syncSize() {
      var r = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.max(1, Math.floor(r.width * dpr));
      var h = Math.max(1, Math.floor(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (gl) gl.viewport(0, 0, w, h);
    }
    function initGl() {
      if (!gl) return false;
      try {
        prog = gl.createProgram();
        gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
        gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
        vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        var b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
        var loc = gl.getAttribLocation(prog, 'aPos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        ['uRes','uTime','uStyle','uTiles','uBg','uAccent','uText','uLink'].forEach(function (k) {
          u[k] = gl.getUniformLocation(prog, k);
        });
        return true;
      } catch (e) { console.warn('hypnotic GL unavailable:', e.message); prog = null; return false; }
    }
    function drawFallback(t) {
      var c = canvas.getContext('2d');
      if (!c) return;
      var W = canvas.width, H = canvas.height, th = readTheme();
      var hex = function (v) { return 'rgb(' + v.map(function (x) { return Math.round(x * 255); }).join(',') + ')'; };
      c.fillStyle = hex(th.bg); c.fillRect(0, 0, W, H);
      var cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.45;
      for (var k = 0; k < 8; k++) {
        c.save(); c.translate(cx, cy); c.rotate(k * Math.PI / 4 + t * 0.15);
        c.fillStyle = k % 2 ? hex(th.accent) : hex(th.link);
        c.beginPath(); c.ellipse(0, -R * 0.55, R * 0.24, R * 0.42, 0, 0, Math.PI * 2); c.fill();
        c.restore();
      }
    }
    function draw(now) {
      syncSize();
      var t = (now - startMs) * 0.001 * speed;
      if (!prog) { drawFallback(t); return; }
      var th = readTheme();
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uTime, t);
      gl.uniform1f(u.uStyle, style);
      gl.uniform1f(u.uTiles, tiles);
      gl.uniform3fv(u.uBg, th.bg);
      gl.uniform3fv(u.uAccent, th.accent);
      gl.uniform3fv(u.uText, th.text);
      gl.uniform3fv(u.uLink, th.link);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function frame(now) {
      if (disposed) return;
      if (!paused && !document.hidden) draw(now);
      raf = requestAnimationFrame(frame);
    }
    function onKey(e) {
      if (e.code === 'Space' && document.activeElement === document.body) {
        e.preventDefault();
        style = (style + 1) % STYLES.length; syncUi();
      }
    }
    pills.forEach(function (b) {
      b.addEventListener('click', function () { style = STYLES.indexOf(b.dataset.style); syncUi(); });
    });
    window.addEventListener('keydown', onKey);
    initGl();
    syncUi();
    raf = requestAnimationFrame(frame);
    return {
      setStyle: function (s) { if (STYLES.indexOf(s) >= 0) { style = STYLES.indexOf(s); syncUi(); } },
      setPaused: function (v) { paused = !!v; },
      refreshTheme: function () { draw(performance.now()); },
      dispose: function () { disposed = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); }
    };
  }

  global.SerumHypnoticPattern = { create: create, STYLES: STYLES };
})(window);

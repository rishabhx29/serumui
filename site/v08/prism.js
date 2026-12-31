/* SerumUI — Round 08 WebGL2 demo: Prism
 * Adapted from React Bits (Prism) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var PALETTE_SIZE = 64;
  var HUE_W = [0.299, 0.587, 0.114, 0.299, 0.587, 0.114, 0.299, 0.587, 0.114];
  var HUE_U = [0.701, -0.587, -0.114, -0.299, 0.413, -0.114, -0.3, -0.588, 0.886];
  var HUE_V = [0.168, -0.331, 0.5, 0.328, 0.035, -0.5, -0.497, 0.296, 0.201];

  // Reference defaults (Prism.jsx) — animationType rotate, glow 1, height 3.5,
  // baseWidth 5.5, scale 3.6, saturation 1.5, timeScale 0.5, hoverStrength 2,
  // inertia 0.05, resolution 0.5, colorFrequency 1.
  var DEFAULTS = {
    height: 3.5,
    baseWidth: 5.5,
    glow: 1.0,
    scaleSetting: 3.6,
    saturation: 1.5,
    timeScale: 0.5,
    hoverStrength: 2.0,
    inertia: 0.05,
    resolution: 1,
    colorFrequency: 1.0,
    noise: 0.0
  };
  var MODES = ['rotate', 'rotate3d', 'hover'];
  var MODE_LABELS = { rotate: 'Rotate', rotate3d: '3D tumble', hover: 'Hover only' };

  var VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  var FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform mat3 uRay;
uniform float uGlow;
uniform vec2 uOffset;
uniform float uColorFreq;
uniform float uCenterShift;
uniform float uInvBaseHalf;
uniform float uInvHeight;
uniform float uMinAxis;
uniform float uPxScale;
uniform sampler2D uPalette;
uniform int uUsePalette;
uniform float uTime;
uniform float uNoise;
uniform float uSaturation;
uniform mat3 uHue;
uniform int uUseHue;
uniform float uLight;
uniform float uNeutral;
out vec4 outColor;

const vec4 PHASE_COS = vec4(1.0, 0.5403023058681398, -0.4161468365471424, -0.9899924966004454);
const vec4 PHASE_SIN = vec4(0.0, 0.8414709848078965, 0.9092974268256817, 0.1411200080598672);

float rand(vec2 co) {
  return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453123);
}

float pyramid(vec3 p) {
  vec3 q = vec3(abs(p.x) * uInvBaseHalf, abs(p.y) * uInvHeight, abs(p.z) * uInvBaseHalf);
  return max((q.x + q.y + q.z - 1.0) * uMinAxis * 0.5773502691896258, -p.y);
}

vec3 grade(vec3 col, vec2 seed) {
  col += (rand(seed) - 0.5) * uNoise;
  col = clamp(col, 0.0, 1.0);
  float L = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = clamp(mix(vec3(L), col, uSaturation), 0.0, 1.0);
  if (uUseHue == 1) col = clamp(uHue * col, 0.0, 1.0);
  return col;
}

void main() {
  vec2 f = (gl_FragCoord.xy - 0.5 * uResolution - uOffset) * uPxScale;
  vec3 origin = uRay * vec3(f, 0.0);
  vec3 axis = uRay[2];
  float z = 5.0;
  vec4 o = vec4(0.0);
  for (int i = 0; i < 100; i++) {
    vec3 p = origin + axis * z;
    float d = 0.1 + 0.2 * abs(pyramid(p + vec3(0.0, uCenterShift, 0.0)));
    z -= d;
    float phase = (p.y + z) * uColorFreq;
    vec4 band = sin(phase) * PHASE_COS + cos(phase) * PHASE_SIN + 1.0;
    if (uUsePalette == 1) band.rgb = texture(uPalette, vec2(phase * 0.15915494309189535, 0.5)).rgb * 2.0;
    o += band / d;
  }
  vec4 raw = o * o * uGlow / 1e5;
  vec4 e = exp(2.0 * raw);
  vec4 mapped = (e - 1.0) / (e + 1.0);
  vec2 seed = gl_FragCoord.xy + vec2(uTime);
  if (uLight > 0.5) {
    float peak = max(raw.r, max(raw.g, raw.b));
    vec3 hue = grade(raw.rgb / max(peak, 1e-6), seed);
    vec3 ink = pow(hue, vec3(1.5)) * mix(0.86, 0.32, uNeutral);
    float strength = max(mapped.r, max(mapped.g, mapped.b)) * mapped.a;
    float cover = clamp(strength * 0.95 + (rand(seed.yx) - 0.5) * uNoise * 0.5, 0.0, 1.0);
    outColor = vec4(ink * cover, cover);
  } else {
    outColor = vec4(grade(mapped.rgb, seed) * mapped.a, mapped.a);
  }
}`;

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function compile(gl, type, source) {
    var shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  }

  function link(gl) {
    var vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    var fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    var program = gl.createProgram();
    if (!vertex || !fragment || !program) {
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
      return null;
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    var uniforms = {};
    var count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < count; i++) {
      var info = gl.getActiveUniform(program, i);
      if (info) uniforms[info.name] = gl.getUniformLocation(program, info.name);
    }
    return { program: program, uniforms: uniforms };
  }

  function rotation(yaw, pitch, roll) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var cx = Math.cos(pitch), sx = Math.sin(pitch);
    var cz = Math.cos(roll), sz = Math.sin(roll);
    return [
      cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz,
      -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz,
      sy * cx, -sx, cy * cx
    ];
  }

  function multiply(a, b) {
    var out = new Array(9);
    for (var c = 0; c < 3; c++) {
      for (var r = 0; r < 3; r++) {
        out[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2];
      }
    }
    return out;
  }

  function makeProbe() {
    var c = document.createElement('canvas');
    c.width = 1; c.height = 1;
    var ctx = c.getContext('2d', { willReadFrequently: true });
    var cache = {};
    return function parseRGB(value, fallback) {
      var key = String(value || '').trim();
      if (!key) return fallback;
      if (cache[key]) return cache[key];
      if (!ctx) return fallback;
      try {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = '#000000';
        ctx.fillStyle = key;
        ctx.fillRect(0, 0, 1, 1);
        var d = ctx.getImageData(0, 0, 1, 1).data;
        cache[key] = [d[0], d[1], d[2]];
        return cache[key];
      } catch (e) { return fallback; }
    };
  }

  function mixRgb(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }

  function rgbCss(rgb) { return 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')'; }

  window.V04_DEMOS.prism = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:grab">' +
            '<canvas data-canvas aria-label="Prism WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Prism · Spectral Glass</span>' +
              '<span class="v7-chip" data-chip-state>Rotate · Serum tint</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">PRISM SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-mode>Mode: Rotate</button>' +
          '<button type="button" class="v7-btn" data-tint>Tint: Serum</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>move to tilt the prism · click to report tilt · adapts to active Serum pack</div>' +
      '</div>';
    },

    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var modeBtn = root.querySelector('[data-mode]');
      var tintBtn = root.querySelector('[data-tint]');
      var pauseBtn = root.querySelector('[data-pause]');
      var resetBtn = root.querySelector('[data-reset]');
      var chipState = root.querySelector('[data-chip-state]');
      var emit = typeof out === 'function' ? out : function () {};

      if (!box || !canvas) return function () {};

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
      } catch (e) { gl = null; }
      var shader = gl ? link(gl) : null;
      if (!gl || !shader) {
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Prism native Blood component remains available via <code>serumui.components.prism</code>.</div>';
        emit('prism · WebGL2 fallback active');
        return function () {};
      }
      var u = shader.uniforms;

      var vao = gl.createVertexArray();
      var paletteTexture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, paletteTexture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, PALETTE_SIZE, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

      var parseRGB = makeProbe();
      var paletteKey = '';
      var neutral = 0;

      function syncPalette(colorsList) {
        var key = colorsList.join(',');
        if (key === paletteKey) return;
        paletteKey = key;
        neutral = 0;
        if (!colorsList.length) return;
        var stops = colorsList.map(function (c) { return parseRGB(c, [255, 255, 255]); });
        neutral = 1 - stops.reduce(function (sum, rgb) {
          var top = Math.max(rgb[0], rgb[1], rgb[2]);
          return sum + (top > 0 ? (top - Math.min(rgb[0], rgb[1], rgb[2])) / top : 0);
        }, 0) / stops.length;
        var data = new Uint8Array(PALETTE_SIZE * 4);
        for (var i = 0; i < PALETTE_SIZE; i++) {
          var position = (i / PALETTE_SIZE) * stops.length;
          var index = Math.floor(position);
          var a = stops[index % stops.length];
          var b = stops[(index + 1) % stops.length];
          var t = position - index;
          var k = t * t * (3 - 2 * t);
          for (var c = 0; c < 3; c++) data[i * 4 + c] = Math.round(a[c] + (b[c] - a[c]) * k);
          data[i * 4 + 3] = 255;
        }
        gl.bindTexture(gl.TEXTURE_2D, paletteTexture);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, PALETTE_SIZE, 1, gl.RGBA, gl.UNSIGNED_BYTE, data);
      }

      var theme = { colors: [], light: 0, sig: '' };
      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var accentCss = cs.getPropertyValue('--accent').trim() || '#e02424';
        var linkCss = cs.getPropertyValue('--link').trim() || '#93baed';
        var warnCss = cs.getPropertyValue('--warn').trim() || '#e0ae57';
        var bgCss = cs.getPropertyValue('--bg').trim() || '#060607';
        var sig = accentCss + '|' + linkCss + '|' + warnCss + '|' + bgCss;
        if (sig === theme.sig) return;
        theme.sig = sig;
        var accent = parseRGB(accentCss, [224, 36, 36]);
        var link = parseRGB(linkCss, [147, 186, 237]);
        var warn = parseRGB(warnCss, [224, 174, 87]);
        var bg = parseRGB(bgCss, [6, 6, 7]);
        var luma = (0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2]) / 255;
        theme.light = luma > 0.55 ? 1 : 0;
        // Closed spectral loop (wraps back to accent) blended from theme tokens.
        theme.colors = [
          rgbCss(accent),
          rgbCss(mixRgb(accent, warn, 0.7)),
          rgbCss(warn),
          rgbCss(mixRgb(warn, link, 0.6)),
          rgbCss(link),
          rgbCss(mixRgb(link, accent, 0.55))
        ];
      }

      var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var state = {
        modeIdx: 0,
        tintSerum: true,
        paused: false,
        time: 0,
        clock: 0,
        visible: true,
        lost: false,
        width: 1,
        height: 1,
        scale: 1
      };
      var pose = { yaw: 0, pitch: 0, roll: 0 };
      var pointer = { x: 0, y: 0, inside: false };
      var raf = 0;
      var last = 0;
      var cleaned = false;
      var themeTimer = 0;
      var hueMatrix = new Float32Array(9);

      function mode() { return MODES[state.modeIdx]; }

      function updateChip() {
        var tint = state.tintSerum ? 'Serum tint' : 'Spectral';
        if (chipState) chipState.textContent = MODE_LABELS[mode()] + ' · ' + tint + (state.paused ? ' · paused' : '');
        if (modeBtn) modeBtn.textContent = 'Mode: ' + MODE_LABELS[mode()];
        if (tintBtn) {
          tintBtn.textContent = 'Tint: ' + (state.tintSerum ? 'Serum' : 'Spectral');
          tintBtn.classList.toggle('on', state.tintSerum);
        }
        if (pauseBtn) {
          pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', state.paused);
        }
      }

      function orientation() {
        var tilt = rotation(pose.yaw, pose.pitch, pose.roll);
        var t = state.time * DEFAULTS.timeScale;
        if (mode() === 'rotate') {
          var c0 = Math.cos(t);
          var c1 = Math.cos(t + 33);
          var c2 = Math.cos(t + 11);
          return multiply(tilt, [c0, 0, c2, 0, 1, 0, c1, 0, c0]);
        }
        if (mode() === 'rotate3d') {
          return multiply(tilt, rotation(t * 0.55, Math.sin(t * 0.6 + 0.6) * 0.6, Math.sin(t * 0.35 + 1.9) * 0.5));
        }
        return tilt;
      }

      function draw() {
        if (state.lost) return;
        readTheme();
        if (state.tintSerum) syncPalette(theme.colors);
        var half = DEFAULTS.baseWidth * 0.5;
        var c = Math.cos(0);
        var sn = Math.sin(0);
        gl.bindVertexArray(vao);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(shader.program);
        gl.uniform2f(u.uResolution, canvas.width, canvas.height);
        gl.uniformMatrix3fv(u.uRay, false, orientation());
        gl.uniform1f(u.uGlow, DEFAULTS.glow);
        gl.uniform2f(u.uOffset, 0, 0);
        gl.uniform1f(u.uColorFreq, DEFAULTS.colorFrequency);
        gl.uniform1f(u.uCenterShift, DEFAULTS.height * 0.25);
        gl.uniform1f(u.uInvBaseHalf, 1 / half);
        gl.uniform1f(u.uInvHeight, 1 / DEFAULTS.height);
        gl.uniform1f(u.uMinAxis, Math.min(half, DEFAULTS.height));
        gl.uniform1f(u.uPxScale, 1 / (canvas.height * 0.1 * DEFAULTS.scaleSetting));
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, paletteTexture);
        gl.uniform1i(u.uPalette, 0);
        gl.uniform1i(u.uUsePalette, state.tintSerum ? 1 : 0);
        gl.uniform1f(u.uTime, state.time);
        gl.uniform1f(u.uNoise, DEFAULTS.noise);
        gl.uniform1f(u.uSaturation, DEFAULTS.saturation);
        for (var i = 0; i < 9; i++) hueMatrix[i] = HUE_W[i] + HUE_U[i] * c + HUE_V[i] * sn;
        gl.uniformMatrix3fv(u.uHue, false, hueMatrix);
        gl.uniform1i(u.uUseHue, 0);
        gl.uniform1f(u.uLight, theme.light);
        gl.uniform1f(u.uNeutral, state.tintSerum ? neutral : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function frame(now) {
        raf = 0;
        if (state.lost || !state.visible || document.hidden) return;
        var dt = last ? clamp((now - last) / 1000, 0.001, 0.05) : 1 / 60;
        last = now;
        state.clock += dt;
        if (!state.paused && !reduced) state.time += dt;
        var hover = mode() === 'hover';
        var aim = pointer.inside && !reduced && (hover || true);
        var reach = (hover ? 0.6 : 0.09) * DEFAULTS.hoverStrength;
        var yaw = aim ? -pointer.x * reach : 0;
        var pitch = aim ? pointer.y * reach : 0;
        var follow = 1 - Math.pow(1 - DEFAULTS.inertia, dt * 60);
        pose.yaw += (yaw - pose.yaw) * follow;
        pose.pitch += (pitch - pose.pitch) * follow;
        pose.roll += (0 - pose.roll) * (1 - Math.pow(0.9, dt * 60));
        draw();
        var settling = Math.abs(yaw - pose.yaw) + Math.abs(pitch - pose.pitch) + Math.abs(pose.roll) > 1e-4;
        var spinning = !state.paused && !reduced && mode() !== 'hover';
        if (spinning || settling) raf = requestAnimationFrame(frame);
        else last = 0;
      }

      function wake() {
        if (raf || state.lost || !state.visible || document.hidden) return;
        if (!last) last = 0;
        raf = requestAnimationFrame(frame);
      }

      function resize() {
        var w = Math.max(1, box.clientWidth);
        var h = Math.max(1, box.clientHeight);
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        state.width = w;
        state.height = h;
        state.scale = dpr * DEFAULTS.resolution;
        canvas.width = Math.max(1, Math.round(w * state.scale));
        canvas.height = Math.max(1, Math.round(h * state.scale));
        draw();
        wake();
      }

      function locate(e) {
        var rect = box.getBoundingClientRect();
        return {
          x: clamp(((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -1, 1),
          y: clamp(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1, -1, 1),
          inside: e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom
        };
      }
      function onMove(e) {
        var p = locate(e);
        pointer.inside = p.inside;
        if (!p.inside) { pointer.inside = false; return; }
        pointer.x = p.x;
        pointer.y = p.y;
        if (state.paused || mode() === 'hover') wake();
      }
      function onDown(e) {
        var p = locate(e);
        if (!p.inside) return;
        pointer.x = p.x; pointer.y = p.y; pointer.inside = true;
        emit('prism · tilt ' + p.x.toFixed(2) + ', ' + p.y.toFixed(2) + ' · dispersing');
        wake();
      }
      function onLeave() { pointer.inside = false; if (!reduced && mode() === 'hover') wake(); }
      function onMode() {
        state.modeIdx = (state.modeIdx + 1) % MODES.length;
        updateChip();
        emit('prism · ' + MODE_LABELS[mode()].toLowerCase() + ' mode');
        draw();
        if (!reduced) wake();
      }
      function onTint() {
        state.tintSerum = !state.tintSerum;
        updateChip();
        emit('prism · ' + (state.tintSerum ? 'serum palette tint' : 'full spectral dispersion'));
        draw();
      }
      function onPause() {
        state.paused = !state.paused;
        updateChip();
        emit('prism · ' + (state.paused ? 'paused' : 'running'));
        if (!state.paused) wake();
        else draw();
      }
      function onReset() {
        state.modeIdx = 0;
        state.tintSerum = true;
        state.paused = false;
        state.time = 0;
        state.clock = 0;
        pose.yaw = 0; pose.pitch = 0; pose.roll = 0;
        pointer.x = 0; pointer.y = 0; pointer.inside = false;
        last = 0;
        updateChip();
        draw();
        if (!reduced) wake();
        emit('prism · reset to defaults');
      }
      function onVisibility() { last = 0; if (!state.paused && !reduced) wake(); }
      function onLost(e) {
        e.preventDefault();
        state.lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
        emit('prism · WebGL context lost');
      }

      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
      if (ro) ro.observe(box);
      else window.addEventListener('resize', resize);

      var io = typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(function (entries) {
            state.visible = entries.some(function (en) { return en.isIntersecting; });
            if (state.visible) { last = 0; if (!state.paused && !reduced) wake(); }
          })
        : null;
      if (io) io.observe(box);

      var mo = typeof MutationObserver === 'function'
        ? new MutationObserver(function () { draw(); })
        : null;
      if (mo) {
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'class', 'style'] });
        if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'class', 'style'] });
      }
      themeTimer = setInterval(function () {
        var prev = theme.sig;
        readTheme();
        if (theme.sig !== prev) draw();
      }, 600);

      box.addEventListener('pointermove', onMove, { passive: true });
      box.addEventListener('pointerdown', onDown, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);
      document.addEventListener('visibilitychange', onVisibility);
      if (modeBtn) modeBtn.addEventListener('click', onMode);
      if (tintBtn) tintBtn.addEventListener('click', onTint);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      updateChip();
      readTheme();
      resize();
      if (!reduced && !state.paused) wake();
      emit('prism · ready · move to tilt, click to disperse');

      return function cleanup() {
        if (cleaned) return;
        cleaned = true;
        cancelAnimationFrame(raf);
        raf = 0;
        clearInterval(themeTimer);
        if (ro) ro.disconnect();
        else window.removeEventListener('resize', resize);
        if (io) io.disconnect();
        if (mo) mo.disconnect();
        box.removeEventListener('pointermove', onMove);
        box.removeEventListener('pointerdown', onDown);
        box.removeEventListener('pointerleave', onLeave);
        canvas.removeEventListener('webglcontextlost', onLost);
        document.removeEventListener('visibilitychange', onVisibility);
        if (modeBtn) modeBtn.removeEventListener('click', onMode);
        if (tintBtn) tintBtn.removeEventListener('click', onTint);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          gl.deleteTexture(paletteTexture);
          gl.deleteVertexArray(vao);
          gl.deleteProgram(shader.program);
        }
      };
    }
  };
})();

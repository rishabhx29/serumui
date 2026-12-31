/* SerumUI — Round 08 WebGL2 demo: Iridescence
 * Adapted from React Bits (Iridescence) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var FIELD_COLUMNS = 48;
  var MAX_SWIRLS = 6;
  var SWIRL_LIFE = 3.2;

  // Reference defaults (Iridescence.jsx): speed 1, amplitude 0.1, scale 1,
  // detail 8, rotation 0, warp 1, hueShift 0, saturation 1, brightness 1.5,
  // contrast 1, stir 0.5, sheen 0.3, grain 0, fade 0, opacity 1, resolution 1.
  var DEFAULTS = {
    amplitude: 0.1,
    scale: 1,
    detail: 8,
    rotation: 0,
    warp: 1,
    hueShift: 0,
    saturation: 1,
    brightness: 1.5,
    contrast: 1,
    stir: 0.5,
    sheen: 0.3,
    grain: 0,
    fade: 0,
    opacity: 1,
    resolution: 1
  };
  var DETAIL_STEPS = [4, 8, 16];
  var SPEED_STEPS = [0.5, 1, 2];

  var VERTEX = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

  var FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uTime;
uniform vec3 uColor;
uniform vec2 uMouse;
uniform float uAmplitude;
uniform float uScale;
uniform float uRotation;
uniform int uDetail;
uniform float uWarp;
uniform float uHue;
uniform float uSaturation;
uniform float uBrightness;
uniform float uContrast;
uniform float uGrain;
uniform float uSeed;
uniform float uFade;
uniform float uOpacity;
uniform sampler2D uField;
uniform float uStir;
uniform vec3 uPointer;
uniform float uSheen;
uniform vec4 uSwirls[6];
in vec2 vUv;
out vec4 outColor;

vec3 hueRotate(vec3 c, float angle) {
  const vec3 k = vec3(0.57735027);
  float ca = cos(angle);
  return c * ca + cross(k, c) * sin(angle) + k * dot(k, c) * (1.0 - ca);
}

float smootherstep(float edge, float x) {
  float t = clamp(x / edge, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

float hash(vec2 p) {
  p = fract(p * vec2(443.897, 441.423));
  p += dot(p, p.yx + 19.19);
  return fract((p.x + p.y) * p.x);
}

void main() {
  float mr = min(uResolution.x, uResolution.y);
  vec2 aspect = uResolution / mr;
  vec2 st = vUv - texture(uField, vUv).rg * uStir;

  for (int k = 0; k < 6; k++) {
    vec4 swirl = uSwirls[k];
    if (swirl.w == 0.0) continue;
    vec2 delta = (st - swirl.xy) * aspect;
    float angle = swirl.w * exp(-dot(delta, delta) / (swirl.z * swirl.z));
    float ca = cos(angle);
    float sa = sin(angle);
    st = swirl.xy + vec2(ca * delta.x - sa * delta.y, sa * delta.x + ca * delta.y) / aspect;
  }

  vec2 uv = (st * 2.0 - 1.0) * aspect;
  float c = cos(uRotation);
  float s = sin(uRotation);
  uv = mat2(c, -s, s, c) * uv / uScale;
  uv += (uMouse - vec2(0.5)) * uAmplitude;

  float d = -uTime * 0.5;
  float a = 0.0;
  for (int i = 0; i < 24; i++) {
    if (i >= uDetail) break;
    float fi = float(i);
    a += cos(fi - d - a * uv.x * uWarp);
    d += sin(uv.y * fi + a);
  }
  d += uTime * 0.5;
  vec3 col = vec3(cos(uv * vec2(d, a)) * 0.6 + 0.4, cos(a + d) * 0.5 + 0.5);
  col = cos(col * cos(vec3(d, a, 2.5)) * 0.5 + 0.5) * uColor;

  vec2 toPointer = (vUv - uPointer.xy) * aspect;
  col += col * uPointer.z * uSheen * 0.8 * exp(-dot(toPointer, toPointer) / 0.09);

  col = hueRotate(col, uHue);
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(luma), col, uSaturation);
  col = (col - 0.5) * uContrast + 0.5;
  col *= uBrightness;
  col += (hash(gl_FragCoord.xy + uSeed) - 0.5) * uGrain * 0.12;
  col = clamp(col, 0.0, 1.0);

  float alpha = uOpacity;
  if (uFade > 0.0) {
    vec2 px = vUv * uResolution;
    float edge = uFade * mr * 0.5;
    alpha *= smootherstep(edge, px.x) * smootherstep(edge, uResolution.x - px.x);
    alpha *= smootherstep(edge, px.y) * smootherstep(edge, uResolution.y - px.y);
  }
  outColor = vec4(col * alpha, alpha);
}`;

  var UNIFORM_NAMES = [
    'uResolution', 'uTime', 'uColor', 'uMouse', 'uAmplitude', 'uScale', 'uRotation',
    'uDetail', 'uWarp', 'uHue', 'uSaturation', 'uBrightness', 'uContrast', 'uGrain',
    'uSeed', 'uFade', 'uOpacity', 'uField', 'uStir', 'uPointer', 'uSheen', 'uSwirls'
  ];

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

  function makeProbe() {
    var c = document.createElement('canvas');
    c.width = 1; c.height = 1;
    var ctx = c.getContext('2d', { willReadFrequently: true });
    var cache = {};
    return function parse(val, fallback) {
      var key = String(val || '').trim();
      if (!key) return fallback;
      if (cache[key]) return cache[key];
      if (!ctx) return fallback;
      try {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = '#000000';
        ctx.fillStyle = key;
        ctx.fillRect(0, 0, 1, 1);
        var d = ctx.getImageData(0, 0, 1, 1).data;
        cache[key] = [d[0] / 255, d[1] / 255, d[2] / 255];
        return cache[key];
      } catch (e) { return fallback; }
    };
  }

  function mixRgb(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  window.V04_DEMOS.iridescence = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Iridescence WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Iridescence · Pearlescent Folds</span>' +
              '<span class="v7-chip" data-chip-state>Detail 8 · 1.0×</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">IRIDESCENCE SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-detail>Detail: 8</button>' +
          '<button type="button" class="v7-btn" data-speed>Speed: 1×</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>drag across the surface to stir the iridescent field · click to twist a swirl · adapts to active Serum pack</div>' +
      '</div>';
    },

    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var detailBtn = root.querySelector('[data-detail]');
      var speedBtn = root.querySelector('[data-speed]');
      var pauseBtn = root.querySelector('[data-pause]');
      var resetBtn = root.querySelector('[data-reset]');
      var chipState = root.querySelector('[data-chip-state]');
      var emit = typeof out === 'function' ? out : function () {};

      if (!box || !canvas) return function () {};

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
      } catch (e) { gl = null; }
      var vertex = gl ? compile(gl, gl.VERTEX_SHADER, VERTEX) : null;
      var fragment = gl ? compile(gl, gl.FRAGMENT_SHADER, FRAGMENT) : null;
      var program = vertex && fragment ? gl.createProgram() : null;
      var linked = false;
      if (program) {
        gl.attachShader(program, vertex);
        gl.attachShader(program, fragment);
        gl.linkProgram(program);
        linked = !!gl.getProgramParameter(program, gl.LINK_STATUS);
      }
      if (!gl || !linked) {
        if (vertex) gl.deleteShader(vertex);
        if (fragment) gl.deleteShader(fragment);
        if (program) gl.deleteProgram(program);
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Iridescence native Blood component remains available via <code>serumui.components.iridescence</code>.</div>';
        emit('iridescence · WebGL2 fallback active');
        return function () {};
      }
      gl.useProgram(program);

      var buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var position = gl.getAttribLocation(program, 'aPosition');
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

      var uniforms = {};
      for (var ni = 0; ni < UNIFORM_NAMES.length; ni++) {
        uniforms[UNIFORM_NAMES[ni]] = gl.getUniformLocation(program, UNIFORM_NAMES[ni]);
      }

      var fieldTexture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fieldTexture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(uniforms.uField, 0);

      var parse = makeProbe();
      var theme = { sig: '', color: [0.85, 0.55, 0.65], light: 0, bg: [0.03, 0.04, 0.05] };
      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var accentCss = cs.getPropertyValue('--accent').trim() || '#e02424';
        var linkCss = cs.getPropertyValue('--link').trim() || '#93baed';
        var warnCss = cs.getPropertyValue('--warn').trim() || '#e0ae57';
        var textCss = cs.getPropertyValue('--text').trim() || '#dee2e7';
        var bgCss = cs.getPropertyValue('--bg').trim() || '#060607';
        var sig = accentCss + '|' + linkCss + '|' + warnCss + '|' + textCss + '|' + bgCss;
        if (sig === theme.sig) return;
        theme.sig = sig;
        var accent = parse(accentCss, [0.88, 0.24, 0.22]);
        var link = parse(linkCss, [0.58, 0.73, 0.93]);
        var warn = parse(warnCss, [0.88, 0.68, 0.34]);
        var text = parse(textCss, [0.87, 0.89, 0.91]);
        var bg = parse(bgCss, [0.06, 0.06, 0.08]);
        var luma = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2];
        theme.light = luma > 0.55 ? 1 : 0;
        theme.bg = bg;
        // Pearlescent tint: warmed accent drifting toward the pack link hue.
        var tint = mixRgb(mixRgb(accent, link, 0.42), warn, 0.12);
        theme.color = mixRgb(tint, text, 0.08);
      }

      var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var settings = {
        speed: 1,
        detailIdx: 1,
        paused: false
      };
      var speedIdx = 1;
      var pointer = { x: 0.5, y: 0.5, inside: false, tracked: false };
      var state = {
        width: 1, height: 1,
        phase: 0,
        mouse: [0.5, 0.5],
        presence: 0,
        cols: 0, rows: 0,
        field: new Float32Array(0),
        scratch: new Float32Array(0),
        fieldActive: false,
        swirls: [],
        seed: 0,
        visible: true,
        lost: false
      };
      var swirlData = new Float32Array(MAX_SWIRLS * 4);
      var raf = 0;
      var last = 0;
      var cleaned = false;
      var themeTimer = 0;

      function updateChip() {
        var detail = DETAIL_STEPS[settings.detailIdx];
        if (chipState) chipState.textContent = 'Detail ' + detail + ' · ' + settings.speed.toFixed(1).replace(/\.0$/, '') + '×' + (settings.paused ? ' · paused' : '');
        if (detailBtn) detailBtn.textContent = 'Detail: ' + detail;
        if (speedBtn) speedBtn.textContent = 'Speed: ' + settings.speed.toFixed(1).replace(/\.0$/, '') + '×';
        if (pauseBtn) {
          pauseBtn.textContent = settings.paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', settings.paused);
        }
      }

      function layoutField() {
        var cols = FIELD_COLUMNS;
        var rows = clamp(Math.round((cols * state.height) / state.width), 6, 96);
        if (cols === state.cols && rows === state.rows) return;
        state.cols = cols;
        state.rows = rows;
        state.field = new Float32Array(cols * rows * 2);
        state.scratch = new Float32Array(cols * rows * 2);
        state.fieldActive = false;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fieldTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, cols, rows, 0, gl.RG, gl.FLOAT, state.field);
      }

      function brush(x, y, dx, dy) {
        var cols = state.cols, rows = state.rows, field = state.field;
        var radius = 0.22;
        var aspect = state.width / state.height;
        var fromCol = Math.max(0, Math.floor((x - radius / aspect) * cols));
        var toCol = Math.min(cols - 1, Math.ceil((x + radius / aspect) * cols));
        var fromRow = Math.max(0, Math.floor((y - radius) * rows));
        var toRow = Math.min(rows - 1, Math.ceil((y + radius) * rows));
        for (var row = fromRow; row <= toRow; row++) {
          for (var col = fromCol; col <= toCol; col++) {
            var ox = ((col + 0.5) / cols - x) * aspect;
            var oy = (row + 0.5) / rows - y;
            var t = 1 - (ox * ox + oy * oy) / (radius * radius);
            if (t <= 0) continue;
            var i = (row * cols + col) * 2;
            var px = field[i] + dx * t * t * 3.2;
            var py = field[i + 1] + dy * t * t * 3.2;
            var length = Math.hypot(px, py);
            var limit = 0.4;
            var k = length > 0 ? (limit * Math.tanh(length / limit)) / length : 0;
            field[i] = px * k;
            field[i + 1] = py * k;
          }
        }
        state.fieldActive = true;
      }

      function relaxField(dt) {
        var cols = state.cols, rows = state.rows, field = state.field, scratch = state.scratch;
        var decay = Math.exp(-dt * 1.4);
        var peak = 0;
        for (var row = 0; row < rows; row++) {
          for (var col = 0; col < cols; col++) {
            var i = (row * cols + col) * 2;
            var l = (row * cols + Math.max(0, col - 1)) * 2;
            var r = (row * cols + Math.min(cols - 1, col + 1)) * 2;
            var u = (Math.max(0, row - 1) * cols + col) * 2;
            var b = (Math.min(rows - 1, row + 1) * cols + col) * 2;
            for (var c = 0; c < 2; c++) {
              var value = (field[i + c] * 12 + field[l + c] + field[r + c] + field[u + c] + field[b + c]) / 16;
              scratch[i + c] = value * decay;
              peak = Math.max(peak, Math.abs(scratch[i + c]));
            }
          }
        }
        field.set(scratch);
        if (peak < 0.0004) {
          field.fill(0);
          state.fieldActive = false;
        }
      }

      function render() {
        if (state.lost) return;
        readTheme();
        layoutField();
        var detail = DETAIL_STEPS[settings.detailIdx];
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fieldTexture);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, state.cols, state.rows, gl.RG, gl.FLOAT, state.field);
        swirlData.fill(0);
        state.swirls.forEach(function (swirl, k) {
          var radius = 0.21 * (1 + 0.4 * swirl.age);
          var ease = Math.exp(-swirl.age * 1.35) - Math.exp(-swirl.age * 10);
          var fade = Math.min(1, (SWIRL_LIFE - swirl.age) / 0.8);
          swirlData.set([swirl.x, swirl.y, radius, 3 * ease * fade * Math.pow(0.21 / radius, 2)], k * 4);
        });
        gl.uniform2f(uniforms.uResolution, state.width, state.height);
        gl.uniform1f(uniforms.uTime, state.phase);
        gl.uniform3f(uniforms.uColor, theme.color[0], theme.color[1], theme.color[2]);
        gl.uniform2f(uniforms.uMouse, state.mouse[0], state.mouse[1]);
        gl.uniform1f(uniforms.uAmplitude, DEFAULTS.amplitude);
        gl.uniform1f(uniforms.uScale, DEFAULTS.scale);
        gl.uniform1f(uniforms.uRotation, DEFAULTS.rotation);
        gl.uniform1i(uniforms.uDetail, detail);
        gl.uniform1f(uniforms.uWarp, DEFAULTS.warp);
        gl.uniform1f(uniforms.uHue, DEFAULTS.hueShift);
        gl.uniform1f(uniforms.uSaturation, DEFAULTS.saturation);
        gl.uniform1f(uniforms.uBrightness, DEFAULTS.brightness);
        gl.uniform1f(uniforms.uContrast, DEFAULTS.contrast);
        gl.uniform1f(uniforms.uGrain, DEFAULTS.grain);
        gl.uniform1f(uniforms.uSeed, state.seed);
        gl.uniform1f(uniforms.uFade, DEFAULTS.fade);
        gl.uniform1f(uniforms.uOpacity, DEFAULTS.opacity);
        gl.uniform1f(uniforms.uStir, DEFAULTS.stir);
        gl.uniform3f(uniforms.uPointer, pointer.x, pointer.y, state.presence);
        gl.uniform1f(uniforms.uSheen, DEFAULTS.sheen);
        gl.uniform4fv(uniforms.uSwirls, swirlData);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function frame(now) {
        raf = 0;
        if (state.lost || !state.visible || document.hidden) return;
        var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
        last = now;
        var moving = !settings.paused && !reduced;
        if (moving) state.phase += dt * settings.speed;
        var target = pointer.tracked ? [pointer.x, pointer.y] : [0.5, 0.5];
        var follow = 1 - Math.exp(-dt * 5);
        state.mouse[0] += (target[0] - state.mouse[0]) * follow;
        state.mouse[1] += (target[1] - state.mouse[1]) * follow;
        state.presence += ((pointer.inside ? 1 : 0) - state.presence) * (1 - Math.exp(-dt * 4));
        if (state.fieldActive) relaxField(dt);
        state.swirls = state.swirls.filter(function (swirl) { return (swirl.age += dt) < SWIRL_LIFE; });
        if (DEFAULTS.grain > 0 && moving) state.seed = Math.floor(now / 42) % 997;
        render();
        var settling =
          Math.abs(target[0] - state.mouse[0]) > 0.0005 ||
          Math.abs(target[1] - state.mouse[1]) > 0.0005 ||
          Math.abs((pointer.inside ? 1 : 0) - state.presence) > 0.002;
        if (moving || settling || state.fieldActive || state.swirls.length) raf = requestAnimationFrame(frame);
        else last = 0;
      }

      function wake() {
        if (raf || state.lost || !state.visible || document.hidden) return;
        if (!last) last = 0;
        raf = requestAnimationFrame(frame);
      }

      function locate(e) {
        var rect = box.getBoundingClientRect();
        return {
          x: (e.clientX - rect.left) / Math.max(1, rect.width),
          y: 1 - (e.clientY - rect.top) / Math.max(1, rect.height)
        };
      }
      function onMove(e) {
        var p = locate(e);
        var inside = p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;
        if (inside && !reduced && pointer.inside && DEFAULTS.stir > 0) {
          brush(p.x, p.y, p.x - pointer.x, p.y - pointer.y);
        }
        pointer.x = p.x;
        pointer.y = p.y;
        pointer.inside = inside;
        if (inside) pointer.tracked = true;
        wake();
      }
      function onDown(e) {
        var p = locate(e);
        if (p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) return;
        if (reduced) {
          emit('iridescence · swirl suppressed (reduced motion)');
          return;
        }
        if (state.swirls.length >= MAX_SWIRLS) {
          if (state.swirls[0].age < SWIRL_LIFE - 0.4) {
            emit('iridescence · swirl busy, try again');
            return;
          }
          state.swirls.shift();
        }
        state.swirls.push({ x: p.x, y: p.y, age: 0 });
        emit('iridescence · swirl at ' + p.x.toFixed(2) + ', ' + p.y.toFixed(2));
        wake();
      }
      function onLeave() {
        pointer.inside = false;
        wake();
      }
      function onDetail() {
        settings.detailIdx = (settings.detailIdx + 1) % DETAIL_STEPS.length;
        updateChip();
        emit('iridescence · detail ' + DETAIL_STEPS[settings.detailIdx] + ' folds');
        render();
        wake();
      }
      function onSpeed() {
        speedIdx = (speedIdx + 1) % SPEED_STEPS.length;
        settings.speed = SPEED_STEPS[speedIdx];
        updateChip();
        emit('iridescence · phase speed ' + settings.speed + '×');
        render();
        wake();
      }
      function onPause() {
        settings.paused = !settings.paused;
        updateChip();
        emit('iridescence · ' + (settings.paused ? 'paused' : 'running'));
        if (settings.paused) render();
        else { last = 0; wake(); }
      }
      function onReset() {
        settings.speed = 1;
        speedIdx = 1;
        settings.detailIdx = 1;
        settings.paused = false;
        state.phase = 0;
        state.mouse[0] = 0.5;
        state.mouse[1] = 0.5;
        state.presence = 0;
        state.swirls.length = 0;
        state.seed = 0;
        if (state.field) state.field.fill(0);
        if (state.scratch) state.scratch.fill(0);
        state.fieldActive = false;
        pointer.x = 0.5; pointer.y = 0.5; pointer.inside = false; pointer.tracked = false;
        last = 0;
        updateChip();
        render();
        wake();
        emit('iridescence · reset to defaults');
      }
      function onVisibility() { last = 0; wake(); }
      function onLost(e) {
        e.preventDefault();
        state.lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
        emit('iridescence · WebGL context lost');
      }

      function resize() {
        var dpr = Math.min(window.devicePixelRatio || 1, 2) * DEFAULTS.resolution;
        state.width = Math.max(1, box.clientWidth);
        state.height = Math.max(1, box.clientHeight);
        canvas.width = Math.max(1, Math.round(state.width * dpr));
        canvas.height = Math.max(1, Math.round(state.height * dpr));
        render();
        wake();
      }

      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
      if (ro) ro.observe(box);
      else window.addEventListener('resize', resize);

      var io = typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(function (entries) {
            state.visible = entries.some(function (en) { return en.isIntersecting; });
            if (state.visible) { last = 0; wake(); }
          })
        : null;
      if (io) io.observe(box);

      var mo = typeof MutationObserver === 'function'
        ? new MutationObserver(function () { render(); })
        : null;
      if (mo) {
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'class', 'style'] });
        if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'class', 'style'] });
      }
      themeTimer = setInterval(function () {
        var prev = theme.sig;
        readTheme();
        if (theme.sig !== prev) render();
      }, 600);

      box.addEventListener('pointermove', onMove, { passive: true });
      box.addEventListener('pointerdown', onDown, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);
      document.addEventListener('visibilitychange', onVisibility);
      if (detailBtn) detailBtn.addEventListener('click', onDetail);
      if (speedBtn) speedBtn.addEventListener('click', onSpeed);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      updateChip();
      readTheme();
      resize();
      emit('iridescence · ready · drag to stir, click to swirl');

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
        if (detailBtn) detailBtn.removeEventListener('click', onDetail);
        if (speedBtn) speedBtn.removeEventListener('click', onSpeed);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          gl.deleteTexture(fieldTexture);
          gl.deleteBuffer(buffer);
          gl.deleteProgram(program);
          gl.deleteShader(vertex);
          gl.deleteShader(fragment);
        }
      };
    }
  };
})();

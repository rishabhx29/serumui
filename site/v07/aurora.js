/* SerumUI — Round 07 WebGL2 demo: Aurora
 * Adapted from React Bits (Aurora) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var MAX_STOPS = 5;
  var MAX_LAYERS = 3;
  var INTRO_SECONDS = 1.6;

  var VERTEX = '#version 300 es\n' +
    'in vec2 aPosition;\n' +
    'void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }';

  var FRAGMENT = '#version 300 es\n' +
    'precision highp float;\n' +
    'precision highp int;\n' +
    'uniform vec2 uResolution;\n' +
    'uniform float uTime;\n' +
    'uniform vec3 uStops[' + MAX_STOPS + '];\n' +
    'uniform int uStopCount;\n' +
    'uniform float uAmplitude;\n' +
    'uniform float uBlend;\n' +
    'uniform float uHeight;\n' +
    'uniform float uScale;\n' +
    'uniform float uGlow;\n' +
    'uniform float uBrightness;\n' +
    'uniform int uLayers;\n' +
    'uniform float uFlip;\n' +
    'uniform vec3 uPointer;\n' +
    'uniform float uReveal;\n' +
    'uniform float uOpacity;\n' +
    'uniform float uLightMode;\n' +
    'uniform vec3 uBg;\n' +
    'out vec4 outColor;\n' +
    'vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }\n' +
    'float snoise(vec2 v) {\n' +
    '  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);\n' +
    '  vec2 i = floor(v + dot(v, C.yy));\n' +
    '  vec2 x0 = v - i + dot(i, C.xx);\n' +
    '  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);\n' +
    '  vec4 x12 = x0.xyxy + C.xxzz;\n' +
    '  x12.xy -= i1;\n' +
    '  i = mod(i, 289.0);\n' +
    '  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));\n' +
    '  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);\n' +
    '  m = m * m; m = m * m;\n' +
    '  vec3 x = 2.0 * fract(p * C.www) - 1.0;\n' +
    '  vec3 h = abs(x) - 0.5;\n' +
    '  vec3 ox = floor(x + 0.5);\n' +
    '  vec3 a0 = x - ox;\n' +
    '  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);\n' +
    '  vec3 g;\n' +
    '  g.x = a0.x * x0.x + h.x * x0.y;\n' +
    '  g.yz = a0.yz * x12.xz + h.yz * x12.yw;\n' +
    '  return 130.0 * dot(m, g);\n' +
    '}\n' +
    'float smootherstep(float edge0, float edge1, float x) {\n' +
    '  float t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);\n' +
    '  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);\n' +
    '}\n' +
    'vec3 oklabToLinear(vec3 c) {\n' +
    '  float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;\n' +
    '  float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;\n' +
    '  float s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;\n' +
    '  l = l * l * l; m = m * m * m; s = s * s * s;\n' +
    '  return vec3(\n' +
    '    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,\n' +
    '    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,\n' +
    '    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s\n' +
    '  );\n' +
    '}\n' +
    'vec3 toSrgb(vec3 c) {\n' +
    '  c = clamp(c, 0.0, 1.0);\n' +
    '  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));\n' +
    '}\n' +
    'vec3 ramp(float t) {\n' +
    '  float x = clamp(t, 0.0, 1.0) * float(uStopCount - 1);\n' +
    '  int i = int(min(floor(x), float(uStopCount - 2)));\n' +
    '  float f = x - float(i);\n' +
    '  f = f * f * (3.0 - 2.0 * f);\n' +
    '  vec3 lch = mix(uStops[i], uStops[i + 1], f);\n' +
    '  lch.x = mix(lch.x, min(lch.x, 0.72), uLightMode);\n' +
    '  return toSrgb(oklabToLinear(vec3(lch.x, lch.y * cos(lch.z), lch.y * sin(lch.z))));\n' +
    '}\n' +
    'float hash(vec2 p) {\n' +
    '  p = fract(p * vec2(123.34, 456.21));\n' +
    '  p += dot(p, p + 45.32);\n' +
    '  return fract(p.x * p.y);\n' +
    '}\n' +
    'void main() {\n' +
    '  vec2 frag = gl_FragCoord.xy;\n' +
    '  float y = 1.0 - frag.y / uResolution.y;\n' +
    '  y = mix(y, 1.0 - y, uFlip);\n' +
    '  float u = frag.x / uResolution.x;\n' +
    '  float X = (frag.x - uResolution.x * 0.5) / uResolution.y;\n' +
    '  float t = uTime;\n' +
    '  float reach = uPointer.z * exp(-pow((X - uPointer.x) / 0.38, 2.0));\n' +
    '  vec3 glow = vec3(0.0);\n' +
    '  float cover = 0.0;\n' +
    '  for (int k = 0; k < ' + MAX_LAYERS + '; k++) {\n' +
    '    if (k >= uLayers) break;\n' +
    '    float layer = float(k);\n' +
    '    float seed = layer * 13.7;\n' +
    '    float pace = t * (1.0 - layer * 0.18);\n' +
    '    float warp = snoise(vec2(X * 0.45 * uScale + pace * 0.02 + seed, pace * 0.05 + seed));\n' +
    '    float wave = snoise(vec2(X * 0.75 * uScale + warp * 0.35 - pace * 0.03 + seed, pace * 0.07 - seed)) * 0.72\n' +
    '      + snoise(vec2(X * 1.6 * uScale + warp * 0.5 + pace * 0.04 - seed, pace * 0.1 + seed * 0.5)) * 0.28;\n' +
    '    float hem = uHeight + layer * 0.09 + wave * 0.16 * uAmplitude;\n' +
    '    hem += reach * 0.11 * (layer < 0.5 ? 1.0 : 0.45);\n' +
    '    hem = mix(-0.25, hem, uReveal);\n' +
    '    float soft = (0.04 + uBlend * 0.16) * (1.0 + layer * 0.9);\n' +
    '    float rise = hem - y;\n' +
    '    float low = -soft - uGlow * 0.14;\n' +
    '    float high = 0.28 + soft * 0.6;\n' +
    '    float body = pow(smootherstep(low, high, rise), 1.45 + uGlow * 0.55);\n' +
    '    float lobes = 0.86 + 0.14 * snoise(vec2(X * 0.9 * uScale - pace * 0.025 + seed, y * 0.3 + pace * 0.04));\n' +
    '    float alpha = body * lobes * (layer < 0.5 ? 1.0 : 0.36 / layer);\n' +
    '    alpha = clamp(alpha * (1.0 + reach * 0.28 * smootherstep(0.9, 0.0, abs(y - hem))), 0.0, 1.0);\n' +
    '    vec3 tint = ramp(u + 0.06 * sin(pace * 0.08 + layer * 2.3) + layer * 0.1 + max(rise, 0.0) * 0.05);\n' +
    '    glow = 1.0 - (1.0 - glow) * (1.0 - tint * alpha);\n' +
    '    cover = 1.0 - (1.0 - cover) * (1.0 - alpha);\n' +
    '  }\n' +
    '  float fade = smootherstep(0.0, 0.7, uReveal) * uOpacity;\n' +
    '  float strength = clamp(uBrightness, 0.0, 2.0);\n' +
    '  glow *= fade * min(strength, 1.0);\n' +
    '  cover *= fade * min(strength, 1.0);\n' +
    '  glow = 1.0 - pow(1.0 - glow, vec3(max(strength, 1.0)));\n' +
    '  float dither = (hash(frag) - 0.5) / 255.0;\n' +
    '  vec3 col = uLightMode > 0.5\n' +
    '    ? mix(uBg, cover > 0.0001 ? glow / cover : uBg, cover * 0.72 * smootherstep(0.0, 0.25, cover))\n' +
    '    : uBg + glow * (1.0 - uBg * 0.35);\n' +
    '  outColor = vec4(clamp(col + dither, 0.0, 1.0), 1.0);\n' +
    '}';

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function makeColorProbe() {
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
      } catch (e) {
        return fallback;
      }
    };
  }

  function toOklch(rgb) {
    var lin = rgb.map(function (c) {
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    var r = lin[0], g = lin[1], b = lin[2];
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    var L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    var A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    var B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return [L, Math.hypot(A, B), Math.atan2(B, A)];
  }

  function unwrapHues(stops) {
    var known = -1;
    for (var i = 0; i < stops.length; i++) {
      if (stops[i][1] > 0.02) { known = i; break; }
    }
    var prev = known === -1 ? 0 : stops[known][2];
    return stops.map(function (st) {
      var hue = st[1] > 0.02 ? st[2] : prev;
      while (hue - prev > Math.PI) hue -= Math.PI * 2;
      while (hue - prev < -Math.PI) hue += Math.PI * 2;
      prev = hue;
      return [st[0], st[1], hue];
    });
  }

  function compile(gl, type, src) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return sh;
    gl.deleteShader(sh);
    return null;
  }

  function link(gl) {
    var vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    var fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    var prog = gl.createProgram();
    if (!vs || !fs || !prog) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, 'aPosition');
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    var uniforms = {};
    var count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < count; i++) {
      var info = gl.getActiveUniform(prog, i);
      if (info) uniforms[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(prog, info.name);
    }
    return { program: prog, uniforms: uniforms };
  }

  window.V04_DEMOS.aurora = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Aurora WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Aurora · OKLCH Simplex</span>' +
              '<span class="v7-chip" data-chip-state>2 layers</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">AURORA SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-layers>Layers: 2</button>' +
          '<button type="button" class="v7-btn" data-flip>Flip: Top</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>hover to lift curtain · click to pulse · adapts to active Serum pack</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var layersBtn = root.querySelector('[data-layers]');
      var flipBtn = root.querySelector('[data-flip]');
      var pauseBtn = root.querySelector('[data-pause]');
      var resetBtn = root.querySelector('[data-reset]');
      var chipState = root.querySelector('[data-chip-state]');
      var emit = typeof out === 'function' ? out : function () {};

      if (!box || !canvas) return function () {};

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false });
      } catch (e) { gl = null; }
      var linked = gl ? link(gl) : null;
      if (!gl || !linked) {
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Aurora native Blood component remains available via <code>serumui.components.aurora</code>.</div>';
        emit('aurora · WebGL2 fallback active');
        return function () {};
      }

      var u = linked.uniforms;
      var buffer = gl.createBuffer();
      var vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      var parse = makeColorProbe();
      var palette = new Float32Array(MAX_STOPS * 3);
      var theme = { bg: [0.06, 0.06, 0.08], light: 0, stopCount: 3, sig: '' };

      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var accent = cs.getPropertyValue('--accent').trim() || '#5227ff';
        var linkC = cs.getPropertyValue('--link').trim() || '#7cff67';
        var warn = cs.getPropertyValue('--warn').trim() || '#ff9f43';
        var bg = cs.getPropertyValue('--bg').trim() || '#0b0c10';
        var sig = accent + '|' + linkC + '|' + warn + '|' + bg;
        if (sig === theme.sig) return;
        theme.sig = sig;
        var bgRgb = parse(bg, [0.06, 0.06, 0.08]);
        var accRgb = parse(accent, [0.32, 0.15, 1]);
        var lnkRgb = parse(linkC, [0.48, 1, 0.4]);
        var wrnRgb = parse(warn, [1, 0.62, 0.26]);
        var luma = 0.2126 * bgRgb[0] + 0.7152 * bgRgb[1] + 0.0722 * bgRgb[2];
        theme.bg = bgRgb;
        theme.light = luma > 0.55 ? 1 : 0;
        var raw = [accRgb, lnkRgb, wrnRgb, accRgb];
        var stops = unwrapHues(raw.map(toOklch));
        theme.stopCount = stops.length;
        palette.fill(0);
        for (var i = 0; i < stops.length; i++) {
          palette[i * 3] = stops[i][0];
          palette[i * 3 + 1] = stops[i][1];
          palette[i * 3 + 2] = stops[i][2];
        }
      }

      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var state = {
        clock: 0,
        layers: 2,
        flip: 0,
        paused: false,
        amplitude: 1.05,
        pulse: 0,
        blend: 0.5,
        reveal: reduced ? 1 : 0,
        px: 0,
        py: 0.5,
        reach: 0,
        inside: false,
        lost: false,
        visible: true,
        width: 1,
        height: 1
      };
      var raf = 0;
      var last = 0;
      var themeTimer = 0;

      function updateChip() {
        if (chipState) chipState.textContent = state.layers + ' layer' + (state.layers > 1 ? 's' : '') + (state.flip ? ' · inverted' : '');
        if (layersBtn) layersBtn.textContent = 'Layers: ' + state.layers;
        if (flipBtn) flipBtn.textContent = 'Flip: ' + (state.flip ? 'Bottom' : 'Top');
        if (pauseBtn) {
          pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', state.paused);
        }
      }

      function render() {
        if (state.lost) return;
        readTheme();
        var rev = 1 - Math.pow(1 - state.reveal, 3);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(linked.program);
        gl.bindVertexArray(vao);
        gl.uniform2f(u.uResolution, canvas.width, canvas.height);
        gl.uniform1f(u.uTime, state.clock);
        gl.uniform3fv(u.uStops, palette);
        gl.uniform1i(u.uStopCount, theme.stopCount);
        gl.uniform1f(u.uAmplitude, state.amplitude + state.pulse * 0.7);
        gl.uniform1f(u.uBlend, state.blend);
        gl.uniform1f(u.uHeight, 0.52);
        gl.uniform1f(u.uScale, 1.05);
        gl.uniform1f(u.uGlow, 0.65 + state.pulse * 0.55);
        gl.uniform1f(u.uBrightness, 1.15 + state.pulse * 0.35);
        gl.uniform1i(u.uLayers, state.layers);
        gl.uniform1f(u.uFlip, state.flip);
        gl.uniform3f(u.uPointer, state.px, state.py, state.reach);
        gl.uniform1f(u.uReveal, rev);
        gl.uniform1f(u.uOpacity, 1.0);
        gl.uniform1f(u.uLightMode, theme.light);
        gl.uniform3f(u.uBg, theme.bg[0], theme.bg[1], theme.bg[2]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function frame(now) {
        raf = 0;
        if (state.lost || !state.visible || document.hidden) return;
        var dt = last ? clamp((now - last) / 1000, 0.0005, 0.05) : 1 / 60;
        last = now;
        if (!state.paused && !reduced) state.clock += dt;
        if (state.reveal < 1) state.reveal = Math.min(1, state.reveal + dt / INTRO_SECONDS);
        state.pulse *= Math.exp(-dt / 0.55);
        var engaged = state.inside && !reduced;
        state.reach += ((engaged ? 1 : 0) - state.reach) * (1 - Math.exp(-dt / (engaged ? 0.45 : 0.9)));
        render();
        raf = requestAnimationFrame(frame);
      }

      function wake() {
        if (!raf && !state.lost && state.visible && !document.hidden) raf = requestAnimationFrame(frame);
      }

      function resize() {
        var w = Math.max(1, box.clientWidth);
        var h = Math.max(1, box.clientHeight);
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        state.width = w;
        state.height = h;
        canvas.width = Math.max(1, Math.round(w * dpr));
        canvas.height = Math.max(1, Math.round(h * dpr));
        render();
        wake();
      }

      function onMove(e) {
        var r = box.getBoundingClientRect();
        var x = e.clientX - r.left;
        var y = e.clientY - r.top;
        state.inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height;
        if (state.inside) {
          state.px = (x - r.width * 0.5) / Math.max(1, r.height);
          state.py = state.flip ? 1 - y / Math.max(1, r.height) : y / Math.max(1, r.height);
          if (state.paused) render();
          else wake();
        }
      }
      function onDown(e) {
        onMove(e);
        if (!state.inside) return;
        state.pulse = 1.0;
        emit('aurora · ripple burst at x=' + state.px.toFixed(2));
        wake();
      }
      function onLeave() { state.inside = false; }
      function onVisibility() { last = 0; wake(); }
      function onLost(e) {
        e.preventDefault();
        state.lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
        emit('aurora · WebGL context lost');
      }
      function onLayers() {
        state.layers = (state.layers % MAX_LAYERS) + 1;
        updateChip();
        render();
        emit('aurora · ' + state.layers + ' curtain layer' + (state.layers > 1 ? 's' : ''));
      }
      function onFlip() {
        state.flip = state.flip ? 0 : 1;
        updateChip();
        render();
        emit('aurora · origin ' + (state.flip ? 'bottom' : 'top'));
      }
      function onPause() {
        state.paused = !state.paused;
        updateChip();
        emit('aurora · ' + (state.paused ? 'paused' : 'running'));
        if (!state.paused) { last = 0; wake(); }
      }
      function onReset() {
        state.clock = 0;
        state.layers = 2;
        state.flip = 0;
        state.paused = false;
        state.pulse = 0;
        state.reveal = reduced ? 1 : 0;
        updateChip();
        render();
        wake();
        emit('aurora · reset');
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
        ? new MutationObserver(function () { readTheme(); render(); })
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
      if (layersBtn) layersBtn.addEventListener('click', onLayers);
      if (flipBtn) flipBtn.addEventListener('click', onFlip);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      updateChip();
      resize();
      emit('aurora · ready · hover to lift, click to pulse');

      return function cleanup() {
        cancelAnimationFrame(raf);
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
        if (layersBtn) layersBtn.removeEventListener('click', onLayers);
        if (flipBtn) flipBtn.removeEventListener('click', onFlip);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          gl.deleteProgram(linked.program);
          gl.deleteBuffer(buffer);
          gl.deleteVertexArray(vao);
        }
      };
    }
  };
})();

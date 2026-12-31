/* SerumUI — Round 07 WebGL2 demo: Molten Metal
 * Adapted from React Bits (MoltenMetal) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var MAX_COLORS = 6;
  var TRAIL = 16;
  var MAX_FLARES = 8;
  var SAMPLE_SECONDS = 0.06;
  var TRAIL_SECONDS = 0.9;
  var FLARE_SECONDS = 1.8;
  var INTRO_SECONDS = 1.8;
  var BALANCE = { molten: 0.5, ember: 0.3, frost: 0.7 };
  var MODES = ['molten', 'ember', 'frost'];

  var VERTEX = '#version 300 es\n' +
    'in vec2 aPosition;\n' +
    'void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }';

  var FRAGMENT = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform vec2 uResolution;\n' +
    'uniform float uTime;\n' +
    'uniform float uClock;\n' +
    'uniform float uScale;\n' +
    'uniform float uDetail;\n' +
    'uniform float uGlow;\n' +
    'uniform float uThickness;\n' +
    'uniform float uSwirl;\n' +
    'uniform float uFold;\n' +
    'uniform float uBlackPoint;\n' +
    'uniform float uBrightness;\n' +
    'uniform float uBalance;\n' +
    'uniform float uGrain;\n' +
    'uniform float uOpacity;\n' +
    'uniform vec2 uOffset;\n' +
    'uniform vec2 uRotation;\n' +
    'uniform vec2 uDrift;\n' +
    'uniform vec3 uColors[' + MAX_COLORS + '];\n' +
    'uniform int uColorCount;\n' +
    'uniform vec3 uBackground;\n' +
    'uniform float uLight;\n' +
    'uniform vec3 uReveal;\n' +
    'uniform vec4 uTrail[' + TRAIL + '];\n' +
    'uniform float uTrailWeight[' + TRAIL + '];\n' +
    'uniform int uTrailCount;\n' +
    'uniform vec4 uFlares[' + MAX_FLARES + '];\n' +
    'uniform int uFlareCount;\n' +
    'uniform vec4 uHeat;\n' +
    'out vec4 outColor;\n' +
    'float hash(vec2 p) {\n' +
    '  p = fract(p * vec2(123.34, 456.21));\n' +
    '  p += dot(p, p + 45.32);\n' +
    '  return fract(p.x * p.y);\n' +
    '}\n' +
    'vec3 palette(float g) {\n' +
    '  if (uColorCount <= 1) return uColors[0];\n' +
    '  float t = g < uBalance ? 0.5 * g / uBalance : 0.5 + 0.5 * (g - uBalance) / (1.0 - uBalance);\n' +
    '  float scaled = t * float(uColorCount - 1);\n' +
    '  int index = int(min(floor(scaled), float(uColorCount - 2)));\n' +
    '  return mix(uColors[index], uColors[index + 1], smoothstep(0.0, 1.0, scaled - float(index)));\n' +
    '}\n' +
    'float warmth(float age, float weight, vec2 offset) {\n' +
    '  float life = clamp(age / ' + TRAIL_SECONDS.toFixed(2) + ', 0.0, 1.0);\n' +
    '  vec2 spread = offset / (uHeat.z * (1.0 + 0.8 * life));\n' +
    '  return weight * (1.0 - life) * (1.0 - life) * exp(-dot(spread, spread));\n' +
    '}\n' +
    'float trailHeat(vec2 q) {\n' +
    '  float heat = 0.0;\n' +
    '  for (int k = 0; k < ' + TRAIL + '; k++) {\n' +
    '    if (k >= uTrailCount) break;\n' +
    '    vec4 a = uTrail[k];\n' +
    '    float weight = uTrailWeight[k];\n' +
    '    heat = max(heat, warmth(a.z, weight, q - a.xy));\n' +
    '    int next = min(k + 1, ' + (TRAIL - 1) + ');\n' +
    '    if (next == k || next >= uTrailCount) continue;\n' +
    '    vec4 b = uTrail[next];\n' +
    '    float older = uTrailWeight[next];\n' +
    '    vec2 ab = b.xy - a.xy;\n' +
    '    float span = dot(ab, ab);\n' +
    '    float t = span > 1e-10 ? clamp(dot(q - a.xy, ab) / span, 0.0, 1.0) : 0.0;\n' +
    '    float even = smoothstep(0.0, uHeat.z, sqrt(span));\n' +
    '    float age = mix(min(a.w, b.z), mix(a.w, b.z, t), even);\n' +
    '    float strength = mix(max(weight, older), mix(weight, older, t), even);\n' +
    '    heat = max(heat, warmth(age, strength, q - a.xy - ab * t));\n' +
    '  }\n' +
    '  return heat;\n' +
    '}\n' +
    'float flareHeat(vec2 q) {\n' +
    '  float heat = 0.0;\n' +
    '  for (int k = 0; k < ' + MAX_FLARES + '; k++) {\n' +
    '    if (k >= uFlareCount) break;\n' +
    '    vec4 f = uFlares[k];\n' +
    '    float life = clamp(f.z / ' + FLARE_SECONDS.toFixed(2) + ', 0.0, 1.0);\n' +
    '    float rise = 1.0 - exp(-f.z / 0.07);\n' +
    '    float fall = exp(-3.0 * life) * (1.0 - life) * (1.0 - life);\n' +
    '    vec2 offset = (q - f.xy) / (uHeat.z * (0.9 + 1.6 * sqrt(life)));\n' +
    '    heat += rise * fall * exp(-dot(offset, offset));\n' +
    '  }\n' +
    '  return heat;\n' +
    '}\n' +
    'void main() {\n' +
    '  float time = uTime;\n' +
    '  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;\n' +
    '  vec2 q = uv - uOffset;\n' +
    '  vec2 view = vec2(q.x * uRotation.x - q.y * uRotation.y, q.x * uRotation.y + q.y * uRotation.x);\n' +
    '  vec2 p = uScale * view - 0.5 + uDrift;\n' +
    '  float heat = 0.0; float flare = 0.0;\n' +
    '  if (uHeat.w > 0.5) { heat = trailHeat(uv) * uHeat.x; flare = flareHeat(uv) * uHeat.y; }\n' +
    '  float power = uThickness * (1.0 + (heat + flare) * 0.45);\n' +
    '  vec2 i = p;\n' +
    '  float c = 0.0; float blurred = 0.0;\n' +
    '  float r = length(p + vec2(sin(time), sin(time * 0.3 + 5.0)) * 0.5);\n' +
    '  float d = length(p);\n' +
    '  float rot = d + time + p.x * uSwirl;\n' +
    '  float cosRot = cos(rot);\n' +
    '  mat2 warp = mat2(cos(rot - sin(time / 5.0)), sin(rot), -sin(cosRot - time), cosRot) * uFold;\n' +
    '  float layers = ceil(uDetail);\n' +
    '  for (float n = 0.0; n < 8.0; n++) {\n' +
    '    if (n >= layers) break;\n' +
    '    p *= warp;\n' +
    '    float t = r - time / (n + 3.0);\n' +
    '    i -= p + vec2(cos(t - i.x - r) + sin(t + i.y), sin(t - i.y) + cos(t + i.x) + r);\n' +
    '    float l = length(vec2(sin(i.x + t), cos(i.y + t)));\n' +
    '    float footprint = 0.5 * length(vec2(dFdx(l), dFdy(l)));\n' +
    '    l = sqrt(l * l + footprint * footprint);\n' +
    '    float weight = clamp(uDetail - n, 0.0, 1.0);\n' +
    '    c += weight * uGlow / (power == 1.0 ? l : pow(max(l, 1e-6), power));\n' +
    '    if (uReveal.y > 0.5) blurred += weight * uGlow / sqrt(l * l + 0.0025);\n' +
    '  }\n' +
    '  c /= 6.0;\n' +
    '  c *= 1.0 + heat * 0.25 + flare * 0.6;\n' +
    '  float reveal = 1.0; float front = 0.0;\n' +
    '  if (uReveal.y > 0.5) {\n' +
    '    float level = log(max(blurred / 6.0, 1e-5)) - uReveal.x;\n' +
    '    reveal = smoothstep(-1.0, 1.0, level) * smoothstep(0.0, 0.08, uReveal.z);\n' +
    '    front = 0.2 * exp(-level * level * 1.5) * smoothstep(-2.6, -0.6, uReveal.x);\n' +
    '  }\n' +
    '  float g = clamp(max(c - uBlackPoint, 0.0) * uBrightness + front, 0.0, 1.0);\n' +
    '  vec3 col = palette(g);\n' +
    '  float noise = hash(gl_FragCoord.xy + fract(uClock) * 97.0) - 0.5;\n' +
    '  float a = uLight < 0.5\n' +
    '    ? g + noise * uGrain\n' +
    '    : (1.0 - exp(-6.0 * max(g - 0.03, 0.0) / 0.97)) / (1.0 - exp(-6.0)) + noise * uGrain * g;\n' +
    '  a = clamp(a + noise / 255.0, 0.0, 1.0) * reveal * uOpacity;\n' +
    '  outColor = vec4(clamp(mix(uBackground, col, a), 0.0, 1.0), 1.0);\n' +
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

  window.V04_DEMOS.molten_metal = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Molten Metal WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Molten Metal · Sine Fold</span>' +
              '<span class="v7-chip" data-chip-state>molten</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">MOLTEN METAL</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-mode>Mode: Molten</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>sweep pointer to heat a molten trail · click to trigger a white-hot flare</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var modeBtn = root.querySelector('[data-mode]');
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
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable — Molten Metal native Blood component remains available via <code>serumui.components.molten_metal</code>.</div>';
        emit('molten_metal · WebGL2 fallback active');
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

      var colorData = new Float32Array(MAX_COLORS * 3);
      var trailData = new Float32Array(TRAIL * 4);
      var weightData = new Float32Array(TRAIL);
      var flareData = new Float32Array(MAX_FLARES * 4);
      var parse = makeColorProbe();
      var theme = { bg: [0.05, 0.05, 0.07], light: 0, count: 3, sig: '' };

      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var accent = cs.getPropertyValue('--accent').trim() || '#5227FF';
        var linkC = cs.getPropertyValue('--link').trim() || '#FF9FFC';
        var warn = cs.getPropertyValue('--warn').trim() || '#FFB86C';
        var bg = cs.getPropertyValue('--bg').trim() || '#0a0a0f';
        var text = cs.getPropertyValue('--text').trim() || '#ffffff';
        var sig = accent + '|' + linkC + '|' + warn + '|' + bg + '|' + text;
        if (sig === theme.sig) return;
        theme.sig = sig;
        var bRgb = parse(bg, [0.05, 0.05, 0.07]);
        theme.bg = bRgb;
        theme.light = (0.2126 * bRgb[0] + 0.7152 * bRgb[1] + 0.0722 * bRgb[2]) > 0.55 ? 1 : 0;
        var list = [
          parse(accent, [0.32, 0.15, 1.0]),
          parse(linkC, [1.0, 0.62, 0.99]),
          parse(warn, [1.0, 0.72, 0.42]),
          theme.light ? parse(text, [0.1, 0.1, 0.12]) : [1, 1, 1]
        ];
        theme.count = list.length;
        colorData.fill(0);
        for (var i = 0; i < list.length; i++) {
          colorData[i * 3] = list[i][0];
          colorData[i * 3 + 1] = list[i][1];
          colorData[i * 3 + 2] = list[i][2];
        }
      }

      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var modeIdx = 0;
      var state = {
        time: 0.4,
        clock: 0,
        introAt: -1,
        pointer: [0.5, 0.5],
        inside: false,
        presence: 0,
        drift: [0, 0],
        trail: [],
        flares: [],
        paused: false,
        lost: false,
        visible: true,
        w: 1,
        h: 1
      };
      var raf = 0;
      var last = 0;
      var themeTimer = 0;

      function updateUI() {
        var m = MODES[modeIdx];
        var cap = m.charAt(0).toUpperCase() + m.slice(1);
        if (modeBtn) modeBtn.textContent = 'Mode: ' + cap;
        if (chipState) chipState.textContent = m;
        if (pauseBtn) {
          pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', state.paused);
        }
      }

      function toView(pt) {
        return [(pt[0] - 0.5) * (state.w / Math.max(state.h, 1)), 0.5 - pt[1]];
      }

      function introProgress() {
        if (reduced || state.introAt < 0) return 1;
        return clamp((state.clock - state.introAt) / INTRO_SECONDS, 0, 1);
      }

      function updateTrail(dt) {
        var wanted = state.inside;
        state.presence += ((wanted ? 1 : 0) - state.presence) * (1 - Math.exp(-dt / 0.25));
        state.trail = state.trail.filter(function (p) { return p.live || state.clock - p.time < TRAIL_SECONDS; });
        var head = state.trail[0];
        if (!wanted) {
          if (head && head.live) head.live = false;
          return;
        }
        if (!head || !head.live) {
          state.trail.unshift({ at: state.pointer.slice(), time: state.clock, arrive: state.clock, weight: state.presence, live: true });
        } else {
          if (head.at[0] !== state.pointer[0] || head.at[1] !== state.pointer[1]) {
            var prev = state.trail[1];
            var gap = prev ? Math.hypot(prev.at[0] - head.at[0], prev.at[1] - head.at[1]) : Infinity;
            var settled = state.clock - head.arrive > SAMPLE_SECONDS;
            if (gap > 0.004 && (!prev || settled || state.clock - prev.time >= SAMPLE_SECONDS)) {
              state.trail.splice(1, 0, { at: head.at.slice(), time: state.clock, arrive: head.arrive, weight: head.weight, live: false });
            }
            head.at = state.pointer.slice();
            head.arrive = state.clock;
          }
          head.time = state.clock;
          head.weight = state.presence;
        }
        if (state.trail.length > TRAIL) state.trail.length = TRAIL;
      }

      function render() {
        if (state.lost) return;
        readTheme();
        var progress = introProgress();
        var mode = MODES[modeIdx];
        gl.viewport(0, 0, state.w, state.h);
        gl.useProgram(linked.program);
        gl.bindVertexArray(vao);
        gl.uniform2f(u.uResolution, state.w, state.h);
        gl.uniform1f(u.uTime, state.time);
        gl.uniform1f(u.uClock, state.clock);
        gl.uniform1f(u.uScale, 4.0);
        gl.uniform1f(u.uDetail, 3.0);
        gl.uniform1f(u.uGlow, 0.16);
        gl.uniform1f(u.uThickness, 1.0);
        gl.uniform1f(u.uSwirl, 1.0);
        gl.uniform1f(u.uFold, -0.2);
        gl.uniform1f(u.uBlackPoint, 0.05);
        gl.uniform1f(u.uBrightness, 1.32);
        gl.uniform1f(u.uBalance, BALANCE[mode] || 0.5);
        gl.uniform1f(u.uGrain, 0.045);
        gl.uniform1f(u.uOpacity, 1.0);
        gl.uniform2f(u.uOffset, 0, 0);
        gl.uniform2f(u.uRotation, 1, 0);
        gl.uniform2f(u.uDrift, state.drift[0], state.drift[1]);
        gl.uniform3fv(u.uColors, colorData);
        gl.uniform1i(u.uColorCount, theme.count);
        gl.uniform3f(u.uBackground, theme.bg[0], theme.bg[1], theme.bg[2]);
        gl.uniform1f(u.uLight, theme.light);
        gl.uniform3f(u.uReveal, Math.log(1.6) + Math.log(0.01 / 1.6) * progress, progress < 1 ? 1 : 0, progress);

        trailData.fill(0); weightData.fill(0);
        for (var i = 0; i < state.trail.length; i++) {
          var tp = state.trail[i];
          var vp = toView(tp.at);
          trailData[i * 4] = vp[0];
          trailData[i * 4 + 1] = vp[1];
          trailData[i * 4 + 2] = state.clock - tp.time;
          trailData[i * 4 + 3] = state.clock - tp.arrive;
          weightData[i] = tp.weight;
        }
        gl.uniform4fv(u.uTrail, trailData);
        gl.uniform1fv(u.uTrailWeight, weightData);
        gl.uniform1i(u.uTrailCount, state.trail.length);

        flareData.fill(0);
        for (var j = 0; j < state.flares.length; j++) {
          var fl = state.flares[j];
          var vf = toView(fl.at);
          flareData[j * 4] = vf[0];
          flareData[j * 4 + 1] = vf[1];
          flareData[j * 4 + 2] = state.clock - fl.time;
          flareData[j * 4 + 3] = 1;
        }
        gl.uniform4fv(u.uFlares, flareData);
        gl.uniform1i(u.uFlareCount, state.flares.length);
        var heating = state.trail.length > 0 || state.flares.length > 0;
        gl.uniform4f(u.uHeat, 1.2, 3.2, 0.2, heating ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function frame(now) {
        raf = 0;
        if (state.lost || !state.visible || document.hidden) return;
        var dt = last ? clamp((now - last) / 1000, 0.0005, 0.05) : 1 / 60;
        last = now;
        state.clock += dt;
        if (state.introAt < 0) state.introAt = state.clock;
        if (!state.paused && !reduced) state.time += dt * 0.36;
        var goalX = state.inside && !reduced ? (state.pointer[0] - 0.5) * 0.6 : 0;
        var goalY = state.inside && !reduced ? (0.5 - state.pointer[1]) * 0.6 : 0;
        var ease = 1 - Math.exp(-dt / 0.33);
        state.drift[0] += (goalX - state.drift[0]) * ease;
        state.drift[1] += (goalY - state.drift[1]) * ease;
        updateTrail(dt);
        state.flares = state.flares.filter(function (f) { return state.clock - f.time < FLARE_SECONDS; });
        render();
        raf = requestAnimationFrame(frame);
      }

      function wake() {
        if (!raf && !state.lost && state.visible && !document.hidden) raf = requestAnimationFrame(frame);
      }

      function resize() {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        state.w = Math.max(1, Math.round(box.clientWidth * dpr));
        state.h = Math.max(1, Math.round(box.clientHeight * dpr));
        canvas.width = state.w;
        canvas.height = state.h;
        render();
        wake();
      }

      function onMove(e) {
        var r = box.getBoundingClientRect();
        var x = (e.clientX - r.left) / Math.max(1, r.width);
        var y = (e.clientY - r.top) / Math.max(1, r.height);
        state.inside = x >= 0 && y >= 0 && x <= 1 && y <= 1;
        if (state.inside) state.pointer = [x, y];
        wake();
      }
      function onDown(e) {
        onMove(e);
        if (!state.inside || reduced) return;
        state.flares.push({ at: state.pointer.slice(), time: state.clock });
        if (state.flares.length > MAX_FLARES) state.flares.shift();
        emit('molten_metal · thermal flare (' + state.flares.length + ' active)');
        wake();
      }
      function onLeave() { state.inside = false; }
      function onVisibility() { last = 0; wake(); }
      function onLost(e) { e.preventDefault(); state.lost = true; cancelAnimationFrame(raf); raf = 0; emit('molten_metal · WebGL context lost'); }
      function onMode() {
        modeIdx = (modeIdx + 1) % MODES.length;
        updateUI(); render();
        emit('molten_metal · balance mode ' + MODES[modeIdx]);
      }
      function onPause() {
        state.paused = !state.paused;
        updateUI();
        emit('molten_metal · ' + (state.paused ? 'paused' : 'running'));
        if (!state.paused) { last = 0; wake(); }
      }
      function onReset() {
        modeIdx = 0; state.time = 0.4; state.introAt = state.clock;
        state.trail = []; state.flares = []; state.drift = [0, 0];
        state.paused = false;
        updateUI(); render(); wake();
        emit('molten_metal · reset');
      }

      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
      if (ro) ro.observe(box); else window.addEventListener('resize', resize);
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
      if (modeBtn) modeBtn.addEventListener('click', onMode);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      updateUI();
      resize();
      emit('molten_metal · ready · sweep to heat, click to flare');

      return function cleanup() {
        cancelAnimationFrame(raf);
        clearInterval(themeTimer);
        if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
        if (io) io.disconnect();
        if (mo) mo.disconnect();
        box.removeEventListener('pointermove', onMove);
        box.removeEventListener('pointerdown', onDown);
        box.removeEventListener('pointerleave', onLeave);
        canvas.removeEventListener('webglcontextlost', onLost);
        document.removeEventListener('visibilitychange', onVisibility);
        if (modeBtn) modeBtn.removeEventListener('click', onMode);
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

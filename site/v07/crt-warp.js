/* SerumUI — CRT Warp (WebGL2 port of React Bits CRTWarp).
   Curved CRT phosphor display with quantized multi-sine interference field,
   persistence trail, separable Gaussian bloom, beam scanlines, aperture/shadow/
   slot masks, magnetic pointer swirl, and rolling channel-flip static.
   Zero dependencies; themed dynamically from Serum CSS tokens. */
(function () {
  'use strict';

  window.V04_DEMOS = window.V04_DEMOS || {};

  var CELL_ASPECT = 0.56;
  var INTRO_SECONDS = 1.1;
  var FLIP_SECONDS = 0.78;
  var TAU = Math.PI * 2;

  var VERTEX = '#version 300 es\n' +
    'in vec2 aPosition;\n' +
    'void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }';

  var CONTENT = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform vec2 uGrid;\n' +
    'uniform float uTime;\n' +
    'uniform float uAmplitude;\n' +
    'uniform float uFrequency;\n' +
    'uniform float uLevels;\n' +
    'uniform float uDecay;\n' +
    'uniform float uReveal;\n' +
    'uniform float uRise;\n' +
    'uniform vec4 uSeed;\n' +
    'uniform sampler2D uPrevious;\n' +
    'out vec4 outColor;\n' +
    'float field(vec2 uv, float t) {\n' +
    '  uv = (uv - 0.5) * uFrequency + 0.5;\n' +
    '  float f = 0.0;\n' +
    '  f += 0.7 * sin(0.5 * uv.x + t / 5.0 + uSeed.x);\n' +
    '  f += 3.0 * sin(1.6 * uv.y + t / 5.0 + uSeed.y);\n' +
    '  f += sin(10.0 * (uv.y * sin(t / 2.0 + uSeed.z) + uv.x * cos(t / 5.0)) + t / 2.0);\n' +
    '  float cx = uv.x + 0.5 * sin(t / 2.0 + uSeed.w);\n' +
    '  float cy = uv.y + 0.5 * cos(t / 4.0 + uSeed.x * 0.7);\n' +
    '  f += 0.4 * sin(sqrt(100.0 * cx * cx + 100.0 * cy * cy + 1.0) + t);\n' +
    '  f += 0.9 * sin(sqrt(75.0 * cx * cx + 25.0 * cy * cy + 1.0) + t);\n' +
    '  f -= 1.4 * sin(sqrt(256.0 * cx * cx + 256.0 * cy * cy + 1.0) + t);\n' +
    '  f += 0.3 * sin(0.5 * uv.y + uv.x + sin(t));\n' +
    '  return f;\n' +
    '}\n' +
    'void main() {\n' +
    '  vec2 cell = floor(gl_FragCoord.xy);\n' +
    '  vec2 uv = (cell + 0.5) / uGrid;\n' +
    '  float s = (0.5 + 0.499 * sin(field(uv, uTime) * uAmplitude)) * mix(1.0 / uLevels, 1.0, uReveal);\n' +
    '  float level = floor(s * uLevels) / max(uLevels - 1.0, 1.0);\n' +
    '  float previous = texelFetch(uPrevious, ivec2(cell), 0).r;\n' +
    '  float lifted = min(level, previous + uRise);\n' +
    '  outColor = vec4(max(lifted, previous * uDecay - 0.004), level, 0.0, 1.0);\n' +
    '}';

  var GLOW = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform sampler2D uContent;\n' +
    'uniform vec2 uSize;\n' +
    'out vec4 outColor;\n' +
    'void main() {\n' +
    '  float v = texture(uContent, gl_FragCoord.xy / uSize).r;\n' +
    '  outColor = vec4(v * v, 0.0, 0.0, 1.0);\n' +
    '}';

  var BLUR = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform sampler2D uSource;\n' +
    'uniform vec2 uSize;\n' +
    'uniform vec2 uDirection;\n' +
    'uniform float uSigma;\n' +
    'out vec4 outColor;\n' +
    'void main() {\n' +
    '  vec2 uv = gl_FragCoord.xy / uSize;\n' +
    '  float stride = max(uSigma * 0.55, 0.5);\n' +
    '  float total = 0.0;\n' +
    '  float sum = 0.0;\n' +
    '  for (int i = -7; i <= 7; i++) {\n' +
    '    float x = float(i) * stride;\n' +
    '    float w = exp(-0.5 * x * x / (uSigma * uSigma));\n' +
    '    sum += texture(uSource, uv + uDirection * x / uSize).r * w;\n' +
    '    total += w;\n' +
    '  }\n' +
    '  outColor = vec4(sum / total, 0.0, 0.0, 1.0);\n' +
    '}';

  var DISPLAY = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform sampler2D uContent;\n' +
    'uniform sampler2D uGlow;\n' +
    'uniform vec2 uGrid;\n' +
    'uniform vec2 uResolution;\n' +
    'uniform float uPixel;\n' +
    'uniform float uTime;\n' +
    'uniform vec3 uColor;\n' +
    'uniform vec3 uBackground;\n' +
    'uniform float uLight;\n' +
    'uniform float uLines;\n' +
    'uniform float uScanline;\n' +
    'uniform float uCurve;\n' +
    'uniform float uCorners;\n' +
    'uniform int uMaskType;\n' +
    'uniform float uMask;\n' +
    'uniform float uBloom;\n' +
    'uniform float uBrightness;\n' +
    'uniform float uNoise;\n' +
    'uniform float uFlicker;\n' +
    'uniform float uInterference;\n' +
    'uniform float uVignette;\n' +
    'uniform float uShift;\n' +
    'uniform float uWarm;\n' +
    'uniform float uFocus;\n' +
    'uniform float uStatic;\n' +
    'uniform float uRoll;\n' +
    'uniform float uTear;\n' +
    'uniform float uGain;\n' +
    'uniform vec4 uMagnet;\n' +
    'uniform float uPurity;\n' +
    'out vec4 outColor;\n' +
    'float hash(vec2 p) {\n' +
    '  p = fract(p * vec2(123.34, 456.21));\n' +
    '  p += dot(p, p + 45.32);\n' +
    '  return fract(p.x * p.y);\n' +
    '}\n' +
    'vec2 curve(vec2 uv) {\n' +
    '  if (uCurve <= 0.0) return uv;\n' +
    '  vec2 p = (uv - 0.5) * 2.0;\n' +
    '  float corner = uCurve / sqrt(max(uCurve * uCurve - 2.0, 0.001));\n' +
    '  p = uCurve * p / sqrt(max(uCurve * uCurve - dot(p, p), 0.001));\n' +
    '  p /= corner;\n' +
    '  return p * 0.5 + 0.5;\n' +
    '}\n' +
    'float lineValue(float x, float y) {\n' +
    '  if (x < 0.0 || x > 1.0 || y < 0.0 || y > 1.0) return 0.0;\n' +
    '  float cx = x * uGrid.x - 0.5;\n' +
    '  float c0 = floor(cx);\n' +
    '  int row = int(clamp(floor(y * uGrid.y), 0.0, uGrid.y - 1.0));\n' +
    '  float a = texelFetch(uContent, ivec2(int(clamp(c0, 0.0, uGrid.x - 1.0)), row), 0).r;\n' +
    '  float b = texelFetch(uContent, ivec2(int(clamp(c0 + 1.0, 0.0, uGrid.x - 1.0)), row), 0).r;\n' +
    '  float soft = mix(0.5, 0.14, uFocus);\n' +
    '  return pow(mix(a, b, smoothstep(0.5 - soft, 0.5 + soft, cx - c0)), 1.25);\n' +
    '}\n' +
    'float beam(vec2 uv) {\n' +
    '  float ly = uv.y * uLines - 0.5;\n' +
    '  float r0 = floor(ly);\n' +
    '  float f = ly - r0;\n' +
    '  float a = lineValue(uv.x, (r0 + 0.5) / uLines);\n' +
    '  float b = lineValue(uv.x, (r0 + 1.5) / uLines);\n' +
    '  float nearest = f < 0.5 ? a : b;\n' +
    '  float sa = mix(0.16, 0.34, sqrt(a));\n' +
    '  float sb = mix(0.16, 0.34, sqrt(b));\n' +
    '  float lit = a * exp(-0.5 * f * f / (sa * sa)) + b * exp(-0.5 * (1.0 - f) * (1.0 - f) / (sb * sb));\n' +
    '  return mix(nearest, lit * 1.18, uScanline * mix(0.3, 1.0, uFocus));\n' +
    '}\n' +
    'vec3 maskAt(vec2 px) {\n' +
    '  if (uMaskType == 0 || uMask <= 0.0) return vec3(1.0);\n' +
    '  float size = max(1.0, floor(uPixel + 0.5));\n' +
    '  vec2 q = floor(px / size);\n' +
    '  float low = 1.0 - uMask;\n' +
    '  vec3 m = vec3(low);\n' +
    '  float column = q.x;\n' +
    '  if (uMaskType == 2) column += mod(floor(q.y / 2.0), 2.0) * 1.5;\n' +
    '  int stripe = int(mod(floor(column), 3.0));\n' +
    '  if (stripe == 0) m.r = 1.0;\n' +
    '  else if (stripe == 1) m.g = 1.0;\n' +
    '  else m.b = 1.0;\n' +
    '  if (uMaskType == 2 && mod(q.y, 2.0) > 0.5) m *= mix(1.0, 0.72, uMask);\n' +
    '  if (uMaskType == 3) {\n' +
    '    float slot = mod(q.y + mod(floor(q.x / 3.0), 2.0) * 2.0, 4.0);\n' +
    '    if (slot < 1.0) m *= mix(1.0, 0.45, uMask);\n' +
    '  }\n' +
    '  return m / sqrt((1.0 + 2.0 * low) / 3.0);\n' +
    '}\n' +
    'vec3 phosphor(vec3 cov) {\n' +
    '  float peak = max(max(uColor.r, uColor.g), max(uColor.b, 0.001));\n' +
    '  vec3 weight = 1.0 - uColor / peak;\n' +
    '  return uColor * cov * pow(max(cov, vec3(0.0001)), 0.7 * weight);\n' +
    '}\n' +
    'void main() {\n' +
    '  vec2 frag = gl_FragCoord.xy / uResolution;\n' +
    '  float aspect = uResolution.x / uResolution.y;\n' +
    '  vec2 uv = curve(frag);\n' +
    '  float shape = 1.0;\n' +
    '  if (uCorners > 0.0) {\n' +
    '    float margin = uCorners * 0.035;\n' +
    '    float radius = uCorners * 0.1;\n' +
    '    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);\n' +
    '    vec2 box = (0.5 - margin) * vec2(aspect, 1.0);\n' +
    '    vec2 q = abs(p) - box + radius;\n' +
    '    float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;\n' +
    '    float aa = max(fwidth(sd), 0.0005);\n' +
    '    shape = (1.0 - smoothstep(-aa, aa, sd)) * mix(1.0, smoothstep(0.0, 0.06, -sd), 0.35);\n' +
    '    uv = (uv - 0.5) / (1.0 - 2.0 * margin) + 0.5;\n' +
    '  }\n' +
    '  float rolling = step(0.0001, abs(uRoll));\n' +
    '  uv.y += uRoll;\n' +
    '  float wrapped = fract(uv.y);\n' +
    '  uv.y = mix(uv.y, wrapped, rolling);\n' +
    '  float offset = fract(uRoll);\n' +
    '  float reach = smoothstep(0.0, 0.08, min(offset, 1.0 - offset));\n' +
    '  float blank = mix(1.0, smoothstep(0.0, 0.05, wrapped) * smoothstep(1.0, 0.95, wrapped), rolling * reach);\n' +
    '  float line = floor(uv.y * uLines);\n' +
    '  float tick = floor(uTime * 30.0);\n' +
    '  uv.x += uTear * (sin(uv.y * 21.0 + uTime * 37.0) * 0.6 + hash(vec2(line, tick)) - 0.5) * 0.05;\n' +
    '  uv.x += uInterference * 0.003 * (hash(vec2(line * 0.37, floor(uTime * 24.0))) - 0.5);\n' +
    '  vec2 dp = (frag - uMagnet.xy) * vec2(aspect, 1.0);\n' +
    '  float fall = exp(-dot(dp, dp) / max(uMagnet.w * uMagnet.w, 0.0001));\n' +
    '  vec2 swirl = vec2(-dp.y, dp.x) / vec2(aspect, 1.0) * fall * uMagnet.z * 0.5;\n' +
    '  vec3 spread = mix(vec3(0.85), vec3(1.0, 0.6, 0.2), uPurity);\n' +
    '  vec3 level = vec3(\n' +
    '    beam(uv + swirl * spread.r + vec2(uShift, 0.0)),\n' +
    '    beam(uv + swirl * spread.g),\n' +
    '    beam(uv + swirl * spread.b - vec2(uShift, 0.0))\n' +
    '  );\n' +
    '  float turn = uTime * 0.35;\n' +
    '  vec2 axis = vec2(cos(turn), sin(turn));\n' +
    '  float lobe = dot(dp, axis) / max(uMagnet.w, 0.0001);\n' +
    '  float side = dot(dp, vec2(-axis.y, axis.x)) / max(uMagnet.w, 0.0001);\n' +
    '  vec3 purity = vec3(lobe, -0.35 * lobe + 0.6 * side, -lobe);\n' +
    '  level *= 1.0 + uPurity * fall * uMagnet.z * 0.9 * purity;\n' +
    '  float glow = texture(uGlow, uv).r * uBloom;\n' +
    '  float hum = 1.0 - uInterference * 0.24 * smoothstep(0.2, 1.0, 0.5 + 0.5 * sin((frag.y - uTime * 0.09) * 6.2831853));\n' +
    '  float flick = 1.0 + uFlicker * 0.1 * (hash(vec2(floor(uTime * 60.0), 7.3)) - 0.5);\n' +
    '  float grain = hash(gl_FragCoord.xy + fract(uTime) * 173.0) - 0.5;\n' +
    '  vec2 v = frag - 0.5;\n' +
    '  float vignette = mix(1.0, smoothstep(0.0, 1.0, clamp(1.0 - dot(v, v) * 2.0, 0.0, 1.0)), uVignette);\n' +
    '  float gain = uBrightness * hum * flick * vignette * blank * uGain * uWarm;\n' +
    '  float st = hash(floor(gl_FragCoord.xy / (uPixel * 1.5)) + fract(uTime * 13.7) * 91.0);\n' +
    '  level = mix(level, vec3(st * st * 1.15), uStatic);\n' +
    '  level *= gain * (1.0 + grain * uNoise * 2.0);\n' +
    '  level *= maskAt(gl_FragCoord.xy);\n' +
    '  glow *= gain * shape * (1.0 + 0.6 * (1.0 - uFocus));\n' +
    '  level *= shape;\n' +
    '  vec3 color;\n' +
    '  if (uLight < 0.5) {\n' +
    '    vec3 cov = clamp(level, 0.0, 1.0);\n' +
    '    vec3 light = phosphor(cov) + uColor * glow * 0.5 * (1.0 - cov);\n' +
    '    vec3 excess = max(level - 1.1, 0.0);\n' +
    '    light += (1.0 - light) * (1.0 - exp(-excess * 0.6));\n' +
    '    color = uBackground + clamp(light, 0.0, 1.0) * (1.0 - uBackground);\n' +
    '  } else {\n' +
    '    vec3 cov = clamp(level * 0.86, 0.0, 0.88);\n' +
    '    cov += clamp(glow * 0.12, 0.0, 0.2) * (1.0 - cov);\n' +
    '    color = mix(uBackground, uColor, cov);\n' +
    '  }\n' +
    '  outColor = vec4(color, 1.0);\n' +
    '}';

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function seedFor(ch) {
    function f(v) { return (v - Math.floor(v)) * TAU; }
    if (ch === 0) return [0, 0, 0, 0];
    return [
      f(Math.sin(ch * 12.9898 + 1.7) * 43758.5453),
      f(Math.sin(ch * 78.233 + 4.1) * 24634.6345),
      f(Math.sin(ch * 37.719 + 2.9) * 17431.7731),
      f(Math.sin(ch * 91.113 + 0.3) * 31337.1337)
    ];
  }

  function makeProbe() {
    var c = document.createElement('canvas');
    c.width = 1; c.height = 1;
    return c.getContext('2d', { willReadFrequently: true });
  }

  function parseColor(probe, raw, fb) {
    if (!probe || !raw) return fb;
    try {
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = '#000000';
      probe.fillStyle = String(raw).trim();
      probe.fillRect(0, 0, 1, 1);
      var d = probe.getImageData(0, 0, 1, 1).data;
      return [d[0] / 255, d[1] / 255, d[2] / 255];
    } catch (e) { return fb; }
  }

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  function createProg(gl, fragSrc) {
    var vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    var fs = compile(gl, gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }
    var prog = gl.createProgram();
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
    var u = {};
    var n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) {
      var info = gl.getActiveUniform(prog, i);
      if (info) u[info.name] = gl.getUniformLocation(prog, info.name);
    }
    return { program: prog, uniforms: u };
  }

  function createTarget(gl, w, h) {
    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { texture: tex, framebuffer: fb, width: w, height: h };
  }

  function deleteTarget(gl, t) {
    if (!t) return;
    gl.deleteTexture(t.texture);
    gl.deleteFramebuffer(t.framebuffer);
  }

  window.V04_DEMOS.crt_warp = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" id="v7CrtBox">' +
            '<canvas id="v7CrtCanvas" aria-label="CRT warp WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">CRT Warp · WebGL2</span>' +
              '<span class="v7-chip" id="v7CrtChip">CH 01 · APERTURE</span>' +
            '</div>' +
          '</div>' +
          '<div class="v7-note">Hover for magnetic beam swirl · Click to flip channel with static roll</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">PHOSPHOR MASK · SCANLINES</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" id="v7CrtMask">Mask: Aperture</button>' +
          '<button type="button" class="v7-btn" id="v7CrtFlip">Flip Channel</button>' +
          '<button type="button" class="v7-btn" id="v7CrtPause">Pause</button>' +
        '</div>' +
        '<div class="v7-out" data-out>channel 01 · phosphor synced to active Serum accent</div>' +
      '</div>';
    },

    mount: function (root, out) {
      var box = root.querySelector('#v7CrtBox');
      var canvas = root.querySelector('#v7CrtCanvas');
      var chip = root.querySelector('#v7CrtChip');
      var maskBtn = root.querySelector('#v7CrtMask');
      var flipBtn = root.querySelector('#v7CrtFlip');
      var pauseBtn = root.querySelector('#v7CrtPause');
      if (!box || !canvas) return null;

      var MASKS = [
        { label: 'Aperture', type: 1 },
        { label: 'Shadow', type: 2 },
        { label: 'Slot', type: 3 },
        { label: 'None', type: 0 }
      ];
      var maskIdx = 0;
      var paused = false;
      var disposed = false;

      var gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance'
      });

      var content = gl ? createProg(gl, CONTENT) : null;
      var glowSrc = gl ? createProg(gl, GLOW) : null;
      var blur = gl ? createProg(gl, BLUR) : null;
      var display = gl ? createProg(gl, DISPLAY) : null;
      if (!gl || !content || !glowSrc || !blur || !display) {
        return mountCrtFallback(canvas, chip, maskBtn, flipBtn, pauseBtn, out);
      }

      var vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      var probe = makeProbe();
      var theme = { ink: [0.78, 0.33, 0.97], bg: [0.06, 0.05, 0.08], light: 0 };

      function syncChip() {
        if (!chip) return;
        var ch = String((state.channel % 99) + 1).padStart(2, '0');
        chip.textContent = 'CH ' + ch + ' · ' + MASKS[maskIdx].label.toUpperCase();
      }

      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        theme.ink = parseColor(probe, cs.getPropertyValue('--accent'), [0.78, 0.33, 0.97]);
        theme.bg = parseColor(probe, cs.getPropertyValue('--bg'), [0.06, 0.05, 0.08]);
        theme.light = (0.2126 * theme.bg[0] + 0.7152 * theme.bg[1] + 0.0722 * theme.bg[2]) > 0.52 ? 1 : 0;
      }

      var state = {
        width: 1, height: 1, pixel: 1,
        grid: [0, 0],
        cells: [null, null],
        glows: [null, null],
        flip: 0,
        time: 0,
        clock: 0,
        last: 0,
        raf: 0,
        visible: true,
        introAt: 0,
        flipAt: -1,
        flipped: true,
        channel: 0,
        pointer: [0.5, 0.5],
        magnet: [0.5, 0.5, 0, 0, 0],
        magnetGoal: 0,
        lost: false
      };

      function ensureTargets() {
        var cols = 80;
        var rows = clamp(Math.round((cols * CELL_ASPECT * state.height) / Math.max(state.width, 1)), 8, 220);
        if (cols !== state.grid[0] || rows !== state.grid[1]) {
          state.cells.forEach(function (t) { deleteTarget(gl, t); });
          state.cells = [createTarget(gl, cols, rows), createTarget(gl, cols, rows)];
          state.grid = [cols, rows];
        }
        var gw = Math.max(1, Math.round(state.width / 4));
        var gh = Math.max(1, Math.round(state.height / 4));
        if (!state.glows[0] || state.glows[0].width !== gw || state.glows[0].height !== gh) {
          state.glows.forEach(function (t) { deleteTarget(gl, t); });
          state.glows = [createTarget(gl, gw, gh), createTarget(gl, gw, gh)];
        }
      }

      function resize() {
        var ratio = Math.min(window.devicePixelRatio || 1, 2);
        var w = Math.max(1, Math.round(box.clientWidth * ratio));
        var h = Math.max(1, Math.round(box.clientHeight * ratio));
        state.pixel = ratio;
        if (w === state.width && h === state.height) return;
        state.width = w; state.height = h;
        canvas.width = w; canvas.height = h;
      }

      function drawPass(target, w, h) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.framebuffer : null);
        gl.viewport(0, 0, w, h);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function bindTex(unit, tex, loc) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(loc, unit);
      }

      function render(dt) {
        ensureTargets();
        var cols = state.grid[0], rows = state.grid[1];
        var seed = seedFor(state.channel);
        var introClock = state.introAt < 0 ? 0 : state.clock - state.introAt;
        var reveal = introClock >= INTRO_SECONDS ? 1 : smooth(clamp(introClock / INTRO_SECONDS, 0, 1));
        var warm = introClock >= INTRO_SECONDS ? 1 : smooth(clamp(introClock / 0.5, 0, 1));
        var focus = introClock >= INTRO_SECONDS ? 1 : smooth(clamp((introClock - 0.1) / (INTRO_SECONDS - 0.1), 0, 1));

        var prev = state.cells[state.flip];
        var next = state.cells[1 - state.flip];
        var glowA = state.glows[0], glowB = state.glows[1];

        gl.bindVertexArray(vao);
        gl.useProgram(content.program);
        gl.uniform2f(content.uniforms.uGrid, cols, rows);
        gl.uniform1f(content.uniforms.uTime, state.time);
        gl.uniform1f(content.uniforms.uAmplitude, 1.07);
        gl.uniform1f(content.uniforms.uFrequency, 1.14);
        gl.uniform1f(content.uniforms.uLevels, 3.0);
        gl.uniform1f(content.uniforms.uDecay, paused ? 1.0 : Math.pow(0.42, dt * 60));
        gl.uniform1f(content.uniforms.uReveal, reveal);
        gl.uniform1f(content.uniforms.uRise, reveal < 1 ? dt / 0.22 : 1);
        gl.uniform4f(content.uniforms.uSeed, seed[0], seed[1], seed[2], seed[3]);
        bindTex(0, prev.texture, content.uniforms.uPrevious);
        drawPass(next, cols, rows);
        state.flip = 1 - state.flip;

        gl.useProgram(glowSrc.program);
        gl.uniform2f(glowSrc.uniforms.uSize, glowA.width, glowA.height);
        bindTex(0, next.texture, glowSrc.uniforms.uContent);
        drawPass(glowA, glowA.width, glowA.height);

        var sigma = Math.max(0.6, glowA.height / 48);
        gl.useProgram(blur.program);
        gl.uniform2f(blur.uniforms.uSize, glowA.width, glowA.height);
        gl.uniform1f(blur.uniforms.uSigma, sigma);
        gl.uniform2f(blur.uniforms.uDirection, 1, 0);
        bindTex(0, glowA.texture, blur.uniforms.uSource);
        drawPass(glowB, glowB.width, glowB.height);
        gl.uniform2f(blur.uniforms.uDirection, 0, 1);
        bindTex(0, glowB.texture, blur.uniforms.uSource);
        drawPass(glowA, glowA.width, glowA.height);

        var roll = 0, tear = 0, staticNoise = 0, gain = 1;
        if (state.flipAt >= 0) {
          var elapsed = state.clock - state.flipAt;
          if (!state.flipped && elapsed >= 0.22) {
            state.flipped = true;
            state.channel += 1;
            syncChip();
            if (out) out('channel ' + String((state.channel % 99) + 1).padStart(2, '0') + ' · mask ' + MASKS[maskIdx].label.toLowerCase());
          }
          if (elapsed >= FLIP_SECONDS) {
            state.flipAt = -1;
          } else {
            var p = elapsed / FLIP_SECONDS;
            roll = easeInOut(p);
            tear = Math.sin(Math.PI * clamp(elapsed / 0.5, 0, 1)) * 0.6;
            staticNoise = Math.sin(Math.PI * clamp(elapsed / 0.55, 0, 1)) * 0.72;
            gain = 1 - 0.28 * Math.sin(Math.PI * p);
          }
        }

        var maskType = MASKS[maskIdx].type;
        gl.useProgram(display.program);
        var u = display.uniforms;
        bindTex(0, next.texture, u.uContent);
        bindTex(1, glowA.texture, u.uGlow);
        gl.uniform2f(u.uGrid, cols, rows);
        gl.uniform2f(u.uResolution, state.width, state.height);
        gl.uniform1f(u.uPixel, state.pixel);
        gl.uniform1f(u.uTime, state.clock);
        gl.uniform3f(u.uColor, theme.ink[0], theme.ink[1], theme.ink[2]);
        gl.uniform3f(u.uBackground, theme.bg[0], theme.bg[1], theme.bg[2]);
        gl.uniform1f(u.uLight, theme.light);
        gl.uniform1f(u.uLines, 160.0);
        gl.uniform1f(u.uScanline, 0.62);
        gl.uniform1f(u.uCurve, 2.78);
        gl.uniform1f(u.uCorners, 0.35);
        gl.uniform1i(u.uMaskType, maskType);
        gl.uniform1f(u.uMask, 0.32);
        gl.uniform1f(u.uBloom, 1.45);
        gl.uniform1f(u.uBrightness, 1.08);
        gl.uniform1f(u.uNoise, 0.08);
        gl.uniform1f(u.uFlicker, 0.14);
        gl.uniform1f(u.uInterference, 0.18);
        gl.uniform1f(u.uVignette, 0.32);
        gl.uniform1f(u.uShift, 0.0028);
        gl.uniform1f(u.uWarm, warm);
        gl.uniform1f(u.uFocus, focus);
        gl.uniform1f(u.uStatic, staticNoise);
        gl.uniform1f(u.uRoll, roll);
        gl.uniform1f(u.uTear, tear);
        gl.uniform1f(u.uGain, gain);
        gl.uniform4f(u.uMagnet, state.magnet[0], 1 - state.magnet[1], state.magnet[4] * 1.15, 0.24);
        gl.uniform1f(u.uPurity, maskType > 0 ? 1 : 0);
        drawPass(null, state.width, state.height);
      }

      function tick(now) {
        state.raf = requestAnimationFrame(tick);
        if (disposed || !state.visible || document.hidden || state.lost) {
          state.last = now;
          return;
        }
        var dt = state.last ? Math.min((now - state.last) / 1000, 0.08) : 1 / 60;
        state.last = now;
        state.clock += dt;
        if (state.introAt < 0) state.introAt = state.clock;
        if (!paused) state.time += dt * 0.55;

        var m = state.magnet;
        var omega = TAU / 0.3;
        for (var i = 0; i < 2; i++) {
          var acc = -omega * omega * (m[i] - state.pointer[i]) - 2 * omega * m[2 + i];
          m[2 + i] += acc * dt;
          m[i] += m[2 + i] * dt;
        }
        m[4] += (state.magnetGoal - m[4]) * (1 - Math.exp(-dt / 0.18));

        resize();
        render(dt);
      }

      function triggerFlip() {
        if (state.flipAt >= 0) return;
        state.flipAt = state.clock;
        state.flipped = false;
      }

      function onMove(e) {
        var r = box.getBoundingClientRect();
        var x = (e.clientX - r.left) / Math.max(1, r.width);
        var y = (e.clientY - r.top) / Math.max(1, r.height);
        if (state.magnetGoal === 0 && state.magnet[4] < 0.02) {
          state.magnet[0] = x; state.magnet[1] = y;
          state.magnet[2] = 0; state.magnet[3] = 0;
        }
        state.pointer = [x, y];
        state.magnetGoal = 1;
      }
      function onLeave() { state.magnetGoal = 0; }
      function onDown() { triggerFlip(); }

      function onMask() {
        maskIdx = (maskIdx + 1) % MASKS.length;
        maskBtn.textContent = 'Mask: ' + MASKS[maskIdx].label;
        syncChip();
        if (out) out('phosphor mask: ' + MASKS[maskIdx].label.toLowerCase());
      }

      function onPause() {
        paused = !paused;
        pauseBtn.textContent = paused ? 'Resume' : 'Pause';
        pauseBtn.classList.toggle('on', paused);
        if (out) out(paused ? 'signal frozen · click to flip channel' : 'signal live');
      }

      function onLost(e) { e.preventDefault(); state.lost = true; }

      box.addEventListener('pointermove', onMove, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      box.addEventListener('pointerdown', onDown, { passive: true });
      maskBtn.addEventListener('click', onMask);
      flipBtn.addEventListener('click', triggerFlip);
      pauseBtn.addEventListener('click', onPause);
      canvas.addEventListener('webglcontextlost', onLost);

      var io = new IntersectionObserver(function (entries) {
        state.visible = entries.some(function (en) { return en.isIntersecting; });
      });
      io.observe(box);

      var mo = new MutationObserver(function () { readTheme(); });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'style', 'class'] });

      readTheme();
      syncChip();
      resize();
      state.clock = INTRO_SECONDS + 0.1;
      for (var warmI = 0; warmI < 6; warmI++) { render(1 / 60); }
      state.raf = requestAnimationFrame(tick);

      return function () {
        disposed = true;
        cancelAnimationFrame(state.raf);
        io.disconnect(); mo.disconnect();
        box.removeEventListener('pointermove', onMove);
        box.removeEventListener('pointerleave', onLeave);
        box.removeEventListener('pointerdown', onDown);
        maskBtn.removeEventListener('click', onMask);
        flipBtn.removeEventListener('click', triggerFlip);
        pauseBtn.removeEventListener('click', onPause);
        canvas.removeEventListener('webglcontextlost', onLost);
        if (!gl.isContextLost()) {
          state.cells.forEach(function (t) { deleteTarget(gl, t); });
          state.glows.forEach(function (t) { deleteTarget(gl, t); });
          [content, glowSrc, blur, display].forEach(function (p) { gl.deleteProgram(p.program); });
          gl.deleteBuffer(buf);
          gl.deleteVertexArray(vao);
        }
      };
    }
  };

  function mountCrtFallback(canvas, chip, maskBtn, flipBtn, pauseBtn, out) {
    var ctx = canvas.getContext('2d');
    if (chip) chip.textContent = 'FALLBACK · 2D';
    if (out) out('WebGL2 unavailable — rendering 2D phosphor fallback');
    var paused = false, raf = 0, t = 0;
    maskBtn.disabled = true; flipBtn.disabled = true;
    function draw() {
      if (!ctx) return;
      var r = canvas.parentElement.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(r.width));
      canvas.height = Math.max(1, Math.floor(r.height));
      var w = canvas.width, h = canvas.height;
      var cs = getComputedStyle(document.documentElement);
      var bg = cs.getPropertyValue('--bg').trim() || '#0a090d';
      var accent = cs.getPropertyValue('--accent').trim() || '#c755f7';
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = accent;
      for (var y = 0; y < h; y += 6) {
        var alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(y * 0.04 + t));
        ctx.globalAlpha = alpha;
        ctx.fillRect(0, y, w, 2);
      }
      ctx.globalAlpha = 1;
      if (!paused) t += 0.06;
      raf = requestAnimationFrame(draw);
    }
    var onPause = function () { paused = !paused; pauseBtn.textContent = paused ? 'Resume' : 'Pause'; };
    pauseBtn.addEventListener('click', onPause);
    draw();
    return function () { cancelAnimationFrame(raf); pauseBtn.removeEventListener('click', onPause); };
  }
})();

/* SerumUI — Holo Mosaic (WebGL2 port of React Bits HoloMosaic).
   Holographic foil mosaic tiles with spectral Bragg diffraction bands, 3D
   value-noise swirl, micro-glitter sparkles, hover tilt, click flip waves,
   and optional Bayer 4x4 dither / ASCII bitmap filters. Zero dependencies;
   themed dynamically from Serum CSS tokens. */
(function () {
  'use strict';

  window.V04_DEMOS = window.V04_DEMOS || {};

  var MAX_WAVES = 6;
  var MAX_RENDER_DIM = 2000;
  var TILE_PX = 48;
  var EYE = 1.15;
  var INTRO_SECONDS = 1.8;
  var WAVE_SECONDS = 4;

  var SPECTRUMS = [
    { label: 'Full', val: [400, 700, 0] },
    { label: 'Warm', val: [565, 700, 0] },
    { label: 'Cool', val: [405, 565, 0] },
    { label: 'Pearl', val: [420, 690, 0.55] }
  ];

  var FILTERS = [
    { label: 'None', val: 0 },
    { label: 'Dither', val: 1 },
    { label: 'ASCII', val: 2 }
  ];

  var VERTEX = '#version 300 es\n' +
    'void main() {\n' +
    '  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));\n' +
    '  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);\n' +
    '}';

  var FRAGMENT = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform vec2 uRes;\n' +
    'uniform float uPixel;\n' +
    'uniform float uTime;\n' +
    'uniform float uClock;\n' +
    'uniform float uTile;\n' +
    'uniform vec2 uRot;\n' +
    'uniform float uGap;\n' +
    'uniform float uRound;\n' +
    'uniform float uBevel;\n' +
    'uniform float uScatter;\n' +
    'uniform float uTilt;\n' +
    'uniform float uSwirl;\n' +
    'uniform float uRipple;\n' +
    'uniform float uBands;\n' +
    'uniform float uSoft;\n' +
    'uniform float uIntensity;\n' +
    'uniform float uSaturation;\n' +
    'uniform vec3 uSpectrum;\n' +
    'uniform float uGlitter;\n' +
    'uniform float uSheen;\n' +
    'uniform float uGrain;\n' +
    'uniform vec3 uColor;\n' +
    'uniform vec3 uMetal;\n' +
    'uniform vec2 uLight;\n' +
    'uniform vec4 uHover;\n' +
    'uniform vec4 uWaves[' + MAX_WAVES + '];\n' +
    'uniform vec4 uIntro;\n' +
    'uniform float uFade;\n' +
    'uniform float uOpacity;\n' +
    'uniform float uLightMode;\n' +
    'uniform float uSeed;\n' +
    'uniform float uFrame;\n' +
    'uniform float uFilter;\n' +
    'uniform float uFilterSize;\n' +
    'out vec4 outColor;\n' +
    'float h21(vec2 p) {\n' +
    '  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));\n' +
    '  q += dot(q, q.yzx + 33.33);\n' +
    '  return fract((q.x + q.y) * q.z);\n' +
    '}\n' +
    'float h31(vec3 p) {\n' +
    '  p = fract(p * vec3(0.1031, 0.1030, 0.0973));\n' +
    '  p += dot(p, p.yxz + 33.33);\n' +
    '  return fract((p.x + p.y) * p.z);\n' +
    '}\n' +
    'float vn3(vec3 p) {\n' +
    '  vec3 i = floor(p);\n' +
    '  vec3 f = fract(p);\n' +
    '  f = f * f * (3.0 - 2.0 * f);\n' +
    '  return mix(\n' +
    '    mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),\n' +
    '    mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y),\n' +
    '    f.z\n' +
    '  );\n' +
    '}\n' +
    'vec3 bump3y(vec3 x, vec3 yo) { return clamp(1.0 - x * x - yo, 0.0, 1.0); }\n' +
    'vec3 spectral(float w) {\n' +
    '  float x = clamp((w - 400.0) / 300.0, 0.0, 1.0);\n' +
    '  vec3 c1 = vec3(3.54585104, 2.93225262, 2.41593945);\n' +
    '  vec3 x1 = vec3(0.69549072, 0.49228336, 0.27699880);\n' +
    '  vec3 y1 = vec3(0.02312639, 0.15225084, 0.52607955);\n' +
    '  vec3 c2 = vec3(3.90307140, 3.21182957, 3.96587128);\n' +
    '  vec3 x2 = vec3(0.11748627, 0.86755042, 0.66077860);\n' +
    '  vec3 y2 = vec3(0.84897130, 0.88445281, 0.73949448);\n' +
    '  return bump3y(c1 * (x - x1), y1) + bump3y(c2 * (x - x2), y2);\n' +
    '}\n' +
    'vec3 band(float lam) {\n' +
    '  float window = smoothstep(380.0, 425.0, lam) * (1.0 - smoothstep(680.0, 780.0, lam));\n' +
    '  if (window <= 0.0) return vec3(0.0);\n' +
    '  return spectral(mix(uSpectrum.x, uSpectrum.y, clamp((lam - 380.0) / 400.0, 0.0, 1.0))) * window;\n' +
    '}\n' +
    'float boxDist(vec2 p, float b, float r, out vec2 grad) {\n' +
    '  vec2 q = abs(p) - b + r;\n' +
    '  vec2 m = max(q, 0.0);\n' +
    '  float outside = length(m);\n' +
    '  vec2 sg = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);\n' +
    '  grad = outside > 0.0 ? sg * m / outside : sg * (q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0));\n' +
    '  return outside + min(max(q.x, q.y), 0.0) - r;\n' +
    '}\n' +
    'vec4 shade(vec2 frag, float solid) {\n' +
    '  vec2 c = frag - 0.5 * uRes;\n' +
    '  vec2 s = c / uRes.y;\n' +
    '  vec2 g = vec2(uRot.x * c.x + uRot.y * c.y, uRot.x * c.y - uRot.y * c.x) / uTile;\n' +
    '  vec2 id = floor(g);\n' +
    '  vec2 f = g - id - 0.5;\n' +
    '  vec2 gc = (id + 0.5) * uTile;\n' +
    '  vec2 cell = vec2(uRot.x * gc.x - uRot.y * gc.y, uRot.y * gc.x + uRot.x * gc.y) / uRes.y;\n' +
    '  vec2 seed = vec2(uSeed * 17.13, uSeed * 31.71);\n' +
    '  float h1 = h21(id + seed);\n' +
    '  float h2 = h21(id + seed + 19.7);\n' +
    '  float h3 = h21(id + seed + 41.3);\n' +
    '  float flip = 0.0;\n' +
    '  float presence = 1.0;\n' +
    '  if (uIntro.w > 0.0) {\n' +
    '    float k = clamp((uIntro.z - length(cell - uIntro.xy) * 0.85 - h1 * 0.22) / 0.75, 0.0, 1.0);\n' +
    '    float e = k * k * k * (k * (k * 6.0 - 15.0) + 10.0);\n' +
    '    flip = (1.0 - e) * 1.5707963;\n' +
    '    presence = e;\n' +
    '  }\n' +
    '  for (int i = 0; i < ' + MAX_WAVES + '; i++) {\n' +
    '    vec4 w = uWaves[i];\n' +
    '    if (w.w <= 0.0) continue;\n' +
    '    float k = clamp(((uClock - w.z) * 0.95 - length(cell - w.xy)) / 0.2, 0.0, 1.0);\n' +
    '    flip += k * k * (3.0 - 2.0 * k) * 3.1415927;\n' +
    '  }\n' +
    '  float ca = cos(flip);\n' +
    '  float sa = sin(flip);\n' +
    '  float squash = max(abs(ca), 0.02);\n' +
    '  float half_ = 0.5 - 0.5 * uGap;\n' +
    '  vec2 grad;\n' +
    '  float d = boxDist(vec2(f.x / squash, f.y), half_, uRound * half_, grad);\n' +
    '  float aa = 1.2 / uTile;\n' +
    '  float aaD = mix(aa, aa / squash, abs(grad.x));\n' +
    '  float cover = mix((1.0 - smoothstep(-aaD, aaD, d)) * smoothstep(0.02, 0.08, abs(ca)), 1.0, solid);\n' +
    '  float alpha = cover * uOpacity;\n' +
    '  if (alpha <= 0.002) return vec4(0.0);\n' +
    '  float edge = smoothstep(-0.02 - 0.07 * uBevel, 0.0, d) * uBevel;\n' +
    '  float inner = smoothstep(0.0, -0.09, d);\n' +
    '  vec3 n = normalize(vec3((vec2(h2, h3) - 0.5) * (0.5 * uTilt) + grad * edge * 0.55, 1.0));\n' +
    '  n = vec3(n.x * ca + n.z * sa, n.y, abs(n.z * ca - n.x * sa));\n' +
    '  vec3 N = vec3(uRot.x * n.x - uRot.y * n.y, uRot.y * n.x + uRot.x * n.y, n.z);\n' +
    '  vec2 hv = cell - uHover.xy;\n' +
    '  float hw = exp(-dot(hv, hv) / (uHover.z * uHover.z)) * uHover.w;\n' +
    '  N = normalize(N + vec3(-hv / uHover.z * hw * 1.3, 0.0));\n' +
    '  float turn = abs(sin(flip));\n' +
    '  float t = uTime;\n' +
    '  float flow = vn3(vec3(s * (1.4 * uSwirl) + seed * 0.013, t * 0.05));\n' +
    '  vec2 rc = vec2(0.15 + 0.22 * sin(t * 0.07), -0.05 + 0.16 * cos(t * 0.053));\n' +
    '  float rip = sin(length(s - rc) * 26.0 - t * 1.2) * 0.5 + 0.5;\n' +
    '  float phi = 6.2831853 * mix(flow, h1, uScatter) + uRipple * 0.9 * rip;\n' +
    '  vec3 T = vec3(cos(phi), sin(phi), 0.0);\n' +
    '  T = normalize(T - dot(T, N) * N);\n' +
    '  vec3 V = normalize(vec3(-s, ' + EYE.toFixed(1) + '));\n' +
    '  vec3 L = normalize(vec3(uLight, 1.0));\n' +
    '  float D = 1450.0 * uBands;\n' +
    '  vec3 sh = vec3(0.0);\n' +
    '  for (int k = 0; k < 3; k++) {\n' +
    '    float a = float(k) * 2.39996 + 0.7;\n' +
    '    vec3 Lk = normalize(vec3(uLight + vec2(cos(a), sin(a)) * sqrt((float(k) + 0.5) / 3.0) * uSoft, 1.0));\n' +
    '    float x = abs(dot(Lk + V, T)) * D;\n' +
    '    sh += band(x) + 0.6 * band(x * 0.5);\n' +
    '  }\n' +
    '  sh *= presence * (0.62 + 0.38 * inner) / 3.0;\n' +
    '  float lum = dot(sh, vec3(0.2126, 0.7152, 0.0722));\n' +
    '  sh = mix(vec3(lum), sh, uSaturation);\n' +
    '  sh = mix(sh, vec3(lum * 1.15 + 0.08 * presence), uSpectrum.z * 0.6);\n' +
    '  vec3 H = normalize(L + V);\n' +
    '  float ndh = max(dot(N, H), 0.0);\n' +
    '  float wide = pow(ndh, 34.0);\n' +
    '  float tight = pow(ndh, 700.0);\n' +
    '  vec2 spot = uLight * ' + EYE.toFixed(1) + ';\n' +
    '  float pool = pow(max(1.0 - length(s - spot) * 2.1, 0.0), 2.5) * uSheen;\n' +
    '  float spark = 0.0;\n' +
    '  vec3 sparkColor = vec3(1.0);\n' +
    '  if (uGlitter > 0.0) {\n' +
    '    vec2 gq = frag / (uPixel * 6.0);\n' +
    '    vec2 gid = floor(gq) + seed;\n' +
    '    float gh = h21(gid + 3.7);\n' +
    '    if (gh < 0.05 + 0.25 * uGlitter) {\n' +
    '      vec2 off = vec2(h21(gid + 1.3), h21(gid + 5.9)) - 0.5;\n' +
    '      float r = length(fract(gq) - 0.5 - off * 0.45);\n' +
    '      vec3 gn = normalize(vec3((vec2(h21(gid + 9.1), h21(gid + 2.2)) - 0.5) * 0.7 + N.xy, 1.0));\n' +
    '      float twinkle = 0.55 + 0.45 * sin(t * (2.0 + 5.0 * gh) + gh * 70.0);\n' +
    '      spark = smoothstep(0.991, 0.9995, dot(gn, H)) * (1.0 - smoothstep(0.07, 0.24, r)) * twinkle * presence * uGlitter;\n' +
    '      sparkColor = spectral(420.0 + 260.0 * h21(gid + 7.7));\n' +
    '    }\n' +
    '  }\n' +
    '  float grainNoise = h31(vec3(floor(frag / uPixel), uFrame)) - 0.5;\n' +
    '  vec3 col;\n' +
    '  if (uLightMode > 0.5) {\n' +
    '    float ink = max(max(sh.r, sh.g), sh.b) * uIntensity;\n' +
    '    float top = max(max(sh.r, sh.g), sh.b);\n' +
    '    vec3 hue = sh / max(top, 1e-3);\n' +
    '    float chroma = (top - min(min(sh.r, sh.g), sh.b)) / max(top, 1e-3);\n' +
    '    hue = clamp(mix(vec3(dot(hue, vec3(0.2126, 0.7152, 0.0722))), hue, 1.35) * 0.92, 0.0, 1.0);\n' +
    '    hue = mix(uMetal * 0.85, hue, smoothstep(0.08, 0.45, chroma));\n' +
    '    float density = 0.86 * smoothstep(0.0, 0.85, ink);\n' +
    '    vec3 paper = uColor * (1.0 - 0.035 * (1.0 - wide) - 0.05 * edge) + uMetal * (0.08 * tight);\n' +
    '    col = mix(paper, hue * mix(vec3(1.0), uColor, 0.15), density);\n' +
    '    col = mix(col, sparkColor * 0.9, min(spark * 1.4, 0.9));\n' +
    '    col -= abs(grainNoise) * uGrain * 0.35 * clamp(density * 1.6 + spark, 0.0, 1.0);\n' +
    '    col = mix(col, uColor, 0.12 * (1.0 - wide) * (1.0 - density) * pool);\n' +
    '  } else {\n' +
    '    vec3 base = uColor + vec3(0.018, 0.018, 0.024);\n' +
    '    col = base + uMetal * (0.025 + 0.07 * wide + 1.1 * tight + 0.2 * pool + 0.55 * turn * turn) * (0.75 + 0.25 * inner);\n' +
    '    col += sh * (1.65 * uIntensity);\n' +
    '    col += mix(sparkColor, vec3(1.0), 0.45) * spark * 2.4;\n' +
    '    col = col * (1.0 + col / 5.0) / (1.0 + col * 0.55);\n' +
    '    col += grainNoise * uGrain * 0.24;\n' +
    '  }\n' +
    '  col = clamp(col, 0.0, 1.0);\n' +
    '  return vec4(col * alpha, alpha);\n' +
    '}\n' +
    'float bayer(vec2 p) {\n' +
    '  int i = int(mod(p.x, 4.0)) + int(mod(p.y, 4.0)) * 4;\n' +
    '  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);\n' +
    '  return (float(m[i]) + 0.5) / 16.0;\n' +
    '}\n' +
    'float glyph(float level, vec2 uv) {\n' +
    '  int codes[8] = int[8](0, 4194304, 131200, 14336, 459200, 145536, 703136, 11512810);\n' +
    '  vec2 g = floor(uv * 7.0) - 1.0;\n' +
    '  if (g.x < 0.0 || g.y < 0.0 || g.x > 4.0 || g.y > 4.0) return 0.0;\n' +
    '  int code = codes[int(clamp(level * 8.0, 0.0, 7.0))];\n' +
    '  return float((code >> (int(g.x) + 5 * int(4.0 - g.y))) & 1);\n' +
    '}\n' +
    'void main() {\n' +
    '  vec2 frag = gl_FragCoord.xy;\n' +
    '  if (uFilter > 1.5) {\n' +
    '    float size = max(4.0, floor(uPixel * 10.0 * uFilterSize + 0.5));\n' +
    '    vec2 cellId = floor(frag / size);\n' +
    '    vec4 sampled = shade((cellId + 0.5) * size, 1.0);\n' +
    '    if (sampled.a <= 0.002) { outColor = vec4(0.0); return; }\n' +
    '    vec3 col = sampled.rgb / sampled.a;\n' +
    '    float ink = pow(clamp(length(col - uColor) * 1.25, 0.0, 1.0), 0.85);\n' +
    '    float on = glyph(ink, (frag - cellId * size) / size);\n' +
    '    float top = max(max(col.r, col.g), col.b);\n' +
    '    vec3 tone = uLightMode > 0.5 ? col * 0.82 : mix(col, col / max(top, 0.25), 0.4);\n' +
    '    float alpha = on * sampled.a;\n' +
    '    outColor = vec4(clamp(tone, 0.0, 1.0) * alpha, alpha);\n' +
    '  } else if (uFilter > 0.5) {\n' +
    '    float size = max(1.0, floor(uPixel * 2.0 * uFilterSize + 0.5));\n' +
    '    vec2 cellId = floor(frag / size);\n' +
    '    vec4 sampled = shade((cellId + 0.5) * size, 0.0);\n' +
    '    float threshold = bayer(cellId);\n' +
    '    float alpha = sampled.a >= 0.999 ? 1.0 : step(threshold, sampled.a);\n' +
    '    if (alpha <= 0.0) { outColor = vec4(0.0); return; }\n' +
    '    vec3 col = sampled.rgb / max(sampled.a, 1e-3);\n' +
    '    vec3 levels = clamp(uColor + floor((col - uColor) * 4.0 + threshold) / 4.0, 0.0, 1.0);\n' +
    '    outColor = vec4(levels * alpha, alpha);\n' +
    '  } else {\n' +
    '    outColor = shade(frag, 0.0);\n' +
    '  }\n' +
    '}';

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

  function link(gl) {
    var vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    var fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }
    var p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      gl.deleteProgram(p);
      return null;
    }
    var u = {};
    var n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) {
      var info = gl.getActiveUniform(p, i);
      if (info) u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, info.name);
    }
    return { program: p, uniforms: u };
  }

  window.V04_DEMOS.holo_mosaic = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" id="v7HmBox">' +
            '<canvas id="v7HmCanvas" aria-label="Holo mosaic WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Holo Mosaic · WebGL2</span>' +
              '<span class="v7-chip" id="v7HmChip">FULL · CLEAN</span>' +
            '</div>' +
          '</div>' +
          '<div class="v7-note">Hover to tilt foil facets · Click anywhere to launch a tile flip wave</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">SPECTRAL DIFFRACTION · FOIL</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" id="v7HmSpec">Spectrum: Full</button>' +
          '<button type="button" class="v7-btn" id="v7HmFilter">Filter: None</button>' +
          '<button type="button" class="v7-btn" id="v7HmPause">Pause</button>' +
        '</div>' +
        '<div class="v7-out" data-out>full spectrum · hover for specular sheen · click to flip tiles</div>' +
      '</div>';
    },

    mount: function (root, out) {
      var box = root.querySelector('#v7HmBox');
      var canvas = root.querySelector('#v7HmCanvas');
      var chip = root.querySelector('#v7HmChip');
      var specBtn = root.querySelector('#v7HmSpec');
      var filterBtn = root.querySelector('#v7HmFilter');
      var pauseBtn = root.querySelector('#v7HmPause');
      if (!box || !canvas) return null;

      var specIdx = 0;
      var filterIdx = 0;
      var paused = false;
      var disposed = false;

      var gl = canvas.getContext('webgl2', {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'default'
      });

      var surface = gl ? link(gl) : null;
      if (!gl || !surface) {
        return mountHoloFallback(canvas, chip, specBtn, filterBtn, pauseBtn, out);
      }

      var vao = gl.createVertexArray();
      var probe = makeProbe();
      var theme = { color: [0.07, 0.06, 0.09], metal: [0.91, 0.92, 0.95], light: 0 };

      function syncChip() {
        if (!chip) return;
        var flt = filterIdx === 0 ? 'CLEAN' : FILTERS[filterIdx].label.toUpperCase();
        chip.textContent = SPECTRUMS[specIdx].label.toUpperCase() + ' · ' + flt;
      }

      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var bg = parseColor(probe, cs.getPropertyValue('--bg'), [0.07, 0.06, 0.09]);
        var text = parseColor(probe, cs.getPropertyValue('--text'), [0.91, 0.92, 0.95]);
        var accent = parseColor(probe, cs.getPropertyValue('--accent'), [0.7, 0.5, 1.0]);
        theme.color = bg;
        // Tint foil highlight lightly with active Serum accent.
        theme.metal = [
          text[0] * 0.8 + accent[0] * 0.2,
          text[1] * 0.8 + accent[1] * 0.2,
          text[2] * 0.8 + accent[2] * 0.2
        ];
        theme.light = (0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2]) > 0.52 ? 1 : 0;
      }

      var waveData = new Float32Array(MAX_WAVES * 4);
      var state = {
        time: 17.4,
        clock: 0,
        frame: 0,
        intro: INTRO_SECONDS,
        width: 1,
        height: 1,
        ratio: 1,
        pointer: { x: 0, y: 0, inside: false },
        light: { x: 0, y: 0, vx: 0, vy: 0, placed: false },
        hover: { x: 0, y: 0, vx: 0, vy: 0, presence: 0, placed: false },
        follow: 0,
        waves: []
      };

      var raf = 0, last = 0, visible = true, lost = false;

      function aspect() { return state.width / Math.max(state.height, 1); }
      function wander() {
        var t = state.time;
        return { x: 0.46 * aspect() * Math.cos(t * 0.29 + 0.4), y: 0.36 * Math.sin(t * 0.41 + 1.1) };
      }
      function toSurface(px, py) {
        return { x: (px - state.width / 2) / state.height, y: (state.height / 2 - py) / state.height };
      }
      function spring(body, target, k, d, dt) {
        body.vx += (k * (target.x - body.x) - d * body.vx) * dt;
        body.vy += (k * (target.y - body.y) - d * body.vy) * dt;
        body.x += body.vx * dt;
        body.y += body.vy * dt;
      }

      function render() {
        if (lost || disposed) return;
        var u = surface.uniforms;
        var sp = SPECTRUMS[specIdx].val;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.disable(gl.BLEND);
        gl.useProgram(surface.program);
        gl.bindVertexArray(vao);
        waveData.fill(0);
        for (var i = 0; i < state.waves.length; i++) {
          waveData[i * 4] = state.waves[i].x;
          waveData[i * 4 + 1] = state.waves[i].y;
          waveData[i * 4 + 2] = state.waves[i].start;
          waveData[i * 4 + 3] = 1;
        }
        gl.uniform2f(u.uRes, canvas.width, canvas.height);
        gl.uniform1f(u.uPixel, state.ratio);
        gl.uniform1f(u.uTime, state.time);
        gl.uniform1f(u.uClock, state.clock);
        gl.uniform1f(u.uTile, TILE_PX * state.ratio);
        gl.uniform2f(u.uRot, 1, 0);
        gl.uniform1f(u.uGap, 0.08);
        gl.uniform1f(u.uRound, 0.16);
        gl.uniform1f(u.uBevel, 0.36);
        gl.uniform1f(u.uScatter, 0.3);
        gl.uniform1f(u.uTilt, 0.36);
        gl.uniform1f(u.uSwirl, 1.0);
        gl.uniform1f(u.uRipple, 0.65);
        gl.uniform1f(u.uBands, 1.3);
        gl.uniform1f(u.uSoft, 0.12);
        gl.uniform1f(u.uIntensity, 1.28);
        gl.uniform1f(u.uSaturation, specIdx === 3 ? 0.35 : 0.78);
        gl.uniform3f(u.uSpectrum, sp[0], sp[1], sp[2]);
        gl.uniform1f(u.uGlitter, 0.85);
        gl.uniform1f(u.uSheen, 0.82);
        gl.uniform1f(u.uGrain, 0.07);
        gl.uniform3f(u.uColor, theme.color[0], theme.color[1], theme.color[2]);
        gl.uniform3f(u.uMetal, theme.metal[0], theme.metal[1], theme.metal[2]);
        gl.uniform2f(u.uLight, state.light.x / EYE, state.light.y / EYE);
        gl.uniform4f(u.uHover, state.hover.x, state.hover.y, 0.25, 0.8 * state.hover.presence);
        gl.uniform4fv(u.uWaves, waveData);
        gl.uniform4f(u.uIntro, 0, 0, state.intro, state.intro < INTRO_SECONDS ? 1 : 0);
        gl.uniform1f(u.uFade, 0);
        gl.uniform1f(u.uOpacity, 1);
        gl.uniform1f(u.uLightMode, theme.light);
        gl.uniform1f(u.uSeed, 0.618);
        gl.uniform1f(u.uFrame, state.frame % 613);
        gl.uniform1f(u.uFilter, FILTERS[filterIdx].val);
        gl.uniform1f(u.uFilterSize, 1.0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindVertexArray(null);
      }

      function resize() {
        var w = Math.max(1, box.clientWidth);
        var h = Math.max(1, box.clientHeight);
        var base = Math.min(window.devicePixelRatio || 1, 2);
        var longest = Math.max(w, h) * base;
        var ratio = longest > MAX_RENDER_DIM ? (base * MAX_RENDER_DIM) / longest : base;
        var pw = Math.max(1, Math.round(w * ratio));
        var ph = Math.max(1, Math.round(h * ratio));
        if (canvas.width !== pw || canvas.height !== ph) {
          canvas.width = pw; canvas.height = ph;
        }
        state.width = w; state.height = h; state.ratio = ph / h;
        if (!state.light.placed) {
          var home = wander();
          state.light.x = home.x; state.light.y = home.y; state.light.placed = true;
        }
        render();
      }

      function frame(now) {
        raf = 0;
        if (disposed || !visible || document.hidden || lost) return;
        var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
        last = now;
        if (!paused) {
          state.frame += 1;
          state.clock += dt;
          state.intro += dt;
          state.time += dt * 0.52;
          state.waves = state.waves.filter(function (w) { return state.clock - w.start < WAVE_SECONDS; });
        } else if (state.intro < INTRO_SECONDS) {
          state.intro = INTRO_SECONDS;
        }
        var active = state.pointer.inside;
        var target = active ? toSurface(state.pointer.x, state.pointer.y) : null;
        state.follow += ((active ? 1 : 0) - state.follow) * (1 - Math.exp(-dt / (active ? 0.45 : 1.2)));
        var home = wander();
        var goal = target ? { x: home.x + (target.x - home.x) * state.follow, y: home.y + (target.y - home.y) * state.follow } : home;
        if (dt > 0) spring(state.light, goal, 38, 11, dt);
        if (target) {
          if (!state.hover.placed) {
            state.hover.x = target.x; state.hover.y = target.y;
            state.hover.vx = 0; state.hover.vy = 0; state.hover.placed = true;
          }
          if (dt > 0) spring(state.hover, target, 90, 18, dt);
        }
        var hoverGoal = target ? 1 : 0;
        state.hover.presence += (hoverGoal - state.hover.presence) * (1 - Math.exp(-dt / (hoverGoal > state.hover.presence ? 0.3 : 0.6)));
        if (!target && state.hover.presence < 0.001) state.hover.placed = false;

        render();
        var settling = Math.abs(hoverGoal - state.hover.presence) > 0.002 ||
          Math.hypot(state.light.vx, state.light.vy) > 0.0005 ||
          Math.hypot(state.hover.vx, state.hover.vy) > 0.0005;
        if (!paused || state.intro < INTRO_SECONDS || state.waves.length > 0 || settling) {
          raf = requestAnimationFrame(frame);
        } else {
          last = 0;
        }
      }

      function wake() {
        if (!raf && !disposed && visible && !document.hidden && !lost) {
          raf = requestAnimationFrame(frame);
        }
      }

      function onMove(e) {
        var r = box.getBoundingClientRect();
        state.pointer.x = e.clientX - r.left;
        state.pointer.y = e.clientY - r.top;
        state.pointer.inside = true;
        wake();
      }
      function onLeave() { state.pointer.inside = false; wake(); }
      function onDown(e) {
        var r = box.getBoundingClientRect();
        var pt = toSurface(e.clientX - r.left, e.clientY - r.top);
        state.waves.push({ x: pt.x, y: pt.y, start: state.clock });
        while (state.waves.length > MAX_WAVES) state.waves.shift();
        if (paused) paused = false, pauseBtn.textContent = 'Pause', pauseBtn.classList.remove('on');
        if (out) out('flip wave launched · ' + SPECTRUMS[specIdx].label.toLowerCase() + ' spectrum');
        wake();
      }

      function onSpec() {
        specIdx = (specIdx + 1) % SPECTRUMS.length;
        specBtn.textContent = 'Spectrum: ' + SPECTRUMS[specIdx].label;
        syncChip(); render();
        if (out) out('spectrum: ' + SPECTRUMS[specIdx].label.toLowerCase());
      }

      function onFilter() {
        filterIdx = (filterIdx + 1) % FILTERS.length;
        filterBtn.textContent = 'Filter: ' + FILTERS[filterIdx].label;
        syncChip(); render();
        if (out) out('filter: ' + FILTERS[filterIdx].label.toLowerCase());
      }

      function onPause() {
        paused = !paused;
        pauseBtn.textContent = paused ? 'Resume' : 'Pause';
        pauseBtn.classList.toggle('on', paused);
        if (out) out(paused ? 'paused · hover sheen remains active' : 'running · spectral diffraction active');
        wake();
      }

      function onVis() { last = 0; wake(); }
      function onLost(e) { e.preventDefault(); lost = true; cancelAnimationFrame(raf); raf = 0; }

      box.addEventListener('pointermove', onMove, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      box.addEventListener('pointerdown', onDown, { passive: true });
      specBtn.addEventListener('click', onSpec);
      filterBtn.addEventListener('click', onFilter);
      pauseBtn.addEventListener('click', onPause);
      document.addEventListener('visibilitychange', onVis);
      canvas.addEventListener('webglcontextlost', onLost);

      var ro = new ResizeObserver(resize);
      ro.observe(box);
      var io = new IntersectionObserver(function (entries) {
        visible = entries.some(function (en) { return en.isIntersecting; });
        if (visible) { last = 0; wake(); }
      });
      io.observe(box);
      var mo = new MutationObserver(function () { readTheme(); render(); });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'style', 'class'] });

      readTheme();
      syncChip();
      resize();
      render();
      wake();

      return function () {
        disposed = true;
        cancelAnimationFrame(raf);
        ro.disconnect(); io.disconnect(); mo.disconnect();
        box.removeEventListener('pointermove', onMove);
        box.removeEventListener('pointerleave', onLeave);
        box.removeEventListener('pointerdown', onDown);
        specBtn.removeEventListener('click', onSpec);
        filterBtn.removeEventListener('click', onFilter);
        pauseBtn.removeEventListener('click', onPause);
        document.removeEventListener('visibilitychange', onVis);
        canvas.removeEventListener('webglcontextlost', onLost);
        if (!gl.isContextLost()) {
          gl.deleteVertexArray(vao);
          gl.deleteProgram(surface.program);
        }
      };
    }
  };

  function mountHoloFallback(canvas, chip, specBtn, filterBtn, pauseBtn, out) {
    var ctx = canvas.getContext('2d');
    if (chip) chip.textContent = 'FALLBACK · 2D';
    if (out) out('WebGL2 unavailable — rendering 2D holographic fallback');
    var paused = false, raf = 0, t = 0;
    specBtn.disabled = true; filterBtn.disabled = true;
    function draw() {
      if (!ctx) return;
      var r = canvas.parentElement.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(r.width));
      canvas.height = Math.max(1, Math.floor(r.height));
      var w = canvas.width, h = canvas.height;
      ctx.fillStyle = '#0c0b10';
      ctx.fillRect(0, 0, w, h);
      var size = 40;
      for (var y = 0; y < h; y += size) {
        for (var x = 0; x < w; x += size) {
          var hue = ((x + y) * 0.5 + t * 40) % 360;
          ctx.fillStyle = 'hsl(' + hue + ',70%,55%)';
          ctx.fillRect(x + 2, y + 2, size - 4, size - 4);
        }
      }
      if (!paused) t += 0.03;
      raf = requestAnimationFrame(draw);
    }
    var onPause = function () { paused = !paused; pauseBtn.textContent = paused ? 'Resume' : 'Pause'; };
    pauseBtn.addEventListener('click', onPause);
    draw();
    return function () { cancelAnimationFrame(raf); pauseBtn.removeEventListener('click', onPause); };
  }
})();

/* SerumUI — Round 08 WebGL2 demo: Acid Squares
 * Adapted from React Bits (AcidSquares) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var MAX_RIPPLES = 8;
  var MESH = { low: 150, medium: 210, high: 280 };
  var AREA = [-42, -76, 84, 94];
  var MAX_RENDER_DIM = 2400;
  var REVEAL_REACH = 19;
  var ORIGIN = [0, -3];
  var HOVER_EFFECTS = { press: 1, lift: -1, none: 0 };
  var HOVER_ORDER = ['press', 'lift', 'none'];
  var LIGHTING = {
    split: [[7, 4.2, -4, 4, 4], [-8, 3.6, 3, 4, 4]],
    backlit: [[6, 1.6, -15, 5, 3], [-7, 1.4, -13, 5, 3]],
    overhead: [[3, 7.5, -4, 3, 3], [-3, 7, -1, 3, 3]]
  };
  var DEG = Math.PI / 180;

  var FIELD = `
uniform vec4 uRipples[${MAX_RIPPLES}];
uniform vec4 uWave;
uniform float uSquare;
uniform float uClock;
uniform vec4 uSwell;
uniform vec4 uHover;
uniform vec4 uIntro;

float reachOf(vec2 delta, out vec2 grad) {
  vec2 a = abs(delta);
  vec2 dir = vec2(delta.x < 0.0 ? -1.0 : 1.0, delta.y < 0.0 ? -1.0 : 1.0);
  float round_ = length(delta);
  vec2 roundGrad = delta / max(round_, 1e-4);
  float m = max(max(a.x, a.y), 1e-4);
  vec2 k = a / m;
  vec2 k3 = k * k * k;
  float sum = dot(k3, k);
  float root = sqrt(sqrt(sum));
  float square = m * root;
  vec2 squareGrad = dir * k3 / (root * root * root);
  float d = mix(round_, square, uSquare);
  vec2 g = mix(roundGrad, squareGrad, uSquare);
  float soft = sqrt(d * d + 0.36);
  grad = g * d / soft;
  return soft - 0.6;
}

vec3 field(vec2 p) {
  float t = uSwell.w;
  float f = uSwell.y;
  vec2 k1 = vec2(0.19, 0.11) * f;
  vec2 k2 = vec2(-0.09, 0.23) * f;
  vec2 k3 = vec2(0.29, -0.17) * f;
  float a1 = dot(p, k1) + t * 0.55;
  float a2 = dot(p, k2) - t * 0.42 + 1.3;
  float a3 = dot(p, k3) + t * 0.74 + 2.1;
  float h = 0.55 * sin(a1) + 0.4 * sin(a2) + 0.22 * sin(a3);
  vec2 g = 0.55 * cos(a1) * k1 + 0.4 * cos(a2) * k2 + 0.22 * cos(a3) * k3;
  h *= uSwell.x;
  g *= uSwell.x;
  vec2 dg;
  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    vec4 r = uRipples[i];
    if (r.w <= 0.0) continue;
    float age = uClock - r.z;
    if (age <= 0.0) continue;
    float d = reachOf(p - r.xy, dg);
    float radius = age * uWave.y;
    float x = (d - radius) / uWave.z;
    float life = clamp(1.0 - radius / uWave.w, 0.0, 1.0);
    float strength = r.w * uWave.x * life * life * smoothstep(0.0, 1.5, radius);
    float bump = exp(-x * x);
    h += bump * strength;
    g += -2.0 * x * bump * strength / uWave.z * dg;
  }
  if (uIntro.w > 0.0) {
    float d = reachOf(p - uIntro.xy, dg);
    float x = (d - uIntro.z) / 2.2;
    float bump = exp(-x * x) * uIntro.w;
    h += bump;
    g += -2.0 * x * bump / 2.2 * dg;
  }
  vec2 hd = p - uHover.xy;
  float hr = max(uHover.z, 1e-3);
  float hover = exp(-dot(hd, hd) / (hr * hr)) * uHover.w;
  h -= hover;
  g += 2.0 * hd / (hr * hr) * hover;
  return vec3(h, g);
}
`;

  var VERTEX = `#version 300 es
precision highp float;
${FIELD}
layout(location = 0) in vec2 aGrid;
uniform mat4 uViewProj;
uniform vec4 uArea;
out vec2 vGround;
out vec3 vWorld;
void main() {
  vec2 ground = uArea.xy + aGrid * uArea.zw;
  vec3 f = field(ground);
  vWorld = vec3(ground.x, f.x, ground.y);
  vGround = ground;
  gl_Position = uViewProj * vec4(vWorld, 1.0);
}`;

  var FRAGMENT = `#version 300 es
precision highp float;
${FIELD}
uniform vec3 uEye;
uniform vec3 uColor;
uniform vec3 uAccent;
uniform vec3 uSecond;
uniform vec3 uLightA;
uniform vec3 uLightB;
uniform float uTile;
uniform float uAngle;
uniform float uGap;
uniform float uRound;
uniform float uSoftness;
uniform float uBulge;
uniform float uGloss;
uniform vec2 uRange;
uniform float uBrightness;
uniform float uGrain;
uniform float uGrainScale;
uniform float uLightMode;
uniform float uOpacity;
uniform vec4 uReveal;
uniform vec2 uView;
uniform float uFade;
uniform float uFrame;
in vec2 vGround;
in vec3 vWorld;
out vec4 outColor;

float smoother(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

float hash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

void main() {
  vec3 f = field(vGround);
  vec3 n0 = normalize(vec3(-f.y, 1.0, -f.z));
  vec3 tx = normalize(vec3(1.0, f.y, 0.0));
  vec3 tz = normalize(cross(tx, n0));
  tx = normalize(cross(n0, tz));

  float c = cos(uAngle);
  float s = sin(uAngle);
  mat2 toTile = mat2(c, -s, s, c);
  vec2 q = toTile * vGround / uTile;
  vec2 cell = floor(q);
  vec2 local = q - cell - 0.5;
  float footprint = max(length(fwidth(q)), 1e-5);

  float on = 1.0;
  if (uReveal.w < 1.0) {
    vec2 centre = transpose(toTile) * (cell + 0.5) * uTile;
    vec2 dg;
    float d = reachOf(centre - uReveal.xy, dg);
    float delay = hash(vec3(cell, 7.0)) * 1.1;
    on = max(smoother((uReveal.z - d - delay) / 1.6), uReveal.w);
  }

  float half_ = (0.5 - uGap * 0.5) * mix(0.62, 1.0, on);
  float radius = min(uRound * half_, half_);
  vec2 dd = abs(local) - (half_ - radius);
  float d = length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0) - radius;
  vec2 outward = dd.x > 0.0 || dd.y > 0.0 ? normalize(max(dd, 0.0) * sign(local)) : (dd.x > dd.y ? vec2(sign(local.x), 0.0) : vec2(0.0, sign(local.y)));

  float bevelWidth = max(mix(0.04, 0.42, uSoftness) * half_, footprint * 1.5);
  float edge = clamp((d + bevelWidth) / bevelWidth, 0.0, 1.0);
  float dome = uBulge * 0.5 * length(local) / max(half_, 1e-3);
  float theta = edge * edge * mix(0.7, 1.35, uSoftness) + dome;
  vec2 outwardGround = transpose(toTile) * outward;
  vec2 domeGround = transpose(toTile) * (local / max(length(local), 1e-4));
  vec3 bend = normalize(tx * mix(domeGround.x, outwardGround.x, edge) + tz * mix(domeGround.y, outwardGround.y, edge));
  float crowd = smoothstep(0.08, 0.3, footprint);
  theta *= 1.0 - crowd;
  vec3 n = normalize(n0 * cos(theta) + bend * sin(theta));

  float inside = 1.0 - smoothstep(-footprint * 0.75, footprint * 0.75, d);
  float area = (2.0 * half_) * (2.0 * half_) - (4.0 - 3.14159) * radius * radius;
  inside = mix(inside, area, crowd) * on;

  vec3 toEye = uEye - vWorld;
  float dist = length(toEye);
  vec3 v = toEye / dist;
  vec3 la = uLightA - vWorld;
  vec3 lb = uLightB - vWorld;
  float da = length(la);
  float db = length(lb);
  la /= da;
  lb /= db;
  float fa = 1.0 / (1.0 + da * da * 0.02);
  float fb = 1.0 / (1.0 + db * db * 0.02);

  float ndv = clamp(dot(n, v), 0.0, 1.0);
  float fresnel = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
  vec3 ha = normalize(la + v);
  vec3 hb = normalize(lb + v);
  float shine = mix(10.0, 90.0, uGloss);
  float norm = (shine + 8.0) / 60.0;
  float specA = pow(max(dot(n, ha), 0.0), shine) * norm;
  float specB = pow(max(dot(n, hb), 0.0), shine) * norm;
  float sheenA = pow(max(dot(n, ha), 0.0), 8.0);
  float sheenB = pow(max(dot(n, hb), 0.0), 8.0);
  float diffA = max(dot(n, la), 0.0);
  float diffB = max(dot(n, lb), 0.0);
  vec3 r = reflect(-v, n);
  float rim = exp((dot(r, normalize(vec3(0.15, 0.55, -1.0))) - 1.0) * 6.0);
  float occlusion = mix(1.0, 0.35, edge * edge);
  float edgeLight = edge * edge;

  vec3 color;
  float alpha;
  if (uLightMode > 0.5) {
    float luma = dot(uColor, vec3(0.299, 0.587, 0.114));
    vec3 body = mix(vec3(luma), uColor, 0.5) * 0.96;
    vec3 keyDir = normalize(vec3(-0.35, 0.85, 0.45));
    float shade = clamp(dot(n, keyDir) * 0.6 + 0.5, 0.0, 1.0);
    float wa = clamp(diffA * fa * 9.0, 0.0, 1.0);
    float wb = clamp(diffB * fb * 9.0, 0.0, 1.0);
    vec3 hue = (uAccent * wa + uSecond * wb) / max(wa + wb, 1e-3);
    vec3 lit = body * mix(vec3(1.0), hue, clamp(wa + wb, 0.0, 1.0) * 0.42) * mix(0.7, 1.05, shade);
    lit += vec3(1.0) * (specA * fa + specB * fb) * 2.4 * uGloss;
    lit *= mix(1.0, 0.8, edgeLight * (1.0 - crowd));
    color = lit;
    alpha = inside;
  } else {
    float luma = dot(uColor, vec3(0.299, 0.587, 0.114));
    vec3 body = mix(vec3(luma), uColor, 0.35) + vec3(0.02);
    vec3 lit = body * 0.25;
    lit += body * (uAccent * diffA * fa + uSecond * diffB * fb) * 14.0;
    lit += uAccent * (specA * (0.55 + 1.6 * edgeLight) + sheenA * 0.3) * fa * 9.0 * uGloss;
    lit += uSecond * (specB * (0.55 + 1.6 * edgeLight) + sheenB * 0.3) * fb * 9.0 * uGloss;
    lit += mix(uSecond, vec3(1.0), 0.4) * rim * fresnel * 0.35 * uGloss;
    lit *= occlusion;
    color = lit * inside;
    alpha = inside;
  }

  float fade = 1.0 - smoother((dist - uRange.x) / max(uRange.y - uRange.x, 1e-3));
  alpha *= fade * uOpacity;
  color *= uBrightness;
  if (uLightMode < 0.5) color = 1.0 - exp(-color * 1.1);

  vec2 grainCell = floor(gl_FragCoord.xy / uGrainScale);
  float grain = hash(vec3(grainCell, uFrame)) + hash(vec3(grainCell + 17.0, uFrame + 3.0)) - 1.0;
  float lum = dot(color, vec3(0.299, 0.587, 0.114));
  color += grain * uGrain * (uLightMode > 0.5 ? 0.6 : 0.25 + 0.75 * sqrt(clamp(lum, 0.0, 1.0)));
  color = clamp(color, 0.0, 1.0);

  vec2 uv = gl_FragCoord.xy / uView;
  float edgeFade = max(uFade * 0.5, 1e-4);
  float mask = uFade > 0.0 ? smoother(uv.x / edgeFade) * smoother((1.0 - uv.x) / edgeFade) * smoother(uv.y / edgeFade) * smoother((1.0 - uv.y) / edgeFade) : 1.0;
  alpha *= mask;
  outColor = vec4(color * alpha, alpha);
}`;

  var UNIFORMS = [
    'uRipples', 'uWave', 'uSquare', 'uClock', 'uSwell', 'uHover', 'uIntro',
    'uViewProj', 'uArea', 'uEye', 'uColor', 'uAccent', 'uSecond', 'uLightA', 'uLightB',
    'uTile', 'uAngle', 'uGap', 'uRound', 'uSoftness', 'uBulge', 'uGloss', 'uRange',
    'uBrightness', 'uGrain', 'uGrainScale', 'uLightMode', 'uOpacity', 'uReveal',
    'uView', 'uFade', 'uFrame'
  ];

  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
  function ease(x) { var t = clamp(x, 0, 1); return 1 - (1 - t) * (1 - t) * (1 - t); }
  function glide(x) { var t = clamp(x, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }
  function smoothstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  function mix3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  function compile(gl, type, source) {
    var shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  }

  function link(gl, vertexSource, fragmentSource) {
    var vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
    var fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
    var program = gl.createProgram();
    if (!vertex || !fragment || !program) {
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
      if (program) gl.deleteProgram(program);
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
    for (var i = 0; i < UNIFORMS.length; i++) uniforms[UNIFORMS[i]] = gl.getUniformLocation(program, UNIFORMS[i]);
    return { program: program, uniforms: uniforms };
  }

  function perspective(fov, aspect, near, far) {
    var f = 1 / Math.tan(fov / 2);
    var nf = 1 / (near - far);
    return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
  }

  function lookAt(eye, target) {
    var zx = eye[0] - target[0];
    var zy = eye[1] - target[1];
    var zz = eye[2] - target[2];
    var len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;
    var xx = zz;
    var xz = -zx;
    len = Math.hypot(xx, xz) || 1;
    xx /= len; xz /= len;
    var yx = zy * xz;
    var yy = zz * xx - zx * xz;
    var yz = -zy * xx;
    return [
      xx, yx, zx, 0,
      0, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1
    ];
  }

  function multiply(a, b) {
    var out = new Array(16);
    for (var col = 0; col < 4; col += 1) {
      for (var row = 0; row < 4; row += 1) {
        out[col * 4 + row] =
          a[row] * b[col * 4] + a[4 + row] * b[col * 4 + 1] + a[8 + row] * b[col * 4 + 2] + a[12 + row] * b[col * 4 + 3];
      }
    }
    return out;
  }

  function invert(a) {
    var b00 = a[0] * a[5] - a[1] * a[4];
    var b01 = a[0] * a[6] - a[2] * a[4];
    var b02 = a[0] * a[7] - a[3] * a[4];
    var b03 = a[1] * a[6] - a[2] * a[5];
    var b04 = a[1] * a[7] - a[3] * a[5];
    var b05 = a[2] * a[7] - a[3] * a[6];
    var b06 = a[8] * a[13] - a[9] * a[12];
    var b07 = a[8] * a[14] - a[10] * a[12];
    var b08 = a[8] * a[15] - a[11] * a[12];
    var b09 = a[9] * a[14] - a[10] * a[13];
    var b10 = a[9] * a[15] - a[11] * a[13];
    var b11 = a[10] * a[15] - a[11] * a[14];
    var det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    var k = det ? 1 / det : 0;
    return [
      (a[5] * b11 - a[6] * b10 + a[7] * b09) * k,
      (a[2] * b10 - a[1] * b11 - a[3] * b09) * k,
      (a[13] * b05 - a[14] * b04 + a[15] * b03) * k,
      (a[10] * b04 - a[9] * b05 - a[11] * b03) * k,
      (a[6] * b08 - a[4] * b11 - a[7] * b07) * k,
      (a[0] * b11 - a[2] * b08 + a[3] * b07) * k,
      (a[14] * b02 - a[12] * b05 - a[15] * b01) * k,
      (a[8] * b05 - a[10] * b02 + a[11] * b01) * k,
      (a[4] * b10 - a[5] * b08 + a[7] * b06) * k,
      (a[1] * b08 - a[0] * b10 - a[3] * b06) * k,
      (a[12] * b04 - a[13] * b02 + a[15] * b00) * k,
      (a[9] * b02 - a[8] * b04 - a[11] * b00) * k,
      (a[5] * b07 - a[4] * b09 - a[6] * b06) * k,
      (a[0] * b09 - a[1] * b07 + a[2] * b06) * k,
      (a[13] * b01 - a[12] * b03 - a[14] * b00) * k,
      (a[8] * b03 - a[9] * b01 + a[10] * b00) * k
    ];
  }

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

  function readTheme(parse) {
    var cs = getComputedStyle(document.documentElement);
    var accent = parse(cs.getPropertyValue('--accent'), [0.878, 0.141, 0.141]);
    var link = parse(cs.getPropertyValue('--link'), [0.576, 0.729, 0.929]);
    var text = parse(cs.getPropertyValue('--text'), [0.953, 0.945, 0.929]);
    var bg = parse(cs.getPropertyValue('--bg'), [0.024, 0.024, 0.027]);
    var luma = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2];
    var light = luma > 0.55;
    var tint = mix3(accent, link, 0.5);
    var bodyCol = light ? mix3(bg, text, 0.14) : mix3(bg, tint, 0.11);
    return {
      body: bodyCol,
      accent: accent,
      second: link,
      light: light,
      sig: bg.join(',') + '|' + accent.join(',') + '|' + link.join(',') + '|' + text.join(',')
    };
  }

  window.V04_DEMOS.acid_squares = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair;background:var(--sunken)">' +
            '<canvas data-canvas aria-label="Acid Squares WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Acid Squares · glossy tile field</span>' +
              '<span class="v7-chip" data-chip-state>ROLLING · 210 MESH</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">ACID SQUARES SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-hover>Hover: Press</button>' +
          '<button type="button" class="v7-btn" data-shape>Shape: Square</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>move to press and tilt the tile field · click to drop an acid ripple · adapts to active Serum pack</div>' +
      '</div>';
    },

    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var hoverBtn = root.querySelector('[data-hover]');
      var shapeBtn = root.querySelector('[data-shape]');
      var pauseBtn = root.querySelector('[data-pause]');
      var resetBtn = root.querySelector('[data-reset]');
      var chipState = root.querySelector('[data-chip-state]');
      var emit = typeof out === 'function' ? out : function () {};
      if (!box || !canvas) return function () {};

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, stencil: false });
      } catch (e) { gl = null; }
      var surface = gl ? link(gl, VERTEX, FRAGMENT) : null;
      if (!gl || !surface) {
        if (gl && surface) gl.deleteProgram(surface.program);
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Acid Squares native Blood component remains available via <code>serumui.components.acid_squares</code>.</div>';
        emit('acid_squares — WebGL2 fallback active');
        return function () {};
      }

      var vao = gl.createVertexArray();
      var gridBuffer = gl.createBuffer();
      var indexBuffer = gl.createBuffer();
      var meshSize = 0;
      var indexCount = 0;
      function buildMesh(size) {
        if (size === meshSize) return;
        meshSize = size;
        var points = new Float32Array((size + 1) * (size + 1) * 2);
        var o = 0;
        for (var j = 0; j <= size; j += 1) {
          for (var i = 0; i <= size; i += 1) {
            points[o] = i / size;
            points[o + 1] = j / size;
            o += 2;
          }
        }
        var indices = new Uint32Array(size * size * 6);
        o = 0;
        for (var jj = 0; jj < size; jj += 1) {
          for (var ii = 0; ii < size; ii += 1) {
            var a = jj * (size + 1) + ii;
            var b = a + 1;
            var c = a + size + 1;
            var d = c + 1;
            indices[o] = a; indices[o + 1] = c; indices[o + 2] = b;
            indices[o + 3] = b; indices[o + 4] = c; indices[o + 5] = d;
            o += 6;
          }
        }
        indexCount = indices.length;
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gridBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
        gl.bindVertexArray(null);
      }

      var parse = makeColorProbe();
      var theme = readTheme(parse);
      var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

      function defaults() {
        return {
          tileSize: 1, gap: 0.12, roundness: 0.25, softness: 0.5, bulge: 0.3, rotation: 35 * DEG,
          gloss: 0.6, waves: 1, waveScale: 1, speed: 0.6, square: 1, pulse: 1, pulseSpeed: 0.45,
          pulseSpacing: 1, pulseWidth: 1, randomOrigin: false, brightness: 1, lights: LIGHTING.split,
          tilt: 0.7, zoom: 1, depth: 10, grain: 0.12, fade: 0, opacity: 1, hoverEffect: 'press',
          hover: HOVER_EFFECTS.press, mouseStrength: 1, mouseRadius: 0.35, mesh: MESH.medium
        };
      }

      var s = defaults();
      var state = {
        clock: 0, swell: 0, lights: 0, frame: 0, nextRipple: 1.2, ripples: [],
        width: 1, height: 1, colorKey: '', color: [0.07, 0.06, 0.09], accent: [1, 0.31, 0.72], second: [0.23, 0.42, 1],
        pointer: { x: 0, y: 0, inside: false },
        hover: { x: 0, z: 0, vx: 0, vz: 0, presence: 0, placed: false },
        look: { x: 0, y: 0, vx: 0, vy: 0 },
        seed: 1, camera: null
      };
      var rippleData = new Float32Array(MAX_RIPPLES * 4);
      var paused = false;
      var raf = 0, last = 0, visible = true, alive = true, lost = false;

      function seedScene() {
        state.clock = 0; state.swell = 0; state.lights = 0; state.frame = 0;
        state.nextRipple = 1.2; state.seed = 1;
        state.ripples = [
          { x: ORIGIN[0], z: ORIGIN[1], start: -3.8, strength: 1 },
          { x: ORIGIN[0], z: ORIGIN[1], start: -1.5, strength: 0.85 }
        ];
      }

      function random() {
        state.seed = (state.seed * 16807) % 2147483647;
        return (state.seed - 1) / 2147483646;
      }

      function applyTheme() {
        theme = readTheme(parse);
        var key = theme.sig;
        if (key === state.colorKey) return;
        state.colorKey = key;
        state.color = theme.body;
        state.accent = theme.accent;
        state.second = theme.second;
      }

      function cameraFor() {
        var aspect = state.width / Math.max(state.height, 1);
        var distance = 8 / s.zoom;
        var yaw = state.look.x * 0.16;
        var pitch = 1.5 - s.tilt * 1.26 + state.look.y * 0.05;
        var target = [ORIGIN[0], 0, ORIGIN[1]];
        var eye = [
          target[0] + Math.sin(yaw) * Math.cos(pitch) * distance,
          target[1] + Math.sin(pitch) * distance,
          target[2] + Math.cos(yaw) * Math.cos(pitch) * distance
        ];
        var projection = perspective(0.8, aspect, 0.1, 400);
        var view = lookAt(eye, target);
        var viewProj = multiply(projection, view);
        return { eye: eye, target: target, viewProj: viewProj, inverse: invert(viewProj), distance: distance };
      }

      function render() {
        if (lost || !alive) return;
        applyTheme();
        buildMesh(s.mesh);
        var camera = cameraFor();
        state.camera = camera;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clearDepth(1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.useProgram(surface.program);
        var u = surface.uniforms;
        rippleData.fill(0);
        state.ripples.forEach(function (ripple, index) {
          rippleData[index * 4] = ripple.x;
          rippleData[index * 4 + 1] = ripple.z;
          rippleData[index * 4 + 2] = ripple.start;
          rippleData[index * 4 + 3] = ripple.strength;
        });
        gl.uniform4fv(u.uRipples, rippleData);
        gl.uniform4f(u.uWave, 0.55 * s.pulse, 3 * Math.max(s.pulseSpeed, 0.05) + 1.2, 1.6 * s.pulseWidth, 46);
        gl.uniform1f(u.uSquare, s.square);
        gl.uniform1f(u.uClock, state.clock);
        gl.uniform4f(u.uSwell, 1.3 * s.waves, 1.9 / s.waveScale, 0, state.swell);
        gl.uniform4f(u.uHover, state.hover.x, state.hover.z, (3 * s.mouseRadius) / 0.35, 0.7 * state.hover.presence * s.mouseStrength * s.hover);
        gl.uniform4f(u.uIntro, ORIGIN[0], ORIGIN[1], REVEAL_REACH, 0);
        gl.uniformMatrix4fv(u.uViewProj, false, camera.viewProj);
        gl.uniform4f(u.uArea, AREA[0] + ORIGIN[0], AREA[1] + ORIGIN[1], AREA[2], AREA[3]);
        gl.uniform3f(u.uEye, camera.eye[0], camera.eye[1], camera.eye[2]);
        gl.uniform3f(u.uColor, state.color[0], state.color[1], state.color[2]);
        gl.uniform3f(u.uAccent, state.accent[0], state.accent[1], state.accent[2]);
        gl.uniform3f(u.uSecond, state.second[0], state.second[1], state.second[2]);
        var orbit = state.lights;
        var reach = camera.distance / 8;
        var first = s.lights[0], second = s.lights[1];
        gl.uniform3f(
          u.uLightA,
          camera.target[0] + (first[0] + Math.sin(orbit * 0.7) * first[3]) * reach,
          first[1] * reach + 0.6,
          camera.target[2] + (first[2] + Math.cos(orbit * 0.5) * first[4]) * reach
        );
        gl.uniform3f(
          u.uLightB,
          camera.target[0] + (second[0] + Math.cos(orbit * 0.6) * second[3]) * reach,
          second[1] * reach + 0.6,
          camera.target[2] + (second[2] + Math.sin(orbit * 0.45) * second[4]) * reach
        );
        gl.uniform1f(u.uTile, 1.2 * s.tileSize);
        gl.uniform1f(u.uAngle, s.rotation);
        gl.uniform1f(u.uGap, s.gap);
        gl.uniform1f(u.uRound, s.roundness);
        gl.uniform1f(u.uSoftness, s.softness);
        gl.uniform1f(u.uBulge, s.bulge);
        gl.uniform1f(u.uGloss, s.gloss);
        var far = Math.min(s.depth * 3.2 * reach, AREA[3] * 0.62);
        gl.uniform2f(u.uRange, far * 0.5, far);
        gl.uniform1f(u.uBrightness, s.brightness);
        var pixelRatio = canvas.height / Math.max(state.height, 1);
        gl.uniform1f(u.uGrain, s.grain);
        gl.uniform1f(u.uGrainScale, Math.max(1, pixelRatio));
        gl.uniform1f(u.uLightMode, theme.light ? 1 : 0);
        gl.uniform1f(u.uOpacity, s.opacity);
        gl.uniform4f(u.uReveal, ORIGIN[0], ORIGIN[1], REVEAL_REACH, 1);
        gl.uniform2f(u.uView, canvas.width, canvas.height);
        gl.uniform1f(u.uFade, s.fade);
        gl.uniform1f(u.uFrame, state.frame % 977);
        gl.bindVertexArray(vao);
        gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_INT, 0);
        gl.bindVertexArray(null);
        gl.disable(gl.DEPTH_TEST);
      }

      function groundPoint(px, py) {
        var camera = state.camera;
        if (!camera) return null;
        var nx = (px / state.width) * 2 - 1;
        var ny = 1 - (py / state.height) * 2;
        var m = camera.inverse;
        var fx = m[0] * nx + m[4] * ny + m[8] + m[12];
        var fy = m[1] * nx + m[5] * ny + m[9] + m[13];
        var fz = m[2] * nx + m[6] * ny + m[10] + m[14];
        var fw = m[3] * nx + m[7] * ny + m[11] + m[15];
        var dx = fx / fw - camera.eye[0];
        var dy = fy / fw - camera.eye[1];
        var dz = fz / fw - camera.eye[2];
        if (dy >= -1e-4) return null;
        var t = -camera.eye[1] / dy;
        return { x: camera.eye[0] + dx * t, z: camera.eye[2] + dz * t };
      }

      function spawn(x, z, strength) {
        state.ripples.push({ x: x, z: z, start: state.clock, strength: strength });
        while (state.ripples.length > MAX_RIPPLES) state.ripples.shift();
      }

      function syncUI() {
        if (hoverBtn) hoverBtn.textContent = 'Hover: ' + s.hoverEffect.charAt(0).toUpperCase() + s.hoverEffect.slice(1);
        if (shapeBtn) {
          shapeBtn.textContent = 'Shape: ' + (s.square > 0.5 ? 'Square' : 'Round');
          shapeBtn.classList.toggle('on', s.square < 0.5);
        }
        if (pauseBtn) {
          pauseBtn.textContent = paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', paused);
        }
        if (chipState) chipState.textContent = (paused ? 'PAUSED' : 'ROLLING') + ' · ' + s.mesh + ' MESH';
      }

      function resize() {
        if (!alive || lost) return;
        var width = Math.max(1, box.clientWidth);
        var height = Math.max(1, box.clientHeight);
        var baseDpr = Math.min(window.devicePixelRatio || 1, 2);
        var longest = Math.max(width, height) * baseDpr;
        var ratio = longest > MAX_RENDER_DIM ? (baseDpr * MAX_RENDER_DIM) / longest : baseDpr;
        var pixelWidth = Math.max(1, Math.round(width * ratio));
        var pixelHeight = Math.max(1, Math.round(height * ratio));
        if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
          canvas.width = pixelWidth;
          canvas.height = pixelHeight;
        }
        state.width = width;
        state.height = height;
        render();
        wake();
      }

      function frame(now) {
        raf = 0;
        if (!alive || !visible || document.hidden || lost || paused) return;
        var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
        last = now;
        var moving = !reduce;
        if (moving) {
          state.frame += 1;
          state.clock += dt;
          state.swell += dt * s.speed;
          state.lights += dt * s.speed * 0.6;
          var travel = 3 * Math.max(s.pulseSpeed, 0.05) + 1.2;
          var interval = (10 * s.pulseSpacing) / travel;
          if (s.pulse > 0 && state.clock >= state.nextRipple) {
            if (s.randomOrigin) {
              var spot = groundPoint((0.15 + random() * 0.7) * state.width, (0.25 + random() * 0.6) * state.height);
              if (spot) spawn(spot.x, spot.z, 1);
            } else {
              spawn(ORIGIN[0], ORIGIN[1], 1);
            }
            state.nextRipple = state.clock + interval * (s.randomOrigin ? 0.6 : 1);
          }
          var lifetime = 46 / travel + 1;
          state.ripples = state.ripples.filter(function (ripple) { return state.clock - ripple.start < lifetime; });
        }

        var pointer = state.pointer, hover = state.hover, look = state.look;
        var active = s.mouseStrength > 0 && pointer.inside && !reduce;
        var spot2 = active && s.hover !== 0 ? groundPoint(pointer.x, pointer.y) : null;
        if (spot2) {
          if (!hover.placed) {
            hover.x = spot2.x; hover.z = spot2.z; hover.vx = 0; hover.vz = 0; hover.placed = true;
          }
          hover.vx += (90 * (spot2.x - hover.x) - 19 * hover.vx) * dt;
          hover.vz += (90 * (spot2.z - hover.z) - 19 * hover.vz) * dt;
          hover.x += hover.vx * dt;
          hover.z += hover.vz * dt;
        }
        var goal = spot2 ? 1 : 0;
        hover.presence += (goal - hover.presence) * (1 - Math.exp(-dt / (goal > hover.presence ? 0.35 : 0.6)));
        if (!spot2 && hover.presence < 0.001) { hover.presence = 0; hover.placed = false; }
        var lookX = active ? (pointer.x / state.width - 0.5) * 0.5 : 0;
        var lookY = active ? (0.5 - pointer.y / state.height) * 0.5 : 0;
        look.vx += (30 * (lookX - look.x) - 11 * look.vx) * dt;
        look.vy += (30 * (lookY - look.y) - 11 * look.vy) * dt;
        look.x += look.vx * dt;
        look.y += look.vy * dt;

        render();
        if (moving && alive && visible && !document.hidden && !lost && !paused) raf = requestAnimationFrame(frame);
        else last = 0;
      }

      function wake() {
        if (!raf && alive && visible && !document.hidden && !lost && !paused && !reduce) raf = requestAnimationFrame(frame);
      }

      function locate(event) {
        var rect = box.getBoundingClientRect();
        var x = event.clientX - rect.left;
        var y = event.clientY - rect.top;
        return { x: x, y: y, w: rect.width, h: rect.height, inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height };
      }

      function onPointerMove(event) {
        var loc = locate(event);
        state.pointer.x = loc.x;
        state.pointer.y = loc.y;
        state.pointer.inside = loc.inside;
        wake();
      }

      function onPointerDown(event) {
        if (!(s.mouseStrength > 0) || event.button !== 0 || reduce || paused) return;
        var loc = locate(event);
        if (!loc.inside) return;
        var spot = groundPoint(loc.x, loc.y);
        if (spot) {
          spawn(spot.x, spot.z, 1.15);
          emit('acid squares · ripple at x=' + spot.x.toFixed(1) + ', z=' + spot.z.toFixed(1));
        }
        wake();
      }

      function onPointerLeave() {
        state.pointer.inside = false;
        wake();
      }

      function onHover() {
        var idx = HOVER_ORDER.indexOf(s.hoverEffect);
        s.hoverEffect = HOVER_ORDER[(idx + 1) % HOVER_ORDER.length];
        s.hover = HOVER_EFFECTS[s.hoverEffect];
        syncUI();
        render();
        emit('acid squares · hover ' + s.hoverEffect);
      }

      function onShape() {
        s.square = s.square > 0.5 ? 0 : 1;
        syncUI();
        render();
        emit('acid squares · ' + (s.square > 0.5 ? 'square' : 'round') + ' tiles');
      }

      function onPause() {
        paused = !paused;
        if (paused) {
          cancelAnimationFrame(raf);
          raf = 0;
        } else {
          last = 0;
          wake();
        }
        syncUI();
        emit('acid squares · ' + (paused ? 'paused' : 'running'));
      }

      function onReset() {
        s = defaults();
        paused = false;
        last = 0;
        state.pointer.x = 0; state.pointer.y = 0; state.pointer.inside = false;
        state.hover.x = 0; state.hover.z = 0; state.hover.vx = 0; state.hover.vz = 0; state.hover.presence = 0; state.hover.placed = false;
        state.look.x = 0; state.look.y = 0; state.look.vx = 0; state.look.vy = 0;
        seedScene();
        syncUI();
        render();
        wake();
        emit('acid squares · reset');
      }

      function onVisibility() { last = 0; wake(); }

      function onLost(event) {
        event.preventDefault();
        lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
        emit('acid squares · WebGL context lost');
      }

      function onThemeChange() {
        theme = readTheme(parse);
        if (theme.sig !== state.colorKey) {
          applyTheme();
          if (!paused) render();
        }
      }

      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function () { resize(); }) : null;
      if (ro) ro.observe(box);
      else window.addEventListener('resize', resize);
      var io = typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(function (entries) {
            visible = entries.some(function (en) { return en.isIntersecting; });
            if (visible) { last = 0; wake(); }
          })
        : null;
      if (io) io.observe(box);
      var mo = typeof MutationObserver === 'function' ? new MutationObserver(onThemeChange) : null;
      if (mo) mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class', 'data-pack', 'data-theme'] });
      var themeTimer = setInterval(onThemeChange, 600);

      box.addEventListener('pointermove', onPointerMove, { passive: true });
      box.addEventListener('pointerdown', onPointerDown, { passive: true });
      box.addEventListener('pointerleave', onPointerLeave, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);
      document.addEventListener('visibilitychange', onVisibility);
      if (hoverBtn) hoverBtn.addEventListener('click', onHover);
      if (shapeBtn) shapeBtn.addEventListener('click', onShape);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      seedScene();
      // Warm up the light orbit and swell so the settled first frame is fully composed.
      state.swell = 1.2;
      state.lights = 0.9;
      state.clock = 0.25;
      state.ripples[0].start = -3.55;
      state.ripples[1].start = -1.25;
      syncUI();
      resize();
      emit('acid squares · live · move to press, click to ripple');

      var cleaned = false;
      return function cleanup() {
        if (cleaned) return;
        cleaned = true;
        alive = false;
        cancelAnimationFrame(raf);
        raf = 0;
        clearInterval(themeTimer);
        if (ro) ro.disconnect();
        else window.removeEventListener('resize', resize);
        if (io) io.disconnect();
        if (mo) mo.disconnect();
        box.removeEventListener('pointermove', onPointerMove);
        box.removeEventListener('pointerdown', onPointerDown);
        box.removeEventListener('pointerleave', onPointerLeave);
        canvas.removeEventListener('webglcontextlost', onLost);
        document.removeEventListener('visibilitychange', onVisibility);
        if (hoverBtn) hoverBtn.removeEventListener('click', onHover);
        if (shapeBtn) shapeBtn.removeEventListener('click', onShape);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          gl.deleteBuffer(gridBuffer);
          gl.deleteBuffer(indexBuffer);
          gl.deleteVertexArray(vao);
          gl.deleteProgram(surface.program);
        }
      };
    }
  };
})();

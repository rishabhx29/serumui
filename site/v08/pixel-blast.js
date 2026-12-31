/* SerumUI — Round 08 WebGL2 demo: Pixel Blast
 * Adapted from React Bits (PixelBlast) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var MAX_CLICKS = 10;
  var SHAPE_NAMES = ['square', 'circle', 'triangle', 'diamond', 'cross', 'ring'];
  var HOVER_CYCLE = [2, 1, 0];
  var HOVER_NAMES = { 0: 'Off', 1: 'Grow', 2: 'Reveal' };
  var DENSITIES = [0.7, 1.0, 1.35];
  var BAYER_TABLE = (function () {
    function bayer2(x, y) { return (Math.floor(x) / 2 + Math.floor(y) * Math.floor(y) * 0.75) % 1; }
    function bayer8(x, y) { return (bayer2(x / 4, y / 4) * 0.25 + bayer2(x / 2, y / 2)) * 0.25 + bayer2(x, y); }
    var out = [];
    for (var i = 0; i < 64; i++) out.push(bayer8(i % 8, Math.floor(i / 8)).toFixed(6));
    return out.join(', ');
  })();

  var VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  var PACKING = `
const float RANGE_MIN = -6.0;
const float RANGE_MAX = 10.0;

vec2 pack16(float value) {
  float x = floor(clamp((value - RANGE_MIN) / (RANGE_MAX - RANGE_MIN), 0.0, 1.0) * 65535.0 + 0.5);
  float hi = floor(x / 256.0);
  return vec2(hi, x - hi * 256.0) / 255.0;
}

float unpack16(vec2 c) {
  float x = floor(c.x * 255.0 + 0.5) * 256.0 + floor(c.y * 255.0 + 0.5);
  return RANGE_MIN + x / 65535.0 * (RANGE_MAX - RANGE_MIN);
}
`;

  var CELL_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uResolution;
uniform float uTime;
uniform float uPixelSize;
uniform float uScale;
uniform float uDensity;
uniform int uEnableRipples;
uniform float uRippleSpeed;
uniform float uRippleThickness;
uniform float uRippleIntensity;
uniform vec2 uClickPos[` + MAX_CLICKS + `];
uniform float uClickAge[` + MAX_CLICKS + `];
uniform ivec2 uOrigin;
uniform vec2 uDrift;
uniform int uHover;
uniform vec2 uMouse;
uniform float uMouseRadius;
uniform float uMousePresence;
uniform float uIntro;
uniform sampler2D uPrev;
uniform float uDecay;
uniform float uFresh;

out vec4 outCell;
${PACKING}
float hash11(float n) { return fract(sin(n) * 43758.5453); }

float vnoise(vec3 p) {
  vec3 ip = floor(p);
  vec3 fp = fract(p);
  float n000 = hash11(dot(ip + vec3(0.0, 0.0, 0.0), vec3(1.0, 57.0, 113.0)));
  float n100 = hash11(dot(ip + vec3(1.0, 0.0, 0.0), vec3(1.0, 57.0, 113.0)));
  float n010 = hash11(dot(ip + vec3(0.0, 1.0, 0.0), vec3(1.0, 57.0, 113.0)));
  float n110 = hash11(dot(ip + vec3(1.0, 1.0, 0.0), vec3(1.0, 57.0, 113.0)));
  float n001 = hash11(dot(ip + vec3(0.0, 0.0, 1.0), vec3(1.0, 57.0, 113.0)));
  float n101 = hash11(dot(ip + vec3(1.0, 0.0, 1.0), vec3(1.0, 57.0, 113.0)));
  float n011 = hash11(dot(ip + vec3(0.0, 1.0, 1.0), vec3(1.0, 57.0, 113.0)));
  float n111 = hash11(dot(ip + vec3(1.0, 1.0, 1.0), vec3(1.0, 57.0, 113.0)));
  vec3 w = fp * fp * fp * (fp * (fp * 6.0 - 15.0) + 10.0);
  float x00 = mix(n000, n100, w.x);
  float x10 = mix(n010, n110, w.x);
  float x01 = mix(n001, n101, w.x);
  float x11 = mix(n011, n111, w.x);
  float y0 = mix(x00, x10, w.y);
  float y1 = mix(x01, x11, w.y);
  return mix(y0, y1, w.z) * 2.0 - 1.0;
}

float fbm2(vec2 uv, float t) {
  vec3 p = vec3(uv * uScale, t);
  float amp = 1.0;
  float freq = 1.0;
  float sum = 1.0;
  for (int i = 0; i < 5; ++i) {
    sum += amp * vnoise(p * freq);
    freq *= 1.25;
    amp *= 1.0;
  }
  return sum * 0.5 + 0.5;
}

void main() {
  ivec2 texel = ivec2(gl_FragCoord.xy);
  float aspectRatio = uResolution.x / uResolution.y;
  float cellPixelSize = 8.0 * uPixelSize;
  vec2 cellId = vec2(texel + uOrigin);
  vec2 cellCoord = cellId * cellPixelSize;
  vec2 uv = cellCoord / uResolution * vec2(aspectRatio, 1.0);

  float base = fbm2(uv + uDrift, uTime * 0.05);
  base = base * 0.5 - 0.65;
  float feed = base + (uDensity - 0.5) * 0.3;
  if (uEnableRipples == 1) {
    for (int i = 0; i < ` + MAX_CLICKS + `; ++i) {
      vec2 pos = uClickPos[i];
      if (pos.x < 0.0) continue;
      vec2 cuv = (((pos - uResolution * 0.5 - cellPixelSize * 0.5) / uResolution)) * vec2(aspectRatio, 1.0);
      float t = max(uClickAge[i], 0.0);
      float r = distance(uv, cuv);
      float waveR = uRippleSpeed * t;
      float ring = exp(-pow((r - waveR) / uRippleThickness, 2.0));
      float atten = exp(-1.0 * t) * exp(-10.0 * r);
      feed = max(feed, ring * atten * uRippleIntensity);
    }
  }

  if (uIntro < 1.0) {
    vec2 center = (-cellPixelSize * 0.5 / uResolution) * vec2(aspectRatio, 1.0);
    float reach = length(vec2(aspectRatio, 1.0)) * 0.5 + 0.2;
    float eased = 1.0 - pow(1.0 - uIntro, 2.4);
    float front = eased * reach;
    float r = distance(uv, center);
    float shown = smoothstep(front + 0.04, front - 0.06, r);
    float ring = exp(-pow((r - front) / 0.07, 2.0)) * (1.0 - uIntro);
    feed = mix(-1.0, feed, shown);
    feed = max(feed, ring * 1.4);
  }

  float brush = 0.0;
  if (uHover > 0) {
    vec2 d = (cellCoord + cellPixelSize * 0.5 + uResolution * 0.5 - uMouse) / max(uMouseRadius, 1.0);
    brush = exp(-dot(d, d)) * uMousePresence;
  }
  vec4 prev = texelFetch(uPrev, texel, 0) * (1.0 - uFresh);
  float trail = max(brush, max(prev.a * uDecay - 1.0 / 255.0, 0.0));
  if (uHover == 2) feed += trail * 0.9;

  outCell = vec4(pack16(feed), clamp((feed + 0.5) * 0.5, 0.0, 1.0), trail);
}`;

  var MAIN_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;

uniform vec3 uColor;
uniform vec3 uAccent;
uniform vec2 uResolution;
uniform float uTime;
uniform float uClock;
uniform float uPixelSize;
uniform float uPixelJitter;
uniform float uEdgeFade;
uniform int uShapeType;
uniform sampler2D uCells;
uniform ivec2 uOrigin;
uniform ivec2 uCellCount;
uniform float uSoftness;
uniform float uSmoothing;
uniform float uGlow;
uniform float uTwinkle;
uniform float uLightMode;
uniform float uTransparent;
uniform float uNoise;
uniform int uHover;
uniform float uTilted;

out vec4 fragColor;
${PACKING}
const float BAYER[64] = float[64](${BAYER_TABLE});

vec2 gDx;
vec2 gDy;

float aaFrom(vec2 grad) {
  return abs(dot(grad, gDx)) + abs(dot(grad, gDy));
}

float maskSquare(vec2 p, float cov, float soft) {
  if (soft <= 0.0) return cov;
  float side = 0.5 * sqrt(clamp(cov, 0.0, 1.0));
  vec2 c = p - 0.5;
  vec2 q = abs(c) - side;
  float d = max(q.x, q.y);
  vec2 grad = q.x > q.y ? vec2(sign(c.x), 0.0) : vec2(0.0, sign(c.y));
  float aa = max(aaFrom(grad), 1e-4);
  return 1.0 - smoothstep(-aa * 0.5, aa * 0.5, d);
}

float maskCircle(vec2 p, float cov) {
  float r = sqrt(cov) * 0.25;
  vec2 c = p - 0.5;
  float len = length(c);
  float d = len - r;
  float aa = 0.5 * aaFrom(c / max(len, 1e-5));
  return cov * (1.0 - smoothstep(-aa, aa, d * 2.0));
}

float maskTriangle(vec2 p, vec2 id, float cov) {
  bool flip = mod(id.x + id.y, 2.0) > 0.5;
  if (flip) p.x = 1.0 - p.x;
  float r = sqrt(cov);
  float d = p.y - r * (1.0 - p.x);
  float aa = max(aaFrom(vec2(flip ? -r : r, 1.0)), 1e-4);
  return cov * clamp(0.5 - d / aa, 0.0, 1.0);
}

float maskDiamond(vec2 p, float cov) {
  float r = sqrt(cov) * 0.564;
  return step(abs(p.x - 0.49) + abs(p.y - 0.49), r);
}

float maskCross(vec2 p, float cov) {
  float s = sqrt(clamp(cov, 0.0, 1.0));
  vec2 c = p - 0.5;
  vec2 q = abs(c);
  float arm = 0.42 * s;
  float bar = 0.13 * s + 0.02;
  float a1 = max(q.x - arm, q.y - bar);
  float a2 = max(q.x - bar, q.y - arm);
  float d = min(a1, a2);
  bool horizontal = a1 < a2 ? q.x - arm > q.y - bar : q.x - bar > q.y - arm;
  vec2 grad = horizontal ? vec2(sign(c.x), 0.0) : vec2(0.0, sign(c.y));
  float aa = max(aaFrom(grad), 1e-4);
  return 1.0 - smoothstep(-aa * 0.5, aa * 0.5, d);
}

float maskRing(vec2 p, float cov) {
  float s = sqrt(clamp(cov, 0.0, 1.0));
  vec2 c = p - 0.5;
  float len = length(c);
  float d = abs(len - 0.3 * s) - 0.09 * s;
  vec2 grad = sign(len - 0.3 * s) * c / max(len, 1e-5);
  float aa = max(aaFrom(grad), 1e-4);
  return 1.0 - smoothstep(-aa * 0.5, aa * 0.5, d);
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  float pixelSize = uPixelSize;
  vec2 screen = gl_FragCoord.xy;
  vec4 empty = uTransparent < 0.5 ? vec4(vec3(uLightMode > 0.5 ? 1.0 : 0.0), 1.0) : vec4(0.0);

  float lod = 0.0;
  float depthFade = 1.0;
  if (uTilted > 0.5) {
    depthFade = 1.0;
  }

  vec2 fragCoord = screen - uResolution * 0.5;
  gDx = dFdx(fragCoord) / pixelSize;
  gDy = dFdy(fragCoord) / pixelSize;
  if (depthFade <= 0.0) {
    fragColor = empty;
    return;
  }

  float cellPixelSize = 8.0 * pixelSize;
  vec2 cellId = floor(fragCoord / cellPixelSize);
  ivec2 texel = clamp(ivec2(cellId) - uOrigin, ivec2(0), uCellCount - 1);
  vec2 smoothAt = (fragCoord / cellPixelSize - vec2(uOrigin)) / vec2(uCellCount);
  vec4 blended = texture(uCells, smoothAt);
  float smoothFeed = blended.b * 2.0 - 0.5;
  float feed = smoothFeed;
  float trail = uHover == 1 ? blended.a : 0.0;
  if (uSmoothing < 1.0) {
    vec4 cell = texelFetch(uCells, texel, 0);
    feed = mix(unpack16(cell.rg), smoothFeed, uSmoothing);
    if (uHover == 1) trail = mix(cell.a, blended.a, uSmoothing);
  }

  if (feed < -0.12 * uSoftness && smoothFeed < 0.2 && (lod <= 0.0 || smoothFeed <= 0.0)) {
    fragColor = empty;
    return;
  }

  vec2 pixelId = floor(fragCoord / pixelSize);
  vec2 pixelUV = fragCoord / pixelSize - pixelId;
  ivec2 cellBits = ivec2(mod(pixelId, 8.0));
  float bayer = BAYER[cellBits.y * 8 + cellBits.x] - 0.5;
  float margin = feed + bayer - 0.5;
  float bw = uSoftness > 0.0 ? smoothstep(-0.12 * uSoftness, 0.12 * uSoftness, margin) : step(0.0, margin);

  float h = uPixelJitter > 0.0 || uTwinkle > 0.0 ? fract(sin(dot(pixelId, vec2(127.1, 311.7))) * 43758.5453) : 0.5;
  float jitterScale = 1.0 + (h - 0.5) * uPixelJitter;
  float heat = max(trail, clamp((feed - 1.0) * 2.5, 0.0, 1.0) * min(uGlow * 2.0, 1.0));
  float coverage = bw * jitterScale * (1.0 + heat * 0.35);
  float M;
  if (uShapeType == 1) {
    M = maskCircle(pixelUV, coverage);
  } else if (uShapeType == 2) {
    M = maskTriangle(pixelUV, pixelId, coverage);
  } else if (uShapeType == 3) {
    M = maskDiamond(pixelUV, coverage);
  } else if (uShapeType == 4) {
    M = maskCross(pixelUV, coverage);
  } else if (uShapeType == 5) {
    M = maskRing(pixelUV, coverage);
  } else {
    M = maskSquare(pixelUV, coverage, uSoftness);
  }

  if (uTwinkle > 0.0) {
    float rate = 1.5 + 3.0 * fract(h * 7.31);
    float wave = 0.5 + 0.5 * sin(uClock * rate + h * 37.0);
    M *= 1.0 - uTwinkle * 0.55 * wave * wave;
  }

  float density = clamp(smoothFeed, 0.0, 1.0);
  float glow = 0.0;
  if (uGlow > 0.0) {
    float bloom = smoothstep(0.2, 1.0, density);
    glow = bloom * bloom * uGlow * (uLightMode > 0.5 ? 0.12 : 0.22) * depthFade;
  }

  float fade = depthFade;
  if (uEdgeFade > 0.0) {
    vec2 norm = gl_FragCoord.xy / uResolution;
    vec2 edgeA = clamp(norm / uEdgeFade, 0.0, 1.0);
    vec2 edgeB = clamp((1.0 - norm) / uEdgeFade, 0.0, 1.0);
    vec2 sa = edgeA * edgeA * edgeA * (edgeA * (edgeA * 6.0 - 15.0) + 10.0);
    vec2 sb = edgeB * edgeB * edgeB * (edgeB * (edgeB * 6.0 - 15.0) + 10.0);
    fade *= sa.x * sa.y * sb.x * sb.y;
  }
  M = clamp(M, 0.0, 1.0) * fade;
  glow *= fade;

  float hot = clamp(heat, 0.0, 1.0);
  float tone = smoothstep(0.3, 1.0, density) * 0.85;
  vec3 color = mix(uColor, uAccent, max(tone, hot));
  vec3 lit = uLightMode > 0.5 ? color * (1.0 - 0.35 * hot) : mix(color, vec3(1.0), 0.45 * hot);
  if (uNoise > 0.0) {
    float n = hash(floor(gl_FragCoord.xy) + floor(uTime * 60.0));
    lit = clamp(lit + (n - 0.5) * uNoise, 0.0, 1.0);
  }

  vec3 haze = uLightMode > 0.5 ? mix(color, vec3(1.0), 0.35) : color;
  float alpha = M + glow * (1.0 - M);
  vec3 premul = lit * M + haze * glow * (1.0 - M);
  if (uTransparent < 0.5) {
    vec3 paper = vec3(uLightMode > 0.5 ? 1.0 : 0.0);
    fragColor = vec4(premul + paper * (1.0 - alpha), 1.0);
    return;
  }
  fragColor = vec4(premul, alpha);
}`;

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function compile(gl, type, source) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return sh;
    if (window.console && console.warn) console.warn('[pixel-blast] shader compile failed:', gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }

  function link(gl, fragmentSource) {
    var vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    var fs = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
    var prog = gl.createProgram();
    if (!vs || !fs || !prog) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      if (window.console && console.warn) console.warn('[pixel-blast] link failed:', gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return null;
    }
    var uniforms = {};
    var count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < count; i++) {
      var info = gl.getActiveUniform(prog, i);
      if (!info) continue;
      var name = info.name.replace(/\[0\]$/, '');
      uniforms[name] = gl.getUniformLocation(prog, info.name);
    }
    return { program: prog, uniforms: uniforms };
  }

  function makeColorProbe() {
    var c = document.createElement('canvas');
    c.width = 1; c.height = 1;
    var ctx = c.getContext('2d', { willReadFrequently: true });
    var cache = {};
    return function (val, fallback) {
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

  function mix3(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  window.V04_DEMOS.pixel_blast = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Pixel blast WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Pixel blast · Dithered pixel clouds</span>' +
              '<span class="v7-chip" data-chip-state>square · density 1.0</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">PIXEL BLAST SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-shape>Shape: Square</button>' +
          '<button type="button" class="v7-btn" data-density>Density: 1.0</button>' +
          '<button type="button" class="v7-btn" data-hover>Hover: Reveal</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>hover to reveal pixel clouds, click for a dithered ripple · adapts to active Serum pack</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var shapeBtn = root.querySelector('[data-shape]');
      var densityBtn = root.querySelector('[data-density]');
      var hoverBtn = root.querySelector('[data-hover]');
      var pauseBtn = root.querySelector('[data-pause]');
      var resetBtn = root.querySelector('[data-reset]');
      var chipState = root.querySelector('[data-chip-state]');
      var emit = typeof out === 'function' ? out : function () {};
      if (!box || !canvas) return function () {};

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
      } catch (e) { gl = null; }
      var cellShader = gl ? link(gl, CELL_FRAGMENT) : null;
      var mainShader = gl && cellShader ? link(gl, MAIN_FRAGMENT) : null;
      if (!gl || !cellShader || !mainShader) {
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Pixel blast native Blood component remains available via <code>serumui.components.pixel_blast</code>.</div>';
        emit('pixel_blast · WebGL2 fallback active');
        return function () {};
      }

      var cu = cellShader.uniforms;
      var mu = mainShader.uniforms;
      var vao = gl.createVertexArray();

      function makeTexture() {
        var texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        return texture;
      }
      var targets = [0, 1].map(function () {
        var texture = makeTexture();
        var framebuffer = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        return { texture: texture, framebuffer: framebuffer };
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);

      var parse = makeColorProbe();
      var theme = {
        sig: '',
        light: 0,
        color: [0.878, 0.141, 0.141],
        accent: [0.576, 0.729, 0.929]
      };
      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var accent = cs.getPropertyValue('--accent').trim() || '#e02424';
        var link = cs.getPropertyValue('--link').trim() || '#93baed';
        var warn = cs.getPropertyValue('--warn').trim() || '#e0ae57';
        var bg = cs.getPropertyValue('--bg').trim() || '#060607';
        var sig = accent + '|' + link + '|' + warn + '|' + bg;
        if (sig === theme.sig) return false;
        theme.sig = sig;
        var acc = parse(accent, [0.878, 0.141, 0.141]);
        var lnk = parse(link, [0.576, 0.729, 0.929]);
        var wrn = parse(warn, [0.878, 0.682, 0.341]);
        var bgr = parse(bg, [0.024, 0.024, 0.027]);
        var luma = 0.2126 * bgr[0] + 0.7152 * bgr[1] + 0.0722 * bgr[2];
        theme.light = luma > 0.55 ? 1 : 0;
        theme.color = theme.light ? mix3(acc, [0, 0, 0], 0.12) : acc;
        theme.accent = theme.light ? mix3(lnk, acc, 0.2) : mix3(lnk, wrn, 0.18);
        return true;
      }

      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var view = { width: 1, height: 1, ratio: 1 };
      var cells = { x: 0, y: 0, w: 1, h: 1, key: '' };
      var pointer = { x: 0, y: 0, inside: false };
      var mouse = { x: 0, y: 0, ready: false };
      var clickPos = new Float32Array(MAX_CLICKS * 2).fill(-1);
      var clickAt = new Float32Array(MAX_CLICKS);
      var clickAge = new Float32Array(MAX_CLICKS);
      var clickIndex = 0;
      var current = 0;
      var fresh = true;
      var timeOffset = 37 * 3;
      var elapsed = 0;
      var clock = 0;
      var presence = 0;
      var driftX = 0;
      var driftY = 0;
      var raf = 0;
      var last = 0;
      var state = { visible: true, paused: false, lost: false, cleaned: false };

      var settings = {
        shape: 0,
        densityIdx: 1,
        hover: 2,
        density: 1.0,
        pixelSize: 3,
        patternScale: 2,
        pixelSizeJitter: 0,
        rippleIntensityScale: 1,
        rippleThickness: 0.1,
        rippleSpeed: 0.3,
        speed: 0.5,
        edgeFade: 0.5,
        noiseAmount: 0,
        softness: 0.6,
        smoothing: 1,
        glow: 0.4,
        twinkle: 0.25,
        drift: 0.2,
        driftAngle: 30,
        hoverRadius: 140
      };

      function patternTime() {
        return timeOffset + elapsed * settings.speed;
      }

      function layoutCells() {
        var ps = settings.pixelSize * view.ratio;
        var cps = 8 * ps;
        var w = Math.max(1, canvas.width);
        var h = Math.max(1, canvas.height);
        var minX = -w / 2, maxX = w / 2, minY = -h / 2, maxY = h / 2;
        var pad = cps;
        var x0 = Math.floor((minX - pad) / cps);
        var x1 = Math.floor((maxX + pad) / cps);
        var y0 = Math.floor((minY - pad) / cps);
        var y1 = Math.floor((maxY + pad) / cps);
        var width = Math.max(1, Math.min(2048, x1 - x0 + 1));
        var height = Math.max(1, Math.min(2048, y1 - y0 + 1));
        var key = x0 + ':' + y0 + ':' + width + ':' + height;
        if (key === cells.key) return;
        cells.key = key;
        cells.x = x0;
        cells.y = y0;
        cells.w = width;
        cells.h = height;
        for (var t = 0; t < targets.length; t++) {
          gl.bindTexture(gl.TEXTURE_2D, targets[t].texture);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        }
        fresh = true;
      }

      function stepCells(decay) {
        var s = settings;
        var source = targets[current];
        var target = targets[1 - current];
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
        gl.viewport(0, 0, cells.w, cells.h);
        gl.disable(gl.BLEND);
        gl.useProgram(cellShader.program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, source.texture);
        gl.uniform1i(cu.uPrev, 0);
        gl.uniform2f(cu.uResolution, canvas.width, canvas.height);
        gl.uniform1f(cu.uTime, patternTime());
        gl.uniform1f(cu.uPixelSize, s.pixelSize * view.ratio);
        gl.uniform1f(cu.uScale, s.patternScale);
        gl.uniform1f(cu.uDensity, s.density);
        gl.uniform1i(cu.uEnableRipples, 1);
        gl.uniform1f(cu.uRippleSpeed, s.rippleSpeed);
        gl.uniform1f(cu.uRippleThickness, s.rippleThickness);
        gl.uniform1f(cu.uRippleIntensity, s.rippleIntensityScale);
        gl.uniform2fv(cu.uClickPos, clickPos);
        gl.uniform1fv(cu.uClickAge, clickAge);
        gl.uniform2i(cu.uOrigin, cells.x, cells.y);
        gl.uniform2f(cu.uDrift, driftX, driftY);
        gl.uniform1i(cu.uHover, s.hover);
        gl.uniform2f(cu.uMouse, mouse.x, mouse.y);
        gl.uniform1f(cu.uMouseRadius, s.hoverRadius * view.ratio);
        gl.uniform1f(cu.uMousePresence, presence);
        gl.uniform1f(cu.uIntro, 1.0);
        gl.uniform1f(cu.uDecay, decay);
        gl.uniform1f(cu.uFresh, fresh ? 1 : 0);
        gl.bindVertexArray(vao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        current = 1 - current;
        fresh = false;
      }

      function draw() {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.BLEND);
        gl.useProgram(mainShader.program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, targets[current].texture);
        gl.uniform1i(mu.uCells, 0);
        gl.uniform3f(mu.uColor, theme.color[0], theme.color[1], theme.color[2]);
        gl.uniform3f(mu.uAccent, theme.accent[0], theme.accent[1], theme.accent[2]);
        gl.uniform2f(mu.uResolution, canvas.width, canvas.height);
        gl.uniform1f(mu.uTime, patternTime());
        gl.uniform1f(mu.uClock, clock);
        gl.uniform1f(mu.uPixelSize, settings.pixelSize * view.ratio);
        gl.uniform1f(mu.uPixelJitter, settings.pixelSizeJitter);
        gl.uniform1f(mu.uEdgeFade, settings.edgeFade);
        gl.uniform1i(mu.uShapeType, settings.shape);
        gl.uniform2i(mu.uOrigin, cells.x, cells.y);
        gl.uniform2i(mu.uCellCount, cells.w, cells.h);
        gl.uniform1f(mu.uSoftness, settings.softness);
        gl.uniform1f(mu.uSmoothing, settings.smoothing);
        gl.uniform1f(mu.uGlow, settings.glow);
        gl.uniform1f(mu.uTwinkle, reduce ? 0 : settings.twinkle);
        gl.uniform1f(mu.uLightMode, theme.light);
        gl.uniform1f(mu.uTransparent, 1.0);
        gl.uniform1f(mu.uNoise, settings.noiseAmount);
        gl.uniform1i(mu.uHover, settings.hover);
        gl.uniform1f(mu.uTilted, 0.0);
        gl.bindVertexArray(vao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindVertexArray(null);
      }

      function frame(now) {
        raf = 0;
        if (state.lost || state.cleaned || !state.visible || document.hidden || state.paused) return;
        var dt = last ? clamp((now - last) / 1000, 0, 1 / 20) : 0;
        last = now;
        if (!reduce) elapsed += dt;
        clock += dt;
        if (!reduce && settings.drift) {
          var angle = (settings.driftAngle * Math.PI) / 180;
          driftX += Math.cos(angle) * settings.drift * dt * 0.05;
          driftY += Math.sin(angle) * settings.drift * dt * 0.05;
        }
        for (var k = 0; k < MAX_CLICKS; k++) clickAge[k] = (clock - clickAt[k]) * 0.5;
        var targetX = pointer.x * view.ratio;
        var targetY = (view.height - pointer.y) * view.ratio;
        var follow = 1 - Math.exp(-dt / 0.08);
        if (pointer.inside) {
          mouse.x += (targetX - mouse.x) * follow;
          mouse.y += (targetY - mouse.y) * follow;
        }
        presence += ((pointer.inside ? 1 : 0) - presence) * (1 - Math.exp(-dt / 0.25));
        layoutCells();
        var decay = settings.hover ? Math.exp(-dt / 0.45) : 0;
        stepCells(decay);
        draw();
        var busy = !reduce && (settings.speed !== 0 || settings.drift !== 0 || settings.twinkle > 0);
        busy = busy || presence > 0.001 || pointer.inside;
        for (var k2 = 0; k2 < MAX_CLICKS; k2++) busy = busy || (clickPos[k2 * 2] >= 0 && clickAge[k2] < 8);
        if (busy) raf = requestAnimationFrame(frame);
        else last = 0;
      }

      function wake() {
        if (state.lost || state.cleaned || state.paused || !state.visible || document.hidden) return;
        if (!raf) {
          last = 0;
          raf = requestAnimationFrame(frame);
        }
      }

      function resize() {
        if (state.lost || state.cleaned) return;
        view.width = Math.max(1, box.clientWidth);
        view.height = Math.max(1, box.clientHeight);
        view.ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.round(view.width * view.ratio));
        canvas.height = Math.max(1, Math.round(view.height * view.ratio));
        if (!mouse.ready) {
          mouse.ready = true;
          mouse.x = canvas.width / 2;
          mouse.y = canvas.height / 2;
        }
        layoutCells();
        stepCells(0);
        draw();
        wake();
      }

      function locate(e) {
        var r = box.getBoundingClientRect();
        var x = e.clientX - r.left;
        var y = e.clientY - r.top;
        return { x: x, y: y, inside: x >= 0 && y >= 0 && x <= r.width && y <= r.height };
      }

      function addRipple(x, y) {
        clickPos[clickIndex * 2] = x * view.ratio;
        clickPos[clickIndex * 2 + 1] = (view.height - y) * view.ratio;
        clickAt[clickIndex] = clock;
        clickAge[clickIndex] = 0;
        clickIndex = (clickIndex + 1) % MAX_CLICKS;
        wake();
      }

      function onMove(e) {
        var p = locate(e);
        var was = pointer.inside;
        pointer.inside = p.inside;
        if (p.inside) {
          pointer.x = p.x;
          pointer.y = p.y;
          if (!was) {
            mouse.x = p.x * view.ratio;
            mouse.y = (view.height - p.y) * view.ratio;
          }
          if (state.paused) draw();
        }
        if (p.inside || was) wake();
      }
      function onDown(e) {
        if (state.paused) return;
        var p = locate(e);
        if (!p.inside) return;
        addRipple(p.x, p.y);
        emit('pixel_blast · ripple at ' + Math.round(p.x) + ',' + Math.round(p.y) + ' · ' + SHAPE_NAMES[settings.shape]);
      }
      function onLeave() {
        pointer.inside = false;
        wake();
      }
      function onVisibility() {
        last = 0;
        if (!document.hidden) wake();
      }
      function onLost(e) {
        e.preventDefault();
        state.lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
        emit('pixel_blast · WebGL context lost');
      }

      function updateChip() {
        var label = SHAPE_NAMES[settings.shape] + ' · density ' + settings.density.toFixed(2) + ' · ' + HOVER_NAMES[settings.hover].toLowerCase();
        if (chipState) chipState.textContent = label;
        if (shapeBtn) shapeBtn.textContent = 'Shape: ' + SHAPE_NAMES[settings.shape].charAt(0).toUpperCase() + SHAPE_NAMES[settings.shape].slice(1);
        if (densityBtn) densityBtn.textContent = 'Density: ' + settings.density.toFixed(2);
        if (hoverBtn) hoverBtn.textContent = 'Hover: ' + HOVER_NAMES[settings.hover];
        if (pauseBtn) {
          pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', state.paused);
        }
      }

      function onShape() {
        settings.shape = (settings.shape + 1) % SHAPE_NAMES.length;
        updateChip();
        draw();
        emit('pixel_blast · shape ' + SHAPE_NAMES[settings.shape]);
      }
      function onDensity() {
        settings.densityIdx = (settings.densityIdx + 1) % DENSITIES.length;
        settings.density = DENSITIES[settings.densityIdx];
        updateChip();
        draw();
        emit('pixel_blast · density ' + settings.density.toFixed(2));
      }
      function onHover() {
        var idx = HOVER_CYCLE.indexOf(settings.hover);
        settings.hover = HOVER_CYCLE[(idx + 1) % HOVER_CYCLE.length];
        updateChip();
        draw();
        emit('pixel_blast · hover ' + HOVER_NAMES[settings.hover].toLowerCase());
      }
      function onPause() {
        state.paused = !state.paused;
        if (state.paused) {
          cancelAnimationFrame(raf);
          raf = 0;
        } else {
          last = 0;
          wake();
        }
        updateChip();
        emit('pixel_blast · ' + (state.paused ? 'paused' : 'running'));
      }
      function onReset() {
        settings.shape = 0;
        settings.densityIdx = 1;
        settings.density = 1.0;
        settings.hover = 2;
        elapsed = 0;
        clock = 0;
        driftX = 0;
        driftY = 0;
        presence = 0;
        pointer.inside = false;
        clickPos.fill(-1);
        clickAt.fill(0);
        clickAge.fill(0);
        clickIndex = 0;
        fresh = true;
        state.paused = false;
        last = 0;
        updateChip();
        layoutCells();
        stepCells(0);
        draw();
        wake();
        emit('pixel_blast · reset');
      }

      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function () { resize(); }) : null;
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
        ? new MutationObserver(function () { if (readTheme()) { if (state.paused) draw(); } })
        : null;
      if (mo) {
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'class', 'style'] });
        if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'class', 'style'] });
      }
      var themeTimer = setInterval(function () {
        if (readTheme() && state.paused) draw();
      }, 600);

      box.addEventListener('pointermove', onMove, { passive: true });
      box.addEventListener('pointerdown', onDown, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);
      document.addEventListener('visibilitychange', onVisibility);
      if (shapeBtn) shapeBtn.addEventListener('click', onShape);
      if (densityBtn) densityBtn.addEventListener('click', onDensity);
      if (hoverBtn) hoverBtn.addEventListener('click', onHover);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      readTheme();
      updateChip();
      resize();
      emit('pixel_blast · ready · hover reveals pixels, click ripples');

      return function cleanup() {
        if (state.cleaned) return;
        state.cleaned = true;
        cancelAnimationFrame(raf);
        raf = 0;
        clearInterval(themeTimer);
        if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
        if (io) io.disconnect();
        if (mo) mo.disconnect();
        box.removeEventListener('pointermove', onMove);
        box.removeEventListener('pointerdown', onDown);
        box.removeEventListener('pointerleave', onLeave);
        canvas.removeEventListener('webglcontextlost', onLost);
        document.removeEventListener('visibilitychange', onVisibility);
        if (shapeBtn) shapeBtn.removeEventListener('click', onShape);
        if (densityBtn) densityBtn.removeEventListener('click', onDensity);
        if (hoverBtn) hoverBtn.removeEventListener('click', onHover);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          for (var t = 0; t < targets.length; t++) {
            gl.deleteTexture(targets[t].texture);
            gl.deleteFramebuffer(targets[t].framebuffer);
          }
          gl.deleteVertexArray(vao);
          gl.deleteProgram(cellShader.program);
          gl.deleteProgram(mainShader.program);
        }
      };
    }
  };
})();

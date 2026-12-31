/* SerumUI — Round 08 WebGL2 demo: Grid Scan
 * Adapted from React Bits (GridScan) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var MAX_PINGS = 4;
  var PING_LIFE = 2.4;
  var EYE_DISTANCE = 1.25;
  var STYLES = { solid: 0, dashed: 1, dotted: 2 };
  var STYLE_ORDER = ['solid', 'dashed', 'dotted'];

  var VERTEX = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  var ROOM = `#version 300 es
precision highp float;
precision highp int;
uniform float uAspect;
uniform float uPixel;
uniform vec3 uEye;
uniform float uDepth;
uniform vec3 uCell;
uniform float uThick;
uniform float uDot;
uniform int uStyle;
uniform vec3 uLineColor;
uniform vec3 uScanColor;
uniform vec3 uCoreColor;
uniform float uFade;
uniform float uScanZ;
uniform float uScanDir;
uniform float uScanAlpha;
uniform float uScanWidth;
uniform float uTrail;
uniform float uReveal;
uniform float uPoints;
uniform float uReflect;
uniform float uHaze;
uniform float uShade;
uniform float uLight;
uniform vec4 uPing[4];
uniform float uPingAlpha[4];
uniform vec4 uHover;
uniform float uTime;
in vec2 vUv;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outGlow;

struct Light {
  float grid;
  float fade;
  float core;
  float trail;
  float spill;
  float ping;
  float wake;
  float reveal;
};

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec2 hash2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}

float lines(float across, float along, float period, float dash, float fa, float fb) {
  float u = across / period;
  float du = fa / period;
  float d = abs(fract(u + 0.5) - 0.5) / max(du, 1e-5);
  float dense = smoothstep(0.1, 0.4, du);
  if (uStyle == 2) {
    float c = along / dash * 5.0;
    float dc = fb / dash * 5.0;
    float e = abs(fract(c + 0.5) - 0.5) / max(dc, 1e-5);
    float cov = clamp(uThick + 1.0 - length(vec2(d, e)), 0.0, 1.0);
    float mean = min(1.0, 3.1416 * (uThick + 0.5) * (uThick + 0.5) * du * dc);
    return mix(cov, mean, max(dense, smoothstep(0.1, 0.4, dc)));
  }
  float cov = clamp(uThick + 0.5 - d, 0.0, 1.0);
  float mean = min(1.0, 2.0 * uThick * du);
  if (uStyle == 1) {
    float c = along / dash * 4.0;
    float dc = fb / dash * 4.0;
    float e = abs(fract(c + 0.5) - 0.5);
    float m = clamp((0.25 - e) / max(dc, 1e-5) + 0.5, 0.0, 1.0);
    cov *= mix(m, 0.5, smoothstep(0.1, 0.4, dc));
    mean *= 0.5;
  }
  return mix(cov, mean, dense);
}

float depthFade(float z) {
  float n = clamp(z / uDepth, 0.0, 1.0);
  return mix(1.0, (exp(-3.0 * n) - 0.0497871) / 0.9502129, uFade);
}

vec3 project(vec3 eye, vec3 o, int face, float plane) {
  vec3 d = o - eye;
  float t = face == 0 ? (plane - o.x) / d.x : (face == 1 ? (plane - o.y) / d.y : (plane - o.z) / d.z);
  return o + d * t;
}

void trace(vec3 o, vec3 d, out int face, out float plane, out vec3 h) {
  float sx = d.x > 0.0 ? 0.5 * uAspect : -0.5 * uAspect;
  float sy = d.y > 0.0 ? 0.5 : -0.5;
  float tx = abs(d.x) > 1e-6 ? (sx - o.x) / d.x : 1e9;
  float ty = abs(d.y) > 1e-6 ? (sy - o.y) / d.y : 1e9;
  float t = (uDepth - o.z) / d.z;
  face = 2;
  plane = uDepth;
  if (tx < t) {
    face = 0;
    plane = sx;
    t = tx;
  }
  if (ty < t) {
    face = 1;
    plane = sy;
    t = ty;
  }
  h = o + d * t;
}

vec2 faceUv(vec3 h, int face) {
  if (face == 0) return vec2(h.z, h.y + 0.5);
  if (face == 1) return vec2(h.x + 0.5 * uAspect, h.z);
  return vec2(h.x + 0.5 * uAspect, h.y + 0.5);
}

Light illuminate(vec3 h, int face, vec2 uv, vec2 foot, float blur) {
  Light l;
  vec2 cell = face == 0 ? uCell.zy : (face == 1 ? uCell.xz : uCell.xy);
  vec2 f = foot * blur;
  float minor = max(lines(uv.x, uv.y, cell.x, cell.y, f.x, f.y), lines(uv.y, uv.x, cell.y, cell.x, f.y, f.x));
  float major = max(
    lines(uv.x, uv.y, cell.x * 4.0, cell.y, f.x, f.y),
    lines(uv.y, uv.x, cell.y * 4.0, cell.x, f.y, f.x)
  );
  l.grid = max(minor * 0.75, major) / blur;
  float z = h.z;
  l.fade = depthFade(z);
  l.reveal = smoothstep(uReveal, uReveal - 0.2, z);
  float zFoot = face == 0 ? f.x : (face == 1 ? f.y : 0.0);
  float width = max(uScanWidth, zFoot * 1.1);
  float dz = z - uScanZ;
  l.core = exp(-dz * dz / (width * width)) * (face == 2 ? 0.45 : 1.0) * uScanAlpha;
  float behind = -dz * uScanDir;
  l.trail = exp(-max(behind, 0.0) / uTrail) * smoothstep(-width, width * 0.5, behind) * uScanAlpha;
  l.spill = exp(-dz * dz / 0.05) * uScanAlpha;
  l.ping = 0.0;
  l.wake = 0.0;
  for (int i = 0; i < 4; i++) {
    float alpha = uPingAlpha[i];
    if (alpha <= 0.0) continue;
    float dist = length(h - uPing[i].xyz) - uPing[i].w;
    l.ping += exp(-dist * dist / 0.0012) * alpha;
    l.wake += exp(min(dist, 0.0) / 0.22) * smoothstep(0.03, -0.03, dist) * alpha;
  }
  return l;
}

void over(inout vec4 acc, vec3 color, float alpha) {
  alpha = clamp(alpha, 0.0, 1.0);
  acc = vec4(color * alpha, alpha) + acc * (1.0 - alpha);
}

void paint(inout vec4 color, inout float energy, Light l, float gain, float lift, float hover) {
  float base = l.grid * l.fade * l.reveal * lift;
  float far = l.fade * l.reveal * gain;
  float lit = l.grid * (l.core * 1.2 + l.trail * 0.75 + l.ping * 1.4 + l.wake * 0.5 + hover * 0.5) * far;
  float sheen = (l.core * 0.14 + l.spill * 0.05 + l.trail * 0.03 + l.ping * 0.2 + l.wake * 0.04) * far;
  float laser = (l.core + l.ping * 0.35) * far;
  over(color, uLineColor, base);
  over(color, uScanColor, sheen);
  over(color, uScanColor, lit);
  over(color, uCoreColor, laser * 0.9);
  energy += laser * 0.9 + lit * 0.5;
}

void main() {
  vec3 p = vec3((vUv.x - 0.5) * uAspect, vUv.y - 0.5, 0.0);
  vec3 d = p - uEye;
  int face;
  float plane;
  vec3 h;
  trace(p, d, face, plane, h);
  vec3 hx = project(uEye, p + vec3(uPixel, 0.0, 0.0), face, plane);
  vec3 hy = project(uEye, p + vec3(0.0, uPixel, 0.0), face, plane);
  vec2 uv = faceUv(h, face);
  vec2 ux = faceUv(hx, face) - uv;
  vec2 uy = faceUv(hy, face) - uv;
  vec2 foot = vec2(length(vec2(ux.x, uy.x)), length(vec2(ux.y, uy.y)));
  Light l = illuminate(h, face, uv, foot, 1.0);

  vec4 color = vec4(0.0);
  float energy = 0.0;

  if (uShade > 0.0) {
    vec2 gaps = face == 0
      ? vec2(0.5 - abs(h.y), uDepth - h.z)
      : (face == 1 ? vec2(0.5 * uAspect - abs(h.x), uDepth - h.z) : vec2(0.5 * uAspect - abs(h.x), 0.5 - abs(h.y)));
    vec2 crease = 1.0 - exp(-max(gaps, 0.0) / 0.16);
    float occlusion = crease.x * crease.y;
    float lamp = 1.0 / (1.0 + h.z * h.z * 0.9);
    float tilt = face == 1 ? (plane < 0.0 ? 1.1 : 0.85) : (face == 2 ? 0.8 : 1.0);
    float glowSpill = (l.spill * 0.5 + l.trail * 0.12) * l.reveal * l.fade;
    if (uLight > 0.5) {
      float shadow = (1.0 - lamp * tilt) * 0.09 + (1.0 - occlusion) * 0.2;
      over(color, vec3(0.0), shadow * uShade * l.reveal * l.fade);
    } else {
      over(color, vec3(1.0), lamp * tilt * occlusion * 0.11 * uShade * l.reveal * l.fade);
    }
    over(color, uScanColor, glowSpill * uShade * occlusion * 0.35);
  }

  if (face == 1 && plane < 0.0 && uReflect > 0.0) {
    vec3 mirror = vec3(uEye.x, -1.0 - uEye.y, uEye.z);
    vec3 r = h - mirror;
    int face2;
    float plane2;
    vec3 h2;
    trace(h, r, face2, plane2, h2);
    vec2 uv2 = faceUv(h2, face2);
    vec2 ux2 = faceUv(project(mirror, hx, face2, plane2), face2) - uv2;
    vec2 uy2 = faceUv(project(mirror, hy, face2, plane2), face2) - uv2;
    vec2 foot2 = vec2(length(vec2(ux2.x, uy2.x)), length(vec2(ux2.y, uy2.y)));
    float travel = length(h2 - h);
    Light m = illuminate(h2, face2, uv2, foot2, 1.0 + travel * 4.0);
    m.reveal *= l.reveal;
    float grazing = 1.0 - normalize(r).y;
    float gain = (0.3 + 0.7 * grazing * grazing * grazing * grazing) * uReflect * exp(-travel * 1.1) * (uLight > 0.5 ? 0.6 : 1.0);
    float reflected = 0.0;
    paint(color, reflected, m, gain, 0.0, 0.0);
    energy += reflected * 0.6;
  }

  vec3 near = h - uHover.xyz;
  float hover = exp(-dot(near, near) / 0.08) * uHover.w;
  paint(color, energy, l, 1.0, 1.0, hover);

  if (uPoints > 0.5) {
    vec2 cell = face == 0 ? uCell.zy : (face == 1 ? uCell.xz : uCell.xy);
    vec2 spacing = cell / 2.5;
    vec2 q = uv / spacing;
    vec2 id = floor(q);
    vec2 seed = id + vec2(float(face) * 13.7 + plane * 5.3, float(face) * 3.1);
    vec2 delta = (q - id - (0.2 + 0.6 * hash2(seed))) * spacing;
    float det = ux.x * uy.y - ux.y * uy.x;
    vec2 s = vec2(delta.x * uy.y - delta.y * uy.x, ux.x * delta.y - ux.y * delta.x) / det;
    float radius = uDot * mix(1.0, 0.55, clamp(h.z / uDepth, 0.0, 1.0));
    float spot = clamp(radius + 0.5 - length(s), 0.0, 1.0);
    float gap = min(spacing.x / foot.x, spacing.y / foot.y);
    float r = hash(seed + 7.7);
    float flicker = 0.75 + 0.25 * sin(uTime * (3.0 + r * 5.0) + r * 40.0);
    float dots = spot * smoothstep(5.0, 10.0, gap) * smoothstep(0.25, 0.6, r) * (0.3 + 0.7 * r * r) * flicker;
    float hot = l.core * 2.5 + l.ping * 1.6;
    float warm = l.trail * l.trail * 1.3 + l.wake * 0.6 + hover * 1.3;
    float spark = dots * (hot + warm) * l.fade * l.reveal;
    over(color, mix(uScanColor, uCoreColor, clamp(hot / max(hot + warm, 1e-4), 0.0, 1.0)), spark);
    energy += spark * 0.9;
  }

  if (uHaze > 0.0 && uScanAlpha > 0.0 && uScanZ > 0.0 && h.z > uScanZ) {
    vec3 c = p + d * (uScanZ / d.z);
    float grain = hash(floor(c.xy * 180.0) + floor(uTime * 24.0) * 7.0);
    float edge = min(0.5 * uAspect - abs(c.x), 0.5 - abs(c.y));
    float rim = exp(-edge / 0.06);
    float veil = uHaze * uScanAlpha * (0.45 + 0.9 * grain) * (0.55 + rim * 1.6);
    over(color, uScanColor, veil * depthFade(uScanZ) * l.reveal);
  }

  energy = clamp(energy, 0.0, 1.0);
  outColor = color;
  outGlow = vec4(uScanColor * energy, energy);
}`;

  var DOWN = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTexel;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec2 o = uTexel;
  outColor = 0.25 * (
    texture(uSource, vUv + vec2(-o.x, -o.y)) +
    texture(uSource, vUv + vec2(o.x, -o.y)) +
    texture(uSource, vUv + vec2(-o.x, o.y)) +
    texture(uSource, vUv + vec2(o.x, o.y))
  );
}`;

  var BLUR = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uStep;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec4 sum = texture(uSource, vUv) * 0.1964825501511404;
  sum += (texture(uSource, vUv + uStep * 1.411764705882353) + texture(uSource, vUv - uStep * 1.411764705882353)) * 0.2969069646728344;
  sum += (texture(uSource, vUv + uStep * 3.2941176470588234) + texture(uSource, vUv - uStep * 3.2941176470588234)) * 0.09447039785044732;
  sum += (texture(uSource, vUv + uStep * 5.176470588235294) + texture(uSource, vUv - uStep * 5.176470588235294)) * 0.010381362401148057;
  outColor = sum;
}`;

  var COMPOSITE = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uGlow;
in vec2 vUv;
out vec4 outColor;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
void main() {
  vec4 scene = texture(uScene, vUv);
  vec4 bloom = texture(uBloom, vUv) * uGlow;
  bloom.a = min(bloom.a, 1.0);
  bloom.rgb = min(bloom.rgb, vec3(bloom.a));
  vec4 color = scene + bloom * (1.0 - scene.a);
  float noise = (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  color.a = clamp(color.a + noise, 0.0, 1.0);
  color.rgb = clamp(color.rgb + noise, vec3(0.0), vec3(color.a));
  outColor = color;
}`;

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function mix3(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  function compile(gl, type, source) {
    var shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  }

  function link(gl, fragmentSource) {
    var vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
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
    var count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < count; i++) {
      var info = gl.getActiveUniform(program, i);
      if (!info) continue;
      var name = info.name.replace(/\[0\]$/, '');
      uniforms[name] = gl.getUniformLocation(program, info.name);
    }
    return { program: program, uniforms: uniforms };
  }

  function createTarget(gl) {
    var texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { texture: texture, width: 0, height: 0 };
  }

  function sizeTarget(gl, target, width, height) {
    if (target.width === width && target.height === height) return;
    target.width = width;
    target.height = height;
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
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
    var accent = parse(cs.getPropertyValue('--accent'), [0.88, 0.14, 0.14]);
    var link = parse(cs.getPropertyValue('--link'), [0.576, 0.729, 0.929]);
    var text = parse(cs.getPropertyValue('--text'), [0.953, 0.945, 0.929]);
    var bgKey = (cs.getPropertyValue('--sunken') || '').trim() || (cs.getPropertyValue('--bg') || '').trim();
    var bg = parse(bgKey || '#030304', [0.012, 0.012, 0.016]);
    var luma = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2];
    var light = luma > 0.55;
    var lineRgb, scanRgb;
    if (light) {
      lineRgb = mix3([0.82, 0.82, 0.86], accent, 0.18);
      scanRgb = mix3(link, [0.02, 0.52, 0.82], 0.55);
    } else {
      lineRgb = [
        clamp(bg[0] * 0.4 + accent[0] * 0.34 + link[0] * 0.05 + text[0] * 0.04, 0, 1),
        clamp(bg[1] * 0.4 + accent[1] * 0.34 + link[1] * 0.05 + text[1] * 0.04, 0, 1),
        clamp(bg[2] * 0.4 + accent[2] * 0.34 + link[2] * 0.05 + text[2] * 0.04, 0, 1)
      ];
      scanRgb = mix3(link, [0.49, 0.827, 0.988], 0.5);
    }
    var coreRgb = light ? scanRgb : scanRgb.map(function (c) { return c + (1 - c) * 0.65; });
    return {
      line: lineRgb,
      scan: scanRgb,
      core: coreRgb,
      light: light,
      sig: accent.join(',') + '|' + link.join(',') + '|' + text.join(',') + '|' + bg.join(',')
    };
  }

  window.V04_DEMOS.grid_scan = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Grid Scan WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Grid Scan · 3D corridor beam</span>' +
              '<span class="v7-chip" data-chip-state>SWEEP · 8 CELLS</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">GRID SCAN SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-style>Style: Solid</button>' +
          '<button type="button" class="v7-btn on" data-points>Points: On</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>hover to look around &amp; light the nodes · click to ping the corridor · adapts to active Serum pack</div>' +
      '</div>';
    },

    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var styleBtn = root.querySelector('[data-style]');
      var pointsBtn = root.querySelector('[data-points]');
      var pauseBtn = root.querySelector('[data-pause]');
      var resetBtn = root.querySelector('[data-reset]');
      var chipState = root.querySelector('[data-chip-state]');
      var emit = typeof out === 'function' ? out : function () {};
      if (!box || !canvas) return function () {};

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
      } catch (e) { gl = null; }
      var room = null, down = null, blur = null, composite = null;
      if (gl) {
        room = link(gl, ROOM);
        down = link(gl, DOWN);
        blur = link(gl, BLUR);
        composite = link(gl, COMPOSITE);
      }
      if (!gl || !room || !down || !blur || !composite) {
        if (gl && !gl.isContextLost()) {
          [room, down, blur, composite].forEach(function (p) { if (p) gl.deleteProgram(p.program); });
        }
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Grid Scan native Blood component remains available via <code>serumui.components.grid_scan</code>.</div>';
        emit('grid_scan — WebGL2 fallback active');
        return function () {};
      }

      var vao = gl.createVertexArray();
      var scene = createTarget(gl);
      var light = createTarget(gl);
      var bloomA = createTarget(gl);
      var bloomB = createTarget(gl);
      var sceneBuffer = gl.createFramebuffer();
      var bloomBufferA = gl.createFramebuffer();
      var bloomBufferB = gl.createFramebuffer();

      var parse = makeColorProbe();
      var theme = readTheme(parse);
      var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

      function defaults() {
        return {
          cells: 8, thickness: 1, style: 'solid', depth: 3, depthFade: 0.6, parallax: 1,
          points: true, reflection: 0.35, shading: 0.7, direction: 'forward', duration: 2.4,
          delay: 1.6, scanWidth: 1, trail: 0.5, glow: 0.6, autoScan: true, interactive: true
        };
      }

      var s = defaults();
      var view = { width: 1, height: 1, ratio: 1 };
      var eye = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, f: EYE_DISTANCE, vf: 0, tf: EYE_DISTANCE };
      var pointer = { x: 0, y: 0, inside: false };
      var look = { x: 0, y: 0, held: false };
      var hover = { x: 0, y: 0, z: 0, strength: 0, ready: false };
      var scan = { z: 0, dir: 1, alpha: 0, start: 0, sweeps: 0, waiting: false };
      var pings = [];
      var pingData = new Float32Array(MAX_PINGS * 4);
      var pingAlpha = new Float32Array(MAX_PINGS);
      var time = 0;
      var paused = false;
      var raf = 0;
      var last = 0;
      var visible = true;
      var lost = false;
      var alive = true;

      function roomSize() {
        var aspect = view.width / view.height;
        var cy = 1 / Math.round(s.cells);
        var cx = aspect / Math.max(1, Math.round(aspect / cy));
        var roomDepth = Math.max(cy, Math.round(s.depth / cy) * cy);
        return { aspect: aspect, cx: cx, cy: cy, roomDepth: roomDepth };
      }

      function castRay(u, v) {
        var size = roomSize();
        var aspect = size.aspect;
        var px = (u - 0.5) * aspect;
        var py = v - 0.5;
        var dx = px - eye.x;
        var dy = py - eye.y;
        var dz = eye.f;
        var sx = dx > 0 ? 0.5 * aspect : -0.5 * aspect;
        var sy = dy > 0 ? 0.5 : -0.5;
        var t = size.roomDepth / dz;
        if (Math.abs(dx) > 1e-6) t = Math.min(t, (sx - px) / dx);
        if (Math.abs(dy) > 1e-6) t = Math.min(t, (sy - py) / dy);
        return { x: px + dx * t, y: py + dy * t, z: dz * t };
      }

      function startSweep() {
        scan.dir = s.direction === 'backward' || (s.direction === 'pingpong' && scan.sweeps % 2 === 1) ? -1 : 1;
        scan.start = time;
        scan.waiting = false;
        scan.sweeps += 1;
      }

      function primeScan() {
        scan = { z: 0, dir: 1, alpha: 0, start: 0, sweeps: 1, waiting: false };
        if (!reduce) scan.start = time - 0.52 * s.duration;
      }

      function updateScan(roomDepth) {
        if (reduce) {
          scan.dir = 1;
          scan.z = 0.52 * (roomDepth + 0.3) - 0.15;
          scan.alpha = 1;
          return;
        }
        if (scan.sweeps === 0 && !scan.waiting) {
          scan.waiting = true;
          scan.start = time;
          scan.alpha = 0;
        }
        if (scan.waiting) {
          scan.alpha = 0;
          if (s.autoScan && time - scan.start >= s.delay) startSweep();
          return;
        }
        var k = (time - scan.start) / s.duration;
        if (k >= 1) {
          scan.waiting = true;
          scan.start = time;
          scan.alpha = 0;
          return;
        }
        var kc = Math.max(0, k);
        var travel = kc * (roomDepth + 0.3) - 0.15;
        scan.z = scan.dir > 0 ? travel : roomDepth - travel;
        scan.alpha = Math.min(1, kc / 0.12) * Math.min(1, (1 - kc) / 0.12);
      }

      function updateEye(dt) {
        var steps = Math.max(1, Math.ceil(dt / (1 / 120)));
        var h = dt / steps;
        for (var i = 0; i < steps; i++) {
          eye.vx += ((eye.tx - eye.x) * 42 - eye.vx * 11) * h;
          eye.vy += ((eye.ty - eye.y) * 42 - eye.vy * 11) * h;
          eye.vf += ((eye.tf - eye.f) * 42 - eye.vf * 11) * h;
          eye.x += eye.vx * h;
          eye.y += eye.vy * h;
          eye.f += eye.vf * h;
        }
      }

      function setLook(nx, ny, held) {
        look.x = clamp(nx, -1, 1);
        look.y = clamp(ny, -1, 1);
        look.held = held;
      }

      function aimEye() {
        var aspect = view.width / view.height;
        var drift = reduce ? 0 : 1;
        var nx = look.held ? look.x : (Math.sin(time * 0.21) * 0.2 + Math.sin(time * 0.083 + 1.3) * 0.12) * drift;
        var ny = look.held ? look.y : Math.sin(time * 0.17 + 2.1) * 0.16 * drift;
        eye.tx = nx * s.parallax * 0.22 * aspect;
        eye.ty = ny * s.parallax * 0.22;
      }

      function draw() {
        if (lost || !alive) return;
        theme = readTheme(parse);
        var size = roomSize();
        var aspect = size.aspect;
        var cx = size.cx, cy = size.cy, roomDepth = size.roomDepth;
        var coreRgb = theme.core;
        var ru = room.uniforms;
        gl.bindVertexArray(vao);
        gl.disable(gl.BLEND);
        gl.bindFramebuffer(gl.FRAMEBUFFER, sceneBuffer);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(room.program);
        gl.uniform1f(ru.uAspect, aspect);
        gl.uniform1f(ru.uPixel, 1 / canvas.height);
        gl.uniform3f(ru.uEye, eye.x, eye.y, -eye.f);
        gl.uniform1f(ru.uDepth, roomDepth);
        gl.uniform3f(ru.uCell, cx, cy, cy);
        gl.uniform1f(ru.uThick, s.thickness * view.ratio * 0.5);
        gl.uniform1f(ru.uDot, 1.8 * view.ratio);
        gl.uniform1i(ru.uStyle, STYLES[s.style] || 0);
        gl.uniform3fv(ru.uLineColor, theme.line);
        gl.uniform3fv(ru.uScanColor, theme.scan);
        gl.uniform3fv(ru.uCoreColor, coreRgb);
        gl.uniform1f(ru.uFade, s.depthFade);
        gl.uniform1f(ru.uScanZ, scan.z);
        gl.uniform1f(ru.uScanDir, scan.dir);
        gl.uniform1f(ru.uScanAlpha, scan.alpha);
        gl.uniform1f(ru.uScanWidth, 0.006 * s.scanWidth);
        gl.uniform1f(ru.uTrail, 0.04 + s.trail * 1.1);
        gl.uniform1f(ru.uReveal, 1e4);
        gl.uniform1f(ru.uPoints, s.points ? 1 : 0);
        gl.uniform1f(ru.uReflect, s.reflection);
        gl.uniform1f(ru.uHaze, theme.light ? 0.03 : 0.05);
        gl.uniform1f(ru.uShade, s.shading);
        gl.uniform1f(ru.uLight, theme.light ? 1 : 0);
        gl.uniform4fv(ru.uPing, pingData);
        gl.uniform1fv(ru.uPingAlpha, pingAlpha);
        gl.uniform4f(ru.uHover, hover.x, hover.y, hover.z, hover.strength);
        gl.uniform1f(ru.uTime, time);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        var glowing = s.glow > 0;
        if (glowing) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, bloomBufferA);
          gl.viewport(0, 0, bloomA.width, bloomA.height);
          gl.useProgram(down.program);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, light.texture);
          gl.uniform1i(down.uniforms.uSource, 0);
          gl.uniform2f(down.uniforms.uTexel, 1 / light.width, 1 / light.height);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          var spread = (2.2 * view.ratio) / 2;
          gl.useProgram(blur.program);
          gl.uniform1i(blur.uniforms.uSource, 0);
          gl.bindFramebuffer(gl.FRAMEBUFFER, bloomBufferB);
          gl.bindTexture(gl.TEXTURE_2D, bloomA.texture);
          gl.uniform2f(blur.uniforms.uStep, spread / bloomA.width, 0);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.bindFramebuffer(gl.FRAMEBUFFER, bloomBufferA);
          gl.bindTexture(gl.TEXTURE_2D, bloomB.texture);
          gl.uniform2f(blur.uniforms.uStep, 0, spread / bloomA.height);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(composite.program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, scene.texture);
        gl.uniform1i(composite.uniforms.uScene, 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, bloomA.texture);
        gl.uniform1i(composite.uniforms.uBloom, 1);
        gl.uniform1f(composite.uniforms.uGlow, glowing ? s.glow * (theme.light ? 0.8 : 1.6) : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindVertexArray(null);
      }

      function resize() {
        if (!alive || lost) return;
        view.width = Math.max(1, box.clientWidth);
        view.height = Math.max(1, box.clientHeight);
        view.ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.round(view.width * view.ratio));
        canvas.height = Math.max(1, Math.round(view.height * view.ratio));
        sizeTarget(gl, scene, canvas.width, canvas.height);
        sizeTarget(gl, light, canvas.width, canvas.height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, sceneBuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene.texture, 0);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, light.texture, 0);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
        var bw = Math.max(1, Math.round(canvas.width / 4));
        var bh = Math.max(1, Math.round(canvas.height / 4));
        sizeTarget(gl, bloomA, bw, bh);
        sizeTarget(gl, bloomB, bw, bh);
        gl.bindFramebuffer(gl.FRAMEBUFFER, bloomBufferA);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bloomA.texture, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, bloomBufferB);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bloomB.texture, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        updateScan(roomSize().roomDepth);
        aimEye();
        updateEye(1 / 60);
        draw();
        wake();
      }

      function frame(now) {
        raf = 0;
        if (!alive || lost || !visible || document.hidden || paused) return;
        var dt = last ? clamp((now - last) / 1000, 0.001, 0.05) : 1 / 60;
        last = now;
        time += dt;
        updateScan(roomSize().roomDepth);
        aimEye();
        updateEye(dt);

        var aim = s.interactive && pointer.inside && !reduce ? 1 : 0;
        if (aim) {
          var target = castRay(pointer.x, pointer.y);
          if (!hover.ready) {
            hover.x = target.x; hover.y = target.y; hover.z = target.z;
            hover.ready = true;
          }
          var follow = 1 - Math.exp(-dt / 0.08);
          hover.x += (target.x - hover.x) * follow;
          hover.y += (target.y - hover.y) * follow;
          hover.z += (target.z - hover.z) * follow;
        }
        hover.strength += (aim - hover.strength) * (1 - Math.exp(-dt / 0.25));
        if (!aim && hover.strength < 0.01) { hover.strength = 0; hover.ready = false; }

        for (var i = pings.length - 1; i >= 0; i--) {
          pings[i].age += dt;
          if (pings[i].age > PING_LIFE) pings.splice(i, 1);
        }
        for (var j = 0; j < MAX_PINGS; j++) {
          var ping = pings[j];
          if (!ping) { pingAlpha[j] = 0; continue; }
          var k = ping.age / PING_LIFE;
          pingData[j * 4] = ping.x;
          pingData[j * 4 + 1] = ping.y;
          pingData[j * 4 + 2] = ping.z;
          pingData[j * 4 + 3] = ping.age * 1.15;
          pingAlpha[j] = Math.min(1, ping.age / 0.05) * (1 - k) * (1 - k);
        }

        draw();
        if (!paused && visible && !document.hidden && !lost) raf = requestAnimationFrame(frame);
      }

      function wake() {
        if (!raf && alive && !lost && visible && !document.hidden && !paused && !reduce) {
          raf = requestAnimationFrame(frame);
        }
      }

      function syncUI() {
        if (styleBtn) styleBtn.textContent = 'Style: ' + s.style.charAt(0).toUpperCase() + s.style.slice(1);
        if (pointsBtn) {
          pointsBtn.textContent = 'Points: ' + (s.points ? 'On' : 'Off');
          pointsBtn.classList.toggle('on', s.points);
        }
        if (pauseBtn) {
          pauseBtn.textContent = paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', paused);
        }
        if (chipState) chipState.textContent = (paused ? 'PAUSED' : 'SWEEP') + ' · ' + Math.round(s.cells) + ' CELLS';
      }

      function locate(event) {
        var rect = box.getBoundingClientRect();
        var u = (event.clientX - rect.left) / Math.max(1, rect.width);
        var v = 1 - (event.clientY - rect.top) / Math.max(1, rect.height);
        return { u: u, v: v, inside: u >= 0 && u <= 1 && v >= 0 && v <= 1 };
      }

      function onMove(event) {
        var loc = locate(event);
        pointer.x = loc.u;
        pointer.y = loc.v;
        pointer.inside = loc.inside;
        if (loc.inside) {
          if (s.interactive && !reduce) setLook(loc.u * 2 - 1, loc.v * 2 - 1, true);
          wake();
        } else if (look.held) {
          look.held = false;
          wake();
        }
      }

      function onDown(event) {
        if (event.button !== 0 && event.pointerType === 'mouse') return;
        var loc = locate(event);
        if (!loc.inside || reduce) return;
        if (!paused) {
          var hit = castRay(loc.u, loc.v);
          pings.unshift({ x: hit.x, y: hit.y, z: hit.z, age: 0 });
          if (pings.length > MAX_PINGS) pings.pop();
          emit('grid scan · ping at x=' + hit.x.toFixed(2) + ' z=' + hit.z.toFixed(2));
          wake();
        }
      }

      function onLeave() {
        pointer.inside = false;
        look.held = false;
        wake();
      }

      function onStyle() {
        var idx = STYLE_ORDER.indexOf(s.style);
        s.style = STYLE_ORDER[(idx + 1) % STYLE_ORDER.length];
        syncUI();
        draw();
        emit('grid scan · line style ' + s.style);
      }

      function onPoints() {
        s.points = !s.points;
        syncUI();
        draw();
        emit('grid scan · node points ' + (s.points ? 'on' : 'off'));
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
        emit('grid scan · ' + (paused ? 'paused' : 'running'));
      }

      function onReset() {
        s = defaults();
        paused = false;
        time = 0;
        last = 0;
        pings = [];
        pingAlpha.fill(0);
        pingData.fill(0);
        pointer.x = 0; pointer.y = 0; pointer.inside = false;
        look.x = 0; look.y = 0; look.held = false;
        hover.x = 0; hover.y = 0; hover.z = 0; hover.strength = 0; hover.ready = false;
        eye.x = 0; eye.y = 0; eye.vx = 0; eye.vy = 0; eye.tx = 0; eye.ty = 0;
        eye.f = EYE_DISTANCE; eye.vf = 0; eye.tf = EYE_DISTANCE;
        primeScan();
        updateScan(roomSize().roomDepth);
        syncUI();
        draw();
        wake();
        emit('grid scan · reset');
      }

      function onVisibility() {
        last = 0;
        wake();
      }

      function onLost(event) {
        event.preventDefault();
        lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
        emit('grid scan · WebGL context lost');
      }

      function onThemeMutation() {
        var prev = theme.sig;
        theme = readTheme(parse);
        if (theme.sig !== prev && !paused) draw();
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
      var mo = typeof MutationObserver === 'function'
        ? new MutationObserver(onThemeMutation)
        : null;
      if (mo) mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class', 'data-pack', 'data-theme'] });
      var themeTimer = setInterval(function () {
        var prev = theme.sig;
        theme = readTheme(parse);
        if (theme.sig !== prev && !paused) draw();
      }, 600);

      box.addEventListener('pointermove', onMove, { passive: true });
      box.addEventListener('pointerdown', onDown, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);
      document.addEventListener('visibilitychange', onVisibility);
      if (styleBtn) styleBtn.addEventListener('click', onStyle);
      if (pointsBtn) pointsBtn.addEventListener('click', onPoints);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      primeScan();
      syncUI();
      resize();
      emit('grid scan · live · hover to steer, click to ping');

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
        box.removeEventListener('pointermove', onMove);
        box.removeEventListener('pointerdown', onDown);
        box.removeEventListener('pointerleave', onLeave);
        canvas.removeEventListener('webglcontextlost', onLost);
        document.removeEventListener('visibilitychange', onVisibility);
        if (styleBtn) styleBtn.removeEventListener('click', onStyle);
        if (pointsBtn) pointsBtn.removeEventListener('click', onPoints);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          [scene, light, bloomA, bloomB].forEach(function (t) { gl.deleteTexture(t.texture); });
          [sceneBuffer, bloomBufferA, bloomBufferB].forEach(function (b) { gl.deleteFramebuffer(b); });
          gl.deleteVertexArray(vao);
          [room, down, blur, composite].forEach(function (item) { gl.deleteProgram(item.program); });
        }
      };
    }
  };
})();

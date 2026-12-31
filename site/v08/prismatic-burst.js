/* SerumUI — Round 08 WebGL2 demo: Prismatic burst
 * Adapted from React Bits (PrismaticBurst) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var BLOOM_LEVELS = 4;
  var MAX_PULSES = 4;
  var PULSE_LIFE = 1.5;
  var MIN_SCALE = 0.2;
  var QUALITY_HIGH = 0.7;
  var RAY_OPTIONS = [0, 8, 12, 16];
  var GLOW_OPTIONS = [0, 0.6, 1.2];
  var ANIM_OPTIONS = [
    { id: 1, label: '3D' },
    { id: 0, label: 'Ring' },
    { id: 2, label: 'Hover' }
  ];

  var VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

  var BURST = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uResolution;
uniform float uTime;
uniform float uPhase;
uniform float uIntensity;
uniform mat3 uOrient;
uniform int uColorCount;
uniform float uDistort;
uniform vec2 uOffset;
uniform sampler2D uGradient;
uniform float uNoiseAmount;
uniform int uRayCount;
uniform float uZoom;
uniform float uRayWidth;
uniform float uTwist;
uniform float uFlow;
uniform float uCenterFade;
uniform vec4 uPointer;
uniform vec4 uPulses[4];
uniform vec3 uIntro;
uniform float uEncode;
out vec4 outColor;

float hash21(vec2 p) {
  p = floor(p);
  float f = 52.9829189 * fract(dot(p, vec2(0.065, 0.005)));
  return fract(f);
}

mat2 rot30() {
  return mat2(0.8, -0.5, 0.5, 0.8);
}

float layeredNoise(vec2 fragPx) {
  vec2 p = mod(fragPx + vec2(uTime * 30.0, -uTime * 21.0), 1024.0);
  vec2 q = rot30() * p;
  float n = 0.0;
  n += 0.40 * hash21(q);
  n += 0.25 * hash21(q * 2.0 + 17.0);
  n += 0.20 * hash21(q * 4.0 + 47.0);
  n += 0.10 * hash21(q * 8.0 + 113.0);
  n += 0.05 * hash21(q * 16.0 + 191.0);
  return n;
}

float edgeFade(vec2 frag, vec2 res, vec2 offset) {
  vec2 toC = frag - 0.5 * res - offset;
  float r = length(toC) / (0.5 * min(res.x, res.y) * uCenterFade);
  float x = clamp(r, 0.0, 1.0);
  float q = x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
  float s = q * 0.5;
  s = pow(s, 1.5);
  float tail = 1.0 - pow(1.0 - s, 2.0);
  s = mix(s, tail, 0.2);
  float dn = (layeredNoise(frag * 0.15) - 0.5) * 0.0015 * s;
  return clamp(s + dn, 0.0, 1.0);
}

vec2 rot2(vec2 v, float a) {
  float s = sin(a);
  float c = cos(a);
  return mat2(c, -s, s, c) * v;
}

float bendAngle(vec3 q, float t) {
  return 0.8 * sin(q.x * 0.55 + t * 0.6) + 0.7 * sin(q.y * 0.50 - t * 0.5) + 0.6 * sin(q.z * 0.60 + t * 0.7);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float t = uPhase;
  float jitterAmp = 0.1 * clamp(uNoiseAmount, 0.0, 1.0);
  vec2 centered = 2.0 * (frag - uOffset) - uResolution;
  vec3 dir = normalize(vec3(centered, uResolution.y * max(uZoom, 1e-3)));
  float marchT = 0.0;
  vec3 col = vec3(0.0);
  float n = layeredNoise(frag);
  float amp = clamp(uDistort, 0.0, 50.0) * 0.15;
  float edge = 0.5 - 0.35 * (uRayWidth - 1.0);
  mat2 twist = mat2(1.0);
  if (uTwist != 0.0) {
    float a = uTwist * length(centered) / uResolution.y;
    float c = cos(a);
    float s = sin(a);
    twist = mat2(c, s, -s, c);
  }

  for (int i = 0; i < 44; ++i) {
    vec3 P = marchT * dir;
    P.z -= 2.0;
    float rad = length(P);
    vec3 Pl = P * (10.0 / max(rad, 1e-6));
    if (uTwist != 0.0) Pl.xy = twist * Pl.xy;
    Pl = uOrient * Pl;

    float stepLen = min(rad - 0.3, n * jitterAmp) + 0.1;

    vec3 Pb = Pl;
    if (amp > 0.0) {
      float grow = smoothstep(0.35, 3.0, marchT);
      float a1 = amp * grow * bendAngle(Pl * 0.6, t);
      float a2 = 0.5 * amp * grow * bendAngle(Pl.zyx * 0.5 + 3.1, t * 0.9);
      Pb.xz = rot2(Pb.xz, a1);
      Pb.xy = rot2(Pb.xy, a2);
    }

    float rayPattern = smoothstep(
      edge,
      edge + 0.2,
      sin(Pb.x + cos(Pb.y) * cos(Pb.z)) * sin(Pb.z + sin(Pb.y) * cos(Pb.x + t))
    );

    if (uRayCount > 0) {
      float ang = atan(Pb.y, Pb.x);
      float comb = 0.5 + 0.5 * cos(float(uRayCount) * ang);
      comb = pow(comb, 3.0);
      rayPattern *= smoothstep(0.15, 0.95, comb);
    }

    float depth = marchT - uFlow;
    vec3 spectral;
    if (uColorCount > 0) {
      float saw = fract(depth * 0.25);
      float tRay = saw * saw * (3.0 - 2.0 * saw);
      spectral = 2.0 * texture(uGradient, vec2(clamp(tRay, 0.0, 1.0), 0.5)).rgb;
    } else {
      spectral = 1.0 + cos(depth * 3.0 + vec3(0.0, 1.0, 2.0));
    }

    col += (0.05 / (0.4 + stepLen)) * smoothstep(5.0, 0.0, rad) * spectral * rayPattern;
    marchT += stepLen;
  }

  col *= edgeFade(frag, uResolution, uOffset);
  col *= uIntensity;

  float unit = 0.5 * min(uResolution.x, uResolution.y);
  float radius = length(frag - 0.5 * uResolution - uOffset) / unit;
  float lift = 1.0;
  for (int k = 0; k < 4; k++) {
    vec4 pulse = uPulses[k];
    if (pulse.y <= 0.0) continue;
    float d = (radius - pulse.x) / pulse.z;
    lift += pulse.y * exp(-d * d) + pulse.w;
  }
  if (uPointer.z > 0.0) {
    vec2 m = (frag - uPointer.xy) / unit;
    lift += uPointer.z * exp(-dot(m, m) / max(uPointer.w * uPointer.w, 1e-4));
  }
  if (uIntro.z > 0.0) {
    vec2 toC = frag - 0.5 * uResolution - uOffset;
    float ang = atan(toC.y, toC.x);
    float streak = 0.5 + 0.22 * sin(ang * 5.0 + 1.3) + 0.16 * sin(ang * 13.0 + 4.1) + 0.12 * sin(ang * 29.0 + 2.2);
    float front = uIntro.x * (0.7 + 0.3 * streak);
    float d = (radius - front) / 0.2;
    lift += uIntro.y * exp(-d * d);
    lift *= smoothstep(front, front - 0.5, radius);
  }

  outColor = vec4(col * lift * uEncode, 1.0);
}`;

  var DOWNSAMPLE = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTarget;
uniform vec2 uTexel;
uniform float uLimit;
out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uTarget;
  vec3 color = texture(uSource, uv - uTexel).rgb;
  color += texture(uSource, uv + uTexel).rgb;
  color += texture(uSource, uv + vec2(uTexel.x, -uTexel.y)).rgb;
  color += texture(uSource, uv + vec2(-uTexel.x, uTexel.y)).rgb;
  outColor = vec4(min(color * 0.25, vec3(uLimit)), 1.0);
}`;

  var BLUR = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTarget;
uniform vec2 uStep;
out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uTarget;
  vec3 color = texture(uSource, uv).rgb * 0.181862;
  color += (texture(uSource, uv + uStep * 1.423135).rgb + texture(uSource, uv - uStep * 1.423135).rgb) * 0.284316;
  color += (texture(uSource, uv + uStep * 3.326702).rgb + texture(uSource, uv - uStep * 3.326702).rgb) * 0.106598;
  color += (texture(uSource, uv + uStep * 5.242989).rgb + texture(uSource, uv - uStep * 5.242989).rgb) * 0.018156;
  outColor = vec4(color, 1.0);
}`;

  var COMPOSITE = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform vec2 uSceneSize;
uniform sampler2D uBloom0;
uniform sampler2D uBloom1;
uniform sampler2D uBloom2;
uniform sampler2D uBloom3;
uniform vec2 uView;
uniform float uExact;
uniform float uDecode;
uniform float uBloom;
uniform float uFade;
uniform float uLightMode;
out vec4 outColor;

vec3 tap(vec2 uv) {
  return textureLod(uScene, uv, 0.0).rgb;
}

vec3 bicubic(vec2 uv) {
  vec2 position = uv * uSceneSize;
  vec2 center = floor(position - 0.5) + 0.5;
  vec2 f = position - center;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2;
  vec2 t0 = (center - 1.0) / uSceneSize;
  vec2 t3 = (center + 2.0) / uSceneSize;
  vec2 t12 = (center + w2 / w12) / uSceneSize;
  vec3 result = tap(vec2(t0.x, t0.y)) * w0.x * w0.y;
  result += tap(vec2(t12.x, t0.y)) * w12.x * w0.y;
  result += tap(vec2(t3.x, t0.y)) * w3.x * w0.y;
  result += tap(vec2(t0.x, t12.y)) * w0.x * w12.y;
  result += tap(vec2(t12.x, t12.y)) * w12.x * w12.y;
  result += tap(vec2(t3.x, t12.y)) * w3.x * w12.y;
  result += tap(vec2(t0.x, t3.y)) * w0.x * w3.y;
  result += tap(vec2(t12.x, t3.y)) * w12.x * w3.y;
  result += tap(vec2(t3.x, t3.y)) * w3.x * w3.y;
  return max(result, 0.0);
}

float smootherstep01(float t) {
  t = clamp(t, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uView;
  vec3 col = uExact > 0.5 ? texelFetch(uScene, ivec2(gl_FragCoord.xy), 0).rgb : bicubic(uv);
  if (uBloom > 0.0) {
    vec3 halo = texture(uBloom0, uv).rgb * 0.42;
    halo += texture(uBloom1, uv).rgb * 0.3;
    halo += texture(uBloom2, uv).rgb * 0.18;
    halo += texture(uBloom3, uv).rgb * 0.1;
    col += halo * uBloom * (uLightMode > 0.5 ? 0.25 : 1.0);
  }
  col = clamp(col * uDecode, 0.0, 1.0);

  float mask = 1.0;
  float edge = uFade * 0.5;
  if (edge > 0.0) {
    mask *= smootherstep01(uv.x / edge) * smootherstep01((1.0 - uv.x) / edge);
    mask *= smootherstep01(uv.y / edge) * smootherstep01((1.0 - uv.y) / edge);
  }

  if (uLightMode > 0.5) {
    float energy = max(max(col.r, col.g), col.b);
    vec3 hue = col / max(energy, 0.0001);
    float neutral = min(hue.r, min(hue.g, hue.b));
    hue = max(hue - vec3(neutral * 0.68), vec3(0.0));
    hue /= max(max(hue.r, max(hue.g, hue.b)), 0.0001);
    vec3 pigment = mix(hue, hue * hue, 0.24) * 0.64;
    float coverage = smoothstep(0.001, 0.32, energy);
    coverage = pow(coverage, 0.72) * 0.92 * mask;
    outColor = vec4(pigment * coverage, coverage);
  } else {
    col *= mask;
    outColor = vec4(col, max(col.r, max(col.g, col.b)));
  }
}`;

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

  function mixRgb(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  function rotX(a) {
    var c = Math.cos(a), s = Math.sin(a);
    return [1, 0, 0, 0, c, -s, 0, s, c];
  }
  function rotY(a) {
    var c = Math.cos(a), s = Math.sin(a);
    return [c, 0, s, 0, 1, 0, -s, 0, c];
  }
  function rotZ(a) {
    var c = Math.cos(a), s = Math.sin(a);
    return [c, -s, 0, s, c, 0, 0, 0, 1];
  }
  function multiply(a, b) {
    var out = new Float32Array(9);
    for (var col = 0; col < 3; col++) {
      for (var row = 0; row < 3; row++) {
        out[col * 3 + row] = a[row] * b[col * 3] + a[3 + row] * b[col * 3 + 1] + a[6 + row] * b[col * 3 + 2];
      }
    }
    return out;
  }

  function compile(gl, type, src) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return sh;
    if (typeof console !== 'undefined' && console.error) {
      console.error('SerumUI prismatic_burst shader:', gl.getShaderInfoLog(sh));
    }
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
      if (prog) gl.deleteProgram(prog);
      return null;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, 'aPosition');
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      if (typeof console !== 'undefined' && console.error) {
        console.error('SerumUI prismatic_burst program:', gl.getProgramInfoLog(prog));
      }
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

  window.V04_DEMOS.prismatic_burst = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Prismatic burst WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Prismatic burst · Spectral Rays</span>' +
              '<span class="v7-chip" data-chip-state>3D spin · rays open</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">PRISMATIC BURST SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-rays>Rays: 0</button>' +
          '<button type="button" class="v7-btn" data-glow>Glow: 0.0</button>' +
          '<button type="button" class="v7-btn" data-spin>Spin: 3D</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>hover to tilt the ray prism · click to send a wave of light outward · adapts to active Serum pack</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var raysBtn = root.querySelector('[data-rays]');
      var glowBtn = root.querySelector('[data-glow]');
      var spinBtn = root.querySelector('[data-spin]');
      var pauseBtn = root.querySelector('[data-pause]');
      var resetBtn = root.querySelector('[data-reset]');
      var chipState = root.querySelector('[data-chip-state]');
      var emit = typeof out === 'function' ? out : function () {};

      if (!box || !canvas) return function () {};

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', {
          alpha: true,
          premultipliedAlpha: true,
          antialias: false,
          depth: false,
          stencil: false,
          powerPreference: 'high-performance'
        });
      } catch (e) { gl = null; }

      var burstProgram = gl ? link(gl, BURST) : null;
      var downProgram = gl ? link(gl, DOWNSAMPLE) : null;
      var blurProgram = gl ? link(gl, BLUR) : null;
      var compositeProgram = gl ? link(gl, COMPOSITE) : null;
      if (!gl || !burstProgram || !downProgram || !blurProgram || !compositeProgram) {
        if (gl && !gl.isContextLost()) {
          if (burstProgram) gl.deleteProgram(burstProgram.program);
          if (downProgram) gl.deleteProgram(downProgram.program);
          if (blurProgram) gl.deleteProgram(blurProgram.program);
          if (compositeProgram) gl.deleteProgram(compositeProgram.program);
        }
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Prismatic burst native Blood component remains available via <code>serumui.components.prismatic_burst</code>.</div>';
        emit('prismatic_burst — WebGL2 fallback active');
        return function () {};
      }

      var buffer = gl.createBuffer();
      var vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      var floatTargets = !!gl.getExtension('EXT_color_buffer_float');
      var format = floatTargets ? gl.RGBA16F : gl.RGBA8;
      var encode = floatTargets ? 1 : 0.25;
      function createTarget() {
        return { texture: null, framebuffer: gl.createFramebuffer(), width: 0, height: 0 };
      }
      var scene = createTarget();
      var levels = [];
      for (var li = 0; li < BLOOM_LEVELS; li++) levels.push([createTarget(), createTarget()]);

      function allocate(target, width, height) {
        if (target.texture && target.width === width && target.height === height) return;
        if (target.texture) gl.deleteTexture(target.texture);
        target.texture = gl.createTexture();
        target.width = width;
        target.height = height;
        gl.bindTexture(gl.TEXTURE_2D, target.texture);
        gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
      }

      function pass(target, program) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.framebuffer : null);
        gl.viewport(0, 0, target ? target.width : canvas.width, target ? target.height : canvas.height);
        gl.useProgram(program.program);
        return program.uniforms;
      }

      function bind(unit, texture) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
      }

      var gradient = gl.createTexture();
      var gradientKey = null;
      var parse = makeColorProbe();
      var theme = { sig: '', light: 0, stops: [] };

      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var accent = cs.getPropertyValue('--accent').trim() || '#e02424';
        var linkC = cs.getPropertyValue('--link').trim() || '#93baed';
        var warn = cs.getPropertyValue('--warn').trim() || '#e0ae57';
        var bg = cs.getPropertyValue('--bg').trim() || '#060607';
        var sig = accent + '|' + linkC + '|' + warn + '|' + bg;
        if (sig === theme.sig) return;
        theme.sig = sig;
        var accRgb = parse(accent, [0.88, 0.14, 0.14]);
        var lnkRgb = parse(linkC, [0.58, 0.73, 0.93]);
        var wrnRgb = parse(warn, [0.88, 0.68, 0.34]);
        var bgRgb = parse(bg, [0.02, 0.02, 0.03]);
        var luma = 0.2126 * bgRgb[0] + 0.7152 * bgRgb[1] + 0.0722 * bgRgb[2];
        theme.light = luma > 0.55 ? 1 : 0;
        // Six-stop spectral gradient: accent -> warm accent -> warn -> pale warm -> link -> link/accent wrap.
        theme.stops = [
          accRgb,
          mixRgb(accRgb, wrnRgb, 0.6),
          wrnRgb,
          mixRgb(wrnRgb, lnkRgb, 0.55),
          lnkRgb,
          mixRgb(lnkRgb, accRgb, 0.35)
        ];
      }

      function uploadGradient() {
        var list = theme.stops;
        var key = '';
        for (var i = 0; i < list.length; i++) {
          key += Math.round(list[i][0] * 255) + ',' + Math.round(list[i][1] * 255) + ',' + Math.round(list[i][2] * 255) + '|';
        }
        if (key === gradientKey) return;
        gradientKey = key;
        var count = Math.max(1, list.length);
        var data = new Uint8Array(count * 4);
        data.fill(255);
        for (var k = 0; k < count; k++) {
          data[k * 4] = Math.round(clamp(list[k][0], 0, 1) * 255);
          data[k * 4 + 1] = Math.round(clamp(list[k][1], 0, 1) * 255);
          data[k * 4 + 2] = Math.round(clamp(list[k][2], 0, 1) * 255);
          data[k * 4 + 3] = 255;
        }
        gl.bindTexture(gl.TEXTURE_2D, gradient);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, count, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      }

      var DEFAULT_ANIM = 1;
      var settings = {
        intensity: 2,
        speed: 0.5,
        animation: DEFAULT_ANIM,
        distort: 0,
        rayCount: RAY_OPTIONS[0],
        rayWidth: 1,
        zoom: 1,
        twist: 0,
        flow: 0,
        centerFade: 1,
        grain: 0.8,
        glow: GLOW_OPTIONS[0],
        offsetX: 0,
        offsetY: 0,
        mouseInteraction: true,
        mouseStrength: 0.5,
        hoverDampness: 0.25,
        clickBurst: true,
        fade: 0,
        scale: QUALITY_HIGH
      };
      var rayIdx = 0;
      var glowIdx = 0;
      var animIdx = 0;

      var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var pointer = { x: 0, y: 0, inside: false };
      var state = {
        time: 0,
        phase: 0,
        flow: 0,
        kick: 0,
        intro: 1,
        hoverX: 0.5,
        hoverY: 0.5,
        smoothX: 0,
        smoothY: 0,
        touch: 0,
        governor: 1,
        slow: 0,
        quick: 0,
        paused: false,
        lost: false,
        visible: true,
        width: 1,
        height: 1
      };
      var pulses = [];
      var pulseData = new Float32Array(MAX_PULSES * 4);
      var raf = 0;
      var last = 0;
      var themeTimer = 0;

      function updateChip() {
        var animLabel = '3D';
        for (var i = 0; i < ANIM_OPTIONS.length; i++) {
          if (ANIM_OPTIONS[i].id === settings.animation) animLabel = ANIM_OPTIONS[i].label;
        }
        if (chipState) {
          chipState.textContent = settings.animation === 2 ? 'hover tilt' : (animLabel === '3D' ? '3D spin' : 'ring spin') +
            ' · rays ' + (settings.rayCount > 0 ? settings.rayCount : 'open') + (settings.glow > 0 ? ' · bloom' : '');
        }
        if (raysBtn) raysBtn.textContent = 'Rays: ' + settings.rayCount;
        if (glowBtn) glowBtn.textContent = 'Glow: ' + settings.glow.toFixed(1);
        if (spinBtn) spinBtn.textContent = 'Spin: ' + animLabel;
        if (pauseBtn) {
          pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', state.paused);
        }
      }

      function render() {
        if (state.lost) return;
        readTheme();
        var s = settings;
        var width = canvas.width;
        var height = canvas.height;
        var cssWidth = Math.max(1, box.clientWidth);
        var cssHeight = Math.max(1, box.clientHeight);
        var scale = Math.max(MIN_SCALE, s.scale * state.governor);
        var sceneWidth = Math.max(1, Math.round(width * scale));
        var sceneHeight = Math.max(1, Math.round(height * scale));
        var exact = sceneWidth === width && sceneHeight === height;

        gl.bindVertexArray(vao);
        allocate(scene, sceneWidth, sceneHeight);
        for (var li = 0; li < BLOOM_LEVELS; li++) {
          var lw = Math.max(1, Math.round(cssWidth / Math.pow(2, li + 1)));
          var lh = Math.max(1, Math.round(cssHeight / Math.pow(2, li + 1)));
          allocate(levels[li][0], lw, lh);
          allocate(levels[li][1], lw, lh);
        }
        uploadGradient();

        var toScene = sceneWidth / cssWidth;
        var engaged = s.mouseInteraction ? state.touch : 0;
        var nx = cssWidth > 0 ? (state.smoothX / cssWidth) * 2 - 1 : 0;
        var ny = cssHeight > 0 ? (state.smoothY / cssHeight) * 2 - 1 : 0;
        var parallax = 0.06 * s.mouseStrength * engaged * Math.min(sceneWidth, sceneHeight) * 0.5;
        var offsetX = s.offsetX * toScene + nx * parallax;
        var offsetY = s.offsetY * toScene - ny * parallax;

        var t = state.phase;
        var orient;
        if (s.animation === 0) {
          var a = t * 0.2;
          var c0 = Math.cos(a);
          orient = [c0, 0, Math.cos(a + 11), 0, 1, 0, Math.cos(a + 33), 0, c0];
        } else if (s.animation === 1) {
          orient = multiply(multiply(rotZ(t * 0.17), rotY(t * 0.21)), rotX(t * 0.31));
        } else {
          var hx = state.hoverX * 2 - 1;
          var hy = state.hoverY * 2 - 1;
          orient = multiply(rotY(hx * 0.6), rotX(hy * 0.6));
        }
        if (s.animation !== 2 && engaged > 0) {
          var tilt = 0.3 * s.mouseStrength * engaged;
          orient = multiply(orient, multiply(rotY(nx * tilt), rotX(ny * tilt)));
        }

        pulseData.fill(0);
        for (var pi = 0; pi < pulses.length && pi < MAX_PULSES; pi++) {
          var pulse = pulses[pi];
          var life = pulse.age / PULSE_LIFE;
          pulseData[pi * 4] = pulse.age * 1.7;
          pulseData[pi * 4 + 1] = 1.6 * Math.pow(Math.max(0, 1 - life), 1.6);
          pulseData[pi * 4 + 2] = 0.2 + pulse.age * 0.16;
          pulseData[pi * 4 + 3] = 0.35 * Math.exp(-pulse.age * 7);
        }

        var unit = 0.5 * Math.min(sceneWidth, sceneHeight);
        var reach = Math.hypot(sceneWidth * 0.5 + Math.abs(offsetX), sceneHeight * 0.5 + Math.abs(offsetY)) / Math.max(unit, 1);

        var b = pass(scene, burstProgram);
        bind(0, gradient);
        gl.uniform1i(b.uGradient, 0);
        gl.uniform2f(b.uResolution, sceneWidth, sceneHeight);
        gl.uniform1f(b.uTime, state.time);
        gl.uniform1f(b.uPhase, t);
        gl.uniform1f(b.uIntensity, s.intensity);
        gl.uniformMatrix3fv(b.uOrient, false, orient);
        gl.uniform1i(b.uColorCount, theme.stops.length);
        gl.uniform1f(b.uDistort, s.distort);
        gl.uniform2f(b.uOffset, offsetX, offsetY);
        gl.uniform1f(b.uNoiseAmount, s.grain);
        gl.uniform1i(b.uRayCount, s.rayCount);
        gl.uniform1f(b.uZoom, s.zoom);
        gl.uniform1f(b.uRayWidth, s.rayWidth);
        gl.uniform1f(b.uTwist, s.twist);
        gl.uniform1f(b.uFlow, state.flow);
        gl.uniform1f(b.uCenterFade, s.centerFade * Math.max(1, s.zoom));
        gl.uniform4f(
          b.uPointer,
          state.smoothX * toScene,
          (cssHeight - state.smoothY) * toScene,
          s.mouseInteraction ? 0.7 * s.mouseStrength * engaged : 0,
          0.45
        );
        gl.uniform4fv(b.uPulses, pulseData);
        gl.uniform3f(b.uIntro, (reach + 0.6) / 0.7, 0, 0);
        gl.uniform1f(b.uEncode, encode);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        if (s.glow > 0) {
          var source = scene;
          for (var lv = 0; lv < BLOOM_LEVELS; lv++) {
            var front = levels[lv][0];
            var back = levels[lv][1];
            var d = pass(front, downProgram);
            bind(0, source.texture);
            gl.uniform1i(d.uSource, 0);
            gl.uniform2f(d.uTarget, front.width, front.height);
            gl.uniform2f(d.uTexel, 1 / source.width, 1 / source.height);
            gl.uniform1f(d.uLimit, 3 * encode);
            gl.drawArrays(gl.TRIANGLES, 0, 3);

            var u = pass(back, blurProgram);
            bind(0, front.texture);
            gl.uniform1i(u.uSource, 0);
            gl.uniform2f(u.uTarget, back.width, back.height);
            gl.uniform2f(u.uStep, 1 / front.width, 0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);

            u = pass(front, blurProgram);
            bind(0, back.texture);
            gl.uniform1i(u.uSource, 0);
            gl.uniform2f(u.uTarget, front.width, front.height);
            gl.uniform2f(u.uStep, 0, 1 / back.height);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            source = front;
          }
        }

        var c = pass(null, compositeProgram);
        bind(0, scene.texture);
        gl.uniform1i(c.uScene, 0);
        for (var bi = 0; bi < BLOOM_LEVELS; bi++) {
          bind(bi + 1, levels[bi][0].texture);
          gl.uniform1i(c['uBloom' + bi], bi + 1);
        }
        gl.uniform2f(c.uSceneSize, sceneWidth, sceneHeight);
        gl.uniform2f(c.uView, width, height);
        gl.uniform1f(c.uExact, exact ? 1 : 0);
        gl.uniform1f(c.uDecode, 1 / encode);
        gl.uniform1f(c.uBloom, s.glow);
        gl.uniform1f(c.uFade, s.fade);
        gl.uniform1f(c.uLightMode, theme.light ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        for (var ub = BLOOM_LEVELS; ub >= 0; ub--) bind(ub, null);
      }

      function tune(interval) {
        if (interval > 1 / 40) {
          state.slow += 1;
          state.quick = 0;
        } else if (interval < 1 / 55) {
          state.quick += 1;
          state.slow = 0;
        }
        if (state.slow > 20) {
          state.governor = Math.max(0.5, state.governor * 0.85);
          state.slow = 0;
        } else if (state.quick > 180 && state.governor < 1) {
          state.governor = Math.min(1, state.governor * 1.1);
          state.quick = 0;
        }
      }

      function frame(now) {
        raf = 0;
        if (state.lost || !state.visible || document.hidden) return;
        if (state.paused) {
          last = 0;
          render();
          return;
        }
        var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
        if (last) tune((now - last) / 1000);
        last = now;
        var motion = reduced ? 0 : 1;

        state.time += dt * motion;
        state.phase += dt * settings.speed * motion;
        state.flow += dt * settings.flow * 1.2 * motion;
        state.kick *= Math.exp(-dt * 3.5);
        if (state.kick < 1e-3) state.kick = 0;

        var engaged = settings.mouseInteraction && pointer.inside && !reduced;
        var tau = 0.02 + settings.hoverDampness * 0.5;
        var follow = 1 - Math.exp(-dt / tau);
        if (engaged && state.touch < 0.01) {
          state.smoothX = pointer.x;
          state.smoothY = pointer.y;
        }
        state.smoothX += (pointer.x - state.smoothX) * follow;
        state.smoothY += (pointer.y - state.smoothY) * follow;
        state.touch += ((engaged ? 1 : 0) - state.touch) * (1 - Math.exp(-dt * (engaged ? 5 : 2.5)));
        if (settings.animation === 2 && pointer.inside) {
          var cw = Math.max(1, box.clientWidth);
          var ch = Math.max(1, box.clientHeight);
          state.hoverX += (clamp(pointer.x / cw, 0, 1) - state.hoverX) * follow;
          state.hoverY += (clamp(pointer.y / ch, 0, 1) - state.hoverY) * follow;
        }

        for (var i = pulses.length - 1; i >= 0; i--) {
          pulses[i].age += dt * motion;
          if (pulses[i].age > PULSE_LIFE) pulses.splice(i, 1);
        }

        render();

        var settling =
          pulses.length > 0 ||
          state.kick > 0 ||
          Math.abs((engaged ? 1 : 0) - state.touch) > 0.002 ||
          Math.abs(pointer.x - state.smoothX) + Math.abs(pointer.y - state.smoothY) > 0.2;
        var running = motion > 0 && (settings.speed !== 0 || settings.grain > 0 || settings.flow !== 0);
        if (running || settling) raf = requestAnimationFrame(frame);
        else last = 0;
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

      function locate(e) {
        var rect = box.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        return { x: x, y: y, inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height };
      }

      function onMove(e) {
        var point = locate(e);
        pointer.x = point.x;
        pointer.y = point.y;
        pointer.inside = point.inside;
        if (state.paused) render();
        else wake();
      }

      function onDown(e) {
        var point = locate(e);
        if (!point.inside) return;
        pointer.x = point.x;
        pointer.y = point.y;
        pointer.inside = true;
        if (!settings.mouseInteraction || !settings.clickBurst) {
          emit('prismatic burst · click burst disabled');
          return;
        }
        if (reduced) {
          emit('prismatic burst · reduced motion — pulse held steady');
          return;
        }
        if (pulses.length >= MAX_PULSES) pulses.shift();
        pulses.push({ age: 0 });
        state.kick = Math.min(5, state.kick + 2.4);
        emit('prismatic burst · light wave · kick ' + state.kick.toFixed(1) + ' at x=' + Math.round(point.x) + ' y=' + Math.round(point.y));
        if (!state.paused) wake();
      }

      function onLeave() {
        pointer.inside = false;
        if (!state.paused) wake();
      }

      function onVisibility() {
        last = 0;
        wake();
      }

      function onLost(e) {
        e.preventDefault();
        state.lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
        emit('prismatic burst · WebGL context lost');
      }

      function onRays() {
        rayIdx = (rayIdx + 1) % RAY_OPTIONS.length;
        settings.rayCount = RAY_OPTIONS[rayIdx];
        updateChip();
        render();
        emit('prismatic burst · rays ' + (settings.rayCount > 0 ? settings.rayCount : 'open'));
      }

      function onGlow() {
        glowIdx = (glowIdx + 1) % GLOW_OPTIONS.length;
        settings.glow = GLOW_OPTIONS[glowIdx];
        updateChip();
        render();
        emit('prismatic burst · glow ' + settings.glow.toFixed(1));
      }

      function onSpin() {
        animIdx = (animIdx + 1) % ANIM_OPTIONS.length;
        settings.animation = ANIM_OPTIONS[animIdx].id;
        updateChip();
        render();
        emit('prismatic burst · spin ' + ANIM_OPTIONS[animIdx].label.toLowerCase());
      }

      function onPause() {
        state.paused = !state.paused;
        updateChip();
        emit('prismatic burst · ' + (state.paused ? 'paused' : 'running'));
        if (state.paused) render();
        else { last = 0; wake(); }
      }

      function onReset() {
        rayIdx = 0;
        glowIdx = 0;
        animIdx = 0;
        settings.rayCount = RAY_OPTIONS[0];
        settings.glow = GLOW_OPTIONS[0];
        settings.animation = DEFAULT_ANIM;
        pointer.x = 0;
        pointer.y = 0;
        pointer.inside = false;
        state.time = 0;
        state.phase = 0;
        state.flow = 0;
        state.kick = 0;
        state.intro = 1;
        state.hoverX = 0.5;
        state.hoverY = 0.5;
        state.smoothX = 0;
        state.smoothY = 0;
        state.touch = 0;
        state.governor = 1;
        state.slow = 0;
        state.quick = 0;
        state.paused = false;
        pulses.length = 0;
        last = 0;
        updateChip();
        render();
        wake();
        emit('prismatic burst · reset');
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
        ? new MutationObserver(function () {
            var before = theme.sig;
            readTheme();
            if (theme.sig !== before) render();
          })
        : null;
      if (mo) {
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'class', 'style'] });
        if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'class', 'style'] });
      }
      themeTimer = setInterval(function () {
        var before = theme.sig;
        readTheme();
        if (theme.sig !== before) render();
      }, 600);

      box.addEventListener('pointermove', onMove, { passive: true });
      box.addEventListener('pointerdown', onDown, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);
      document.addEventListener('visibilitychange', onVisibility);
      if (raysBtn) raysBtn.addEventListener('click', onRays);
      if (glowBtn) glowBtn.addEventListener('click', onGlow);
      if (spinBtn) spinBtn.addEventListener('click', onSpin);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      updateChip();
      resize();
      emit('prismatic burst · ready · hover to tilt the prism, click to send a light wave');

      var cleaned = false;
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
        if (raysBtn) raysBtn.removeEventListener('click', onRays);
        if (glowBtn) glowBtn.removeEventListener('click', onGlow);
        if (spinBtn) spinBtn.removeEventListener('click', onSpin);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          var all = [scene];
          for (var i = 0; i < levels.length; i++) {
            all.push(levels[i][0]);
            all.push(levels[i][1]);
          }
          for (var k = 0; k < all.length; k++) {
            if (all[k].texture) gl.deleteTexture(all[k].texture);
            if (all[k].framebuffer) gl.deleteFramebuffer(all[k].framebuffer);
          }
          gl.deleteTexture(gradient);
          gl.deleteProgram(burstProgram.program);
          gl.deleteProgram(downProgram.program);
          gl.deleteProgram(blurProgram.program);
          gl.deleteProgram(compositeProgram.program);
          gl.deleteBuffer(buffer);
          gl.deleteVertexArray(vao);
        }
      };
    }
  };
})();

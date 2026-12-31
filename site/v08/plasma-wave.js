/* SerumUI — Round 08 WebGL2 demo: Plasma Wave
 * Adapted from React Bits (PlasmaWave) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var QUAD_VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

  var COMMON = `#version 300 es
precision highp float;
const float PI = 3.14159265;
const float TAU = 6.28318531;
const float HALF_PI = 1.5707963;
`;

  var TRACE = `
uniform vec2 uView;
uniform vec2 uOffset;
uniform float uRotation;
uniform float uFocalLength;
uniform float uTime;
uniform float uSpeed1;
uniform float uSpeed2;
uniform float uDir2;
uniform float uBend1;
uniform float uBend2;
uniform float uThickness;
uniform vec3 uHeat;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform float uCore;
uniform float uRange;

vec4 traceLight(vec2 pixel) {
  vec2 coord = pixel + uOffset - 0.5 * uView;
  float c = cos(uRotation);
  float sn = sin(uRotation);
  coord = mat2(c, -sn, sn, c) * coord;
  vec3 u = normalize(vec3(coord / uView.y, uFocalLength));
  vec3 o = vec3(0.0, 0.0, -7.0);
  float t = uTime * PI;
  float t1 = t * 0.7;
  float t2 = t * 0.9;
  float tSpeed1 = t * uSpeed1;
  float tSpeed2 = t * uSpeed2 * uDir2;
  float s = 1.0;
  float d = 0.0;
  vec2 k = vec2(0.0);
  for (int i = 0; i < 14; ++i) {
    vec3 p = o + u * d;
    p.x -= 15.0;
    float px = p.x;
    float swell = uHeat.y * exp(-pow((px - uHeat.x) / uHeat.z, 2.0));
    float wob1 = uBend1 + swell * (0.16 + 0.2 * uBend1) + sin(t1 + px * 0.8) * 0.1;
    float wob2 = uBend2 + swell * (0.16 + 0.2 * uBend2) + cos(t2 + px * 1.1) * 0.1;
    vec2 a = sin(vec2(px, px + HALF_PI) + tSpeed1) * wob1;
    vec2 b = cos(vec2(px, px + HALF_PI) + tSpeed2) * wob2;
    float cut = px + uThickness;
    k.x = max(cut, length(p.yz - a) - uThickness);
    k.y = max(cut, length(p.yz - b) - uThickness);
    s = min(s, min(k.x, k.y));
    if (s < 0.001 || d > 300.0) break;
    d += s * 0.7;
  }
  vec3 raw = max(cos(d * TAU) - s * sqrt(d) - vec3(k, 0.0), 0.0);
  float field = max(raw.r, max(raw.g, raw.b));
  raw.gb += 0.1;
  raw = raw * 0.4 + raw.brg * 0.6 + raw * raw;
  float lum = dot(raw, vec3(0.299, 0.587, 0.114));
  float w1 = max(0.0, 1.0 - k.x * 2.0) + 0.0001;
  float w2 = max(0.0, 1.0 - k.y * 2.0) + 0.0001;
  vec3 base = (uColor1 * w1 + uColor2 * w2) / (w1 + w2);
  float soft = smoothstep(0.03, 0.36, field);
  float hot = smoothstep(0.32, 0.8, field);
  vec3 light = base * lum * 2.6 * soft + mix(base, vec3(1.0), 0.55) * hot * uCore * 2.0;
  return vec4(light * uRange, field);
}
`;

  var COARSE = `${COMMON}
${TRACE}
uniform vec2 uScale;
out vec4 outColor;
void main() {
  outColor = traceLight(gl_FragCoord.xy * uScale);
}`;

  var FINE = `${COMMON}
${TRACE}
uniform vec2 uScale;
uniform sampler2D uCoarse;
uniform vec2 uCoarseSize;
uniform vec2 uFineSize;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uFineSize;
  vec2 pos = uv * uCoarseSize - 0.5;
  ivec2 cell = ivec2(floor(pos));
  ivec2 last = ivec2(uCoarseSize) - 1;
  float a = texelFetch(uCoarse, clamp(cell, ivec2(0), last), 0).a;
  float b = texelFetch(uCoarse, clamp(cell + ivec2(1, 0), ivec2(0), last), 0).a;
  float c = texelFetch(uCoarse, clamp(cell + ivec2(0, 1), ivec2(0), last), 0).a;
  float d = texelFetch(uCoarse, clamp(cell + ivec2(1, 1), ivec2(0), last), 0).a;
  float high = max(max(a, b), max(c, d));
  float low = min(min(a, b), min(c, d));
  if (high > 0.02 && low < 0.4) outColor = traceLight(gl_FragCoord.xy * uScale);
  else outColor = texture(uCoarse, uv);
}`;

  var DOWN = `${COMMON}
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform vec2 uTarget;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uTarget;
  vec4 sum = texture(uSource, uv) * 4.0;
  sum += texture(uSource, uv - uTexel);
  sum += texture(uSource, uv + uTexel);
  sum += texture(uSource, uv + vec2(uTexel.x, -uTexel.y));
  sum += texture(uSource, uv - vec2(uTexel.x, -uTexel.y));
  outColor = sum / 8.0;
}`;

  var UP = `${COMMON}
uniform sampler2D uSource;
uniform sampler2D uBase;
uniform vec2 uTexel;
uniform vec2 uTarget;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uTarget;
  vec2 h = uTexel * 0.5;
  vec4 sum = texture(uSource, uv + vec2(-h.x * 2.0, 0.0));
  sum += texture(uSource, uv + vec2(h.x * 2.0, 0.0));
  sum += texture(uSource, uv + vec2(0.0, -h.y * 2.0));
  sum += texture(uSource, uv + vec2(0.0, h.y * 2.0));
  sum += texture(uSource, uv + vec2(-h.x, h.y)) * 2.0;
  sum += texture(uSource, uv + h) * 2.0;
  sum += texture(uSource, uv + vec2(h.x, -h.y)) * 2.0;
  sum += texture(uSource, uv - h) * 2.0;
  outColor = sum / 12.0 + texture(uBase, uv);
}`;

  var COMPOSITE = `${COMMON}
uniform sampler2D uLight;
uniform sampler2D uBloom;
uniform vec2 uResolution;
uniform float uExposure;
uniform float uGlow;
uniform float uCore;
uniform float uPresence;
uniform float uGrain;
uniform float uFade;
uniform float uOpacity;
uniform float uTime;
uniform float uLightMode;
uniform vec3 uLens;
out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float smootherstep(float edge, float x) {
  float t = clamp(x / max(edge, 0.0001), 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 offset = gl_FragCoord.xy - uLens.xy;
  float lens = uLens.z * exp(-dot(offset, offset) / (uResolution.y * uResolution.y * 0.045));
  vec4 source = texture(uLight, uv);
  vec3 hdr = source.rgb * uExposure * uPresence * (1.0 + lens * 0.35);
  hdr += texture(uBloom, uv).rgb * uExposure * uPresence * uGlow * (0.18 + lens * 0.08);
  float edge = uFade * 0.5;
  float mask = smootherstep(edge, uv.x) * smootherstep(edge, 1.0 - uv.x) * smootherstep(edge, uv.y) * smootherstep(edge, 1.0 - uv.y);
  float grain = (hash(gl_FragCoord.xy + fract(uTime * 7.31) * 113.0) - 0.5) * uGrain;
  float peak = max(hdr.r, max(hdr.g, hdr.b));
  if (uLightMode > 0.5) {
    vec3 hue = hdr / max(peak, 0.0001);
    float tone = dot(hue, vec3(0.2126, 0.7152, 0.0722));
    vec3 ink = pow(clamp(hue * min(1.0, 0.6 / max(tone, 0.001)), 0.0, 1.0), vec3(1.0 / 2.2));
    float feather = max(fwidth(source.a) * 1.25, 0.02);
    float body = smoothstep(0.15 - feather, 0.15 + feather, source.a) * uPresence;
    vec3 color = mix(ink, vec3(1.0), smoothstep(12.0, 26.0, peak) * uCore);
    float halo = (1.0 - exp(-peak * 0.5)) * 0.3 * min(uGlow, 1.5);
    float alpha = clamp(body * 0.92 + (1.0 - body) * halo, 0.0, 1.0) * mask * uOpacity;
    color = mix(ink, color, body);
    outColor = vec4(clamp(color + grain, 0.0, 1.0) * alpha, alpha);
  } else {
    vec3 mapped = 1.0 - exp(-hdr);
    float level = max(mapped.r, max(mapped.g, mapped.b));
    mapped = clamp(mapped + grain * level, 0.0, 1.0) * mask * uOpacity;
    outColor = vec4(mapped, max(mapped.r, max(mapped.g, mapped.b)));
  }
}`;

  var BLOOM_LEVELS = 4;
  var COARSE_RATIO = 3;
  var MAX_LIGHT_PIXELS = 2400000;
  var GLOW_STEPS = [0.5, 1.0, 1.6];
  var BEND_STEPS = [0.6, 1.0, 1.4, 1.8];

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

  function link(gl, fragmentSource) {
    var vertex = compile(gl, gl.VERTEX_SHADER, QUAD_VERTEX);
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
    gl.bindAttribLocation(program, 0, 'aPosition');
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
      if (info) uniforms[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(program, info.name);
    }
    return { program: program, uniforms: uniforms };
  }

  function makeProbe() {
    var c = document.createElement('canvas');
    c.width = 1; c.height = 1;
    return c.getContext('2d', { willReadFrequently: true });
  }

  window.V04_DEMOS.plasma_wave = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Plasma Wave WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Plasma Wave · Raymarched Bloom</span>' +
              '<span class="v7-chip" data-chip-state>2 ribbons · glow 1.0</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">PLASMA WAVE SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-glow>Glow: 1.0</button>' +
          '<button type="button" class="v7-btn" data-bend>Bend: 1.0</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>hover to swell the plasma · click to flare · adapts to active Serum pack</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var glowBtn = root.querySelector('[data-glow]');
      var bendBtn = root.querySelector('[data-bend]');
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
      var programs = gl ? {
        coarse: link(gl, COARSE),
        fine: link(gl, FINE),
        down: link(gl, DOWN),
        up: link(gl, UP),
        composite: link(gl, COMPOSITE)
      } : null;
      var ok = programs && programs.coarse && programs.fine && programs.down && programs.up && programs.composite;
      if (!gl || !ok) {
        if (gl && programs) {
          for (var pk in programs) if (programs[pk]) gl.deleteProgram(programs[pk].program);
        }
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Plasma Wave native Blood component remains available via <code>serumui.components.plasma_wave</code>.</div>';
        emit('plasma_wave — WebGL2 fallback active');
        return function () {};
      }

      var floatTargets = !!gl.getExtension('EXT_color_buffer_float');
      var range = floatTargets ? 1 : 0.25;

      var buffer = gl.createBuffer();
      var vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);

      function createTarget() {
        return { texture: gl.createTexture(), framebuffer: gl.createFramebuffer(), width: 0, height: 0 };
      }
      function sizeTarget(target, width, height) {
        if (target.width === width && target.height === height) return;
        target.width = width;
        target.height = height;
        gl.bindTexture(gl.TEXTURE_2D, target.texture);
        if (floatTargets) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
        } else {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
      }
      var coarse = createTarget();
      var fine = createTarget();
      var down = [];
      for (var dl = 0; dl <= BLOOM_LEVELS; dl++) down.push(createTarget());
      var up = [];
      for (var ul = 0; ul < BLOOM_LEVELS; ul++) up.push(createTarget());

      var probe = makeProbe();
      var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var colorCache = new Map();
      function toLinear(value) {
        if (colorCache.has(value)) return colorCache.get(value);
        var rgb = [1, 1, 1];
        if (probe) {
          probe.clearRect(0, 0, 1, 1);
          probe.fillStyle = '#000000';
          probe.fillStyle = value;
          probe.fillRect(0, 0, 1, 1);
          var d = probe.getImageData(0, 0, 1, 1).data;
          rgb = [Math.pow(d[0] / 255, 2.2), Math.pow(d[1] / 255, 2.2), Math.pow(d[2] / 255, 2.2)];
        }
        colorCache.set(value, rgb);
        return rgb;
      }

      var theme = { color1: [0.75, 0.02, 0.02], color2: [0.3, 0.48, 0.82], light: 0, sig: '' };
      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var accent = cs.getPropertyValue('--accent').trim() || '#e02424';
        var linkC = cs.getPropertyValue('--link').trim() || '#93baed';
        var bg = cs.getPropertyValue('--bg').trim() || '#060607';
        var sig = accent + '|' + linkC + '|' + bg;
        if (sig === theme.sig) return false;
        theme.sig = sig;
        theme.color1 = toLinear(accent);
        theme.color2 = toLinear(linkC);
        var bgRgb = [0.024, 0.024, 0.027];
        if (probe) {
          probe.clearRect(0, 0, 1, 1);
          probe.fillStyle = '#000000';
          probe.fillStyle = bg;
          probe.fillRect(0, 0, 1, 1);
          var d = probe.getImageData(0, 0, 1, 1).data;
          bgRgb = [d[0] / 255, d[1] / 255, d[2] / 255];
        }
        theme.light = (0.2126 * bgRgb[0] + 0.7152 * bgRgb[1] + 0.0722 * bgRgb[2]) > 0.55 ? 1 : 0;
        return true;
      }

      var DEFAULTS = {
        speed: 1, speed1: 0.05, speed2: 0.05, dir2: 1, bend1: 1, bend2: 0.5,
        thickness: 0.3, focalLength: 1.25, rotationDeg: 0, xOffset: 0, yOffset: 0,
        brightness: 1, glow: 1, core: 0.6, grain: 0.03, quality: 1
      };
      var S = {
        glowIdx: 1, bendIdx: 1, paused: false, dirty: true,
        color1: '#e02424', color2: '#93baed'
      };
      function settings() {
        var bendMul = BEND_STEPS[S.bendIdx];
        return {
          color1: S.color1, color2: S.color2,
          speed: DEFAULTS.speed, speed1: DEFAULTS.speed1, speed2: DEFAULTS.speed2, dir2: DEFAULTS.dir2,
          bend1: DEFAULTS.bend1 * bendMul, bend2: DEFAULTS.bend2 * bendMul,
          thickness: DEFAULTS.thickness, focalLength: DEFAULTS.focalLength,
          rotation: (DEFAULTS.rotationDeg * Math.PI) / 180, xOffset: DEFAULTS.xOffset, yOffset: DEFAULTS.yOffset,
          brightness: DEFAULTS.brightness, glow: GLOW_STEPS[S.glowIdx], core: DEFAULTS.core, grain: DEFAULTS.grain,
          quality: DEFAULTS.quality, lightMode: theme.light
        };
      }

      var view = { width: 1, height: 1, fineWidth: 1, fineHeight: 1, coarseWidth: 1, coarseHeight: 1 };
      var pointer = { x: 0, y: 0, inside: false };
      var state = { time: 0, heat: 0, heatVelocity: 0, heatX: 0, lensX: 0, lensY: 0 };
      var raf = 0;
      var last = 0;
      var visible = true;
      var lost = false;
      var themeTimer = 0;

      function heatTarget(s) {
        if (!pointer.inside || reduced) return null;
        var x = pointer.x + s.xOffset - view.width / 2;
        var y = view.height - pointer.y + s.yOffset - view.height / 2;
        var c = Math.cos(s.rotation);
        var sn = Math.sin(s.rotation);
        return (7 * (c * x + sn * y)) / view.height / s.focalLength - 15;
      }

      function run(entry, target, width, height) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.framebuffer : null);
        gl.viewport(0, 0, width, height);
        gl.useProgram(entry.program);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function bindTexture(entry, name, unit, texture) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(entry.uniforms[name], unit);
      }

      function setScene(entry, s, presence) {
        var u = entry.uniforms;
        gl.useProgram(entry.program);
        gl.uniform2f(u.uView, view.width, view.height);
        gl.uniform2f(u.uOffset, s.xOffset, s.yOffset);
        gl.uniform1f(u.uRotation, s.rotation);
        gl.uniform1f(u.uFocalLength, s.focalLength);
        gl.uniform1f(u.uTime, state.time);
        gl.uniform1f(u.uSpeed1, s.speed1);
        gl.uniform1f(u.uSpeed2, s.speed2);
        gl.uniform1f(u.uDir2, s.dir2);
        gl.uniform1f(u.uBend1, s.bend1 * (0.3 + 0.7 * presence));
        gl.uniform1f(u.uBend2, s.bend2 * (0.3 + 0.7 * presence));
        gl.uniform1f(u.uThickness, s.thickness);
        gl.uniform3f(u.uHeat, state.heatX, state.heat, 1.4);
        gl.uniform3fv(u.uColor1, toLinear(s.color1));
        gl.uniform3fv(u.uColor2, toLinear(s.color2));
        gl.uniform1f(u.uCore, s.core);
        gl.uniform1f(u.uRange, range);
      }

      function render() {
        if (lost) return;
        readTheme();
        var s = settings();
        var presence = 1;
        gl.bindVertexArray(vao);
        sizeTarget(coarse, view.coarseWidth, view.coarseHeight);
        sizeTarget(fine, view.fineWidth, view.fineHeight);

        setScene(programs.coarse, s, presence);
        gl.uniform2f(programs.coarse.uniforms.uScale, view.width / view.coarseWidth, view.height / view.coarseHeight);
        run(programs.coarse, coarse, view.coarseWidth, view.coarseHeight);

        var refine = programs.fine;
        setScene(refine, s, presence);
        gl.uniform2f(refine.uniforms.uScale, view.width / view.fineWidth, view.height / view.fineHeight);
        gl.uniform2f(refine.uniforms.uCoarseSize, view.coarseWidth, view.coarseHeight);
        gl.uniform2f(refine.uniforms.uFineSize, view.fineWidth, view.fineHeight);
        bindTexture(refine, 'uCoarse', 0, coarse.texture);
        run(refine, fine, view.fineWidth, view.fineHeight);

        var source = fine;
        for (var level = 0; level <= BLOOM_LEVELS; level++) {
          var target = down[level];
          var width = level === 0 ? Math.round(view.width / 2) : source.width >> 1;
          var height = level === 0 ? Math.round(view.height / 2) : source.height >> 1;
          sizeTarget(target, Math.max(1, width), Math.max(1, height));
          gl.useProgram(programs.down.program);
          gl.uniform2f(programs.down.uniforms.uTexel, 1 / source.width, 1 / source.height);
          gl.uniform2f(programs.down.uniforms.uTarget, target.width, target.height);
          bindTexture(programs.down, 'uSource', 0, source.texture);
          run(programs.down, target, target.width, target.height);
          source = target;
        }
        for (var upLevel = BLOOM_LEVELS - 1; upLevel >= 1; upLevel--) {
          var from = upLevel === BLOOM_LEVELS - 1 ? down[BLOOM_LEVELS] : up[upLevel + 1];
          var upTarget = up[upLevel];
          sizeTarget(upTarget, down[upLevel].width, down[upLevel].height);
          gl.useProgram(programs.up.program);
          gl.uniform2f(programs.up.uniforms.uTexel, 1 / from.width, 1 / from.height);
          gl.uniform2f(programs.up.uniforms.uTarget, upTarget.width, upTarget.height);
          bindTexture(programs.up, 'uSource', 0, from.texture);
          bindTexture(programs.up, 'uBase', 1, down[upLevel].texture);
          run(programs.up, upTarget, upTarget.width, upTarget.height);
        }

        var composite = programs.composite;
        var c = composite.uniforms;
        gl.useProgram(composite.program);
        gl.uniform2f(c.uResolution, canvas.width, canvas.height);
        gl.uniform1f(c.uExposure, (2.4 * s.brightness) / range);
        gl.uniform1f(c.uGlow, s.glow);
        gl.uniform1f(c.uCore, s.core);
        gl.uniform1f(c.uPresence, presence * presence);
        gl.uniform1f(c.uGrain, s.grain);
        gl.uniform1f(c.uFade, 0.0);
        gl.uniform1f(c.uOpacity, 1.0);
        gl.uniform1f(c.uTime, state.time);
        gl.uniform1f(c.uLightMode, s.lightMode);
        gl.uniform3f(
          c.uLens,
          (state.lensX * canvas.width) / view.width,
          ((view.height - state.lensY) * canvas.height) / view.height,
          state.heat
        );
        bindTexture(composite, 'uLight', 0, fine.texture);
        bindTexture(composite, 'uBloom', 1, up[1].texture);
        run(composite, null, canvas.width, canvas.height);
        gl.bindVertexArray(null);
      }

      function updateChip() {
        if (chipState) {
          chipState.textContent = '2 ribbons · glow ' + GLOW_STEPS[S.glowIdx].toFixed(1) + (S.paused ? ' · paused' : '');
        }
        if (glowBtn) glowBtn.textContent = 'Glow: ' + GLOW_STEPS[S.glowIdx].toFixed(1);
        if (bendBtn) bendBtn.textContent = 'Bend: ' + BEND_STEPS[S.bendIdx].toFixed(1);
        if (pauseBtn) {
          pauseBtn.textContent = S.paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', S.paused);
        }
      }

      function frame(now) {
        raf = 0;
        if (lost || !visible || document.hidden) return;
        var dt = last ? clamp((now - last) / 1000, 0.0005, 0.05) : 1 / 60;
        last = now;
        if (!S.paused && !reduced) {
          var s = settings();
          state.time += dt * s.speed;
          var target = heatTarget(s);
          if (target !== null) state.heatX += (target - state.heatX) * (1 - Math.exp(-dt * 6));
          state.heatVelocity += (120 * ((target === null ? 0 : 1) - state.heat) - 19 * state.heatVelocity) * dt;
          state.heat = clamp(state.heat + state.heatVelocity * dt, 0, 1.15);
          state.lensX += (pointer.x - state.lensX) * (1 - Math.exp(-dt * 8));
          state.lensY += (pointer.y - state.lensY) * (1 - Math.exp(-dt * 8));
          render();
          S.dirty = false;
        } else if (S.dirty) {
          S.dirty = false;
          render();
        }
        raf = requestAnimationFrame(frame);
      }

      function ensure() {
        if (!raf && !lost && visible && !document.hidden) {
          last = 0;
          raf = requestAnimationFrame(frame);
        }
      }

      function resize() {
        var s = settings();
        var width = Math.max(1, box.clientWidth);
        var height = Math.max(1, box.clientHeight);
        var ratio = Math.min(window.devicePixelRatio || 1, 2);
        view.width = width;
        view.height = height;
        canvas.width = Math.max(1, Math.round(width * ratio));
        canvas.height = Math.max(1, Math.round(height * ratio));
        var scale = s.quality;
        if (width * height * scale * scale > MAX_LIGHT_PIXELS) scale = Math.sqrt(MAX_LIGHT_PIXELS / (width * height));
        view.fineWidth = Math.max(1, Math.round(width * scale));
        view.fineHeight = Math.max(1, Math.round(height * scale));
        view.coarseWidth = Math.max(1, Math.round(view.fineWidth / COARSE_RATIO));
        view.coarseHeight = Math.max(1, Math.round(view.fineHeight / COARSE_RATIO));
        render();
        ensure();
      }

      function onMove(e) {
        var r = box.getBoundingClientRect();
        pointer.x = e.clientX - r.left;
        pointer.y = e.clientY - r.top;
        pointer.inside = pointer.x >= 0 && pointer.y >= 0 && pointer.x <= r.width && pointer.y <= r.height;
        if (!S.paused && !reduced) S.dirty = true;
      }
      function onLeave() {
        pointer.inside = false;
        if (!S.paused && !reduced) S.dirty = true;
      }
      function onDown(e) {
        onMove(e);
        if (!pointer.inside || reduced) return;
        var s = settings();
        var target = heatTarget(s);
        if (target !== null) state.heatX = target;
        state.heatVelocity += 2.8;
        S.dirty = true;
        emit('plasma_wave · flare at x=' + Math.round(pointer.x) + 'px · glow ' + s.glow.toFixed(1));
      }
      function onGlow() {
        S.glowIdx = (S.glowIdx + 1) % GLOW_STEPS.length;
        updateChip();
        render();
        emit('plasma_wave · bloom glow ' + GLOW_STEPS[S.glowIdx].toFixed(1));
      }
      function onBend() {
        S.bendIdx = (S.bendIdx + 1) % BEND_STEPS.length;
        updateChip();
        render();
        emit('plasma_wave · ribbon bend ' + BEND_STEPS[S.bendIdx].toFixed(1) + 'x');
      }
      function onPause() {
        S.paused = !S.paused;
        updateChip();
        last = 0;
        S.dirty = true;
        if (S.paused) render();
        emit('plasma_wave · ' + (S.paused ? 'paused' : 'running'));
      }
      function onReset() {
        S.glowIdx = 1; S.bendIdx = 1; S.paused = false;
        state.time = 0; state.heat = 0; state.heatVelocity = 0; state.heatX = 0; state.lensX = 0; state.lensY = 0;
        pointer.x = 0; pointer.y = 0; pointer.inside = false;
        last = 0;
        updateChip();
        render();
        S.dirty = false;
        ensure();
        emit('plasma_wave · reset to twin ribbons');
      }
      function onVisibility() { last = 0; S.dirty = true; ensure(); }
      function onLost(e) {
        e.preventDefault();
        lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
        emit('plasma_wave · WebGL context lost');
      }

      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function () { resize(); }) : null;
      if (ro) ro.observe(box);
      else window.addEventListener('resize', resize);
      var io = typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(function (entries) {
            visible = entries.some(function (en) { return en.isIntersecting; });
            if (visible) { last = 0; S.dirty = true; ensure(); }
          })
        : null;
      if (io) io.observe(box);
      themeTimer = setInterval(function () {
        if (lost) return;
        if (readTheme()) {
          S.color1 = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#e02424';
          S.color2 = getComputedStyle(document.documentElement).getPropertyValue('--link').trim() || '#93baed';
          if (S.paused || reduced) render();
        }
      }, 600);

      box.addEventListener('pointermove', onMove, { passive: true });
      box.addEventListener('pointerdown', onDown, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);
      document.addEventListener('visibilitychange', onVisibility);
      if (glowBtn) glowBtn.addEventListener('click', onGlow);
      if (bendBtn) bendBtn.addEventListener('click', onBend);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      var cs0 = getComputedStyle(document.documentElement);
      S.color1 = cs0.getPropertyValue('--accent').trim() || '#e02424';
      S.color2 = cs0.getPropertyValue('--link').trim() || '#93baed';
      readTheme();
      updateChip();
      resize();
      raf = requestAnimationFrame(frame);
      emit('plasma_wave · ready · hover to swell, click to flare');

      return function cleanup() {
        lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
        clearInterval(themeTimer);
        if (ro) ro.disconnect();
        else window.removeEventListener('resize', resize);
        if (io) io.disconnect();
        box.removeEventListener('pointermove', onMove);
        box.removeEventListener('pointerdown', onDown);
        box.removeEventListener('pointerleave', onLeave);
        canvas.removeEventListener('webglcontextlost', onLost);
        document.removeEventListener('visibilitychange', onVisibility);
        if (glowBtn) glowBtn.removeEventListener('click', onGlow);
        if (bendBtn) bendBtn.removeEventListener('click', onBend);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          var targets = [coarse, fine].concat(down, up);
          for (var i = 0; i < targets.length; i++) {
            gl.deleteTexture(targets[i].texture);
            gl.deleteFramebuffer(targets[i].framebuffer);
          }
          for (var key in programs) if (programs[key]) gl.deleteProgram(programs[key].program);
          gl.deleteBuffer(buffer);
          gl.deleteVertexArray(vao);
        }
      };
    }
  };
})();

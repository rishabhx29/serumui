/* SerumUI — Round 08 WebGL2 demo: Magic Rings
 * Adapted from React Bits (MagicRings) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var MAX_RINGS = 12;
  var MAX_BURSTS = 3;
  var SLOTS = MAX_RINGS + MAX_BURSTS;
  var SEGMENTS = 128;

  var FULLSCREEN = `
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`;

  var STRIP = `
layout(location = 0) in vec2 aSegment;
uniform mat3 uForward;
uniform vec2 uResolution;
uniform float uUnit;
uniform vec2 uCenter;
uniform vec4 uShape[SLOTS];
uniform vec4 uFrame[SLOTS];
uniform float uReach;
uniform float uSplit;
flat out int vSlot;
out vec2 vPlane;
void main() {
  vec4 shape = uShape[gl_InstanceID];
  vec2 origin = uCenter + uFrame[gl_InstanceID].xy;
  float angle = aSegment.x * 6.2831853;
  vec2 direction = vec2(cos(angle), sin(angle));
  vec3 inner = uForward * vec3(origin + direction * shape.x, 1.0);
  vec3 outer = uForward * vec3(origin + direction * (shape.x + 0.01), 1.0);
  float pixels = length(outer.xy / outer.z - inner.xy / inner.z) * 100.0 * uUnit;
  float band = uReach / max(pixels, 1e-3) + uSplit * shape.x;
  vec2 plane = origin + direction * max(shape.x + aSegment.y * band, 0.0);
  vec3 screen = uForward * vec3(plane, 1.0);
  gl_Position = vec4(screen.xy * (2.0 * uUnit / uResolution), 0.0, screen.z);
  vPlane = plane;
  vSlot = gl_InstanceID;
}`;

  var COMMON = `
uniform vec2 uResolution;
uniform vec2 uScale;
uniform float uUnit;
uniform mat3 uInverse;
uniform vec2 uCenter;
uniform int uCount;
uniform vec4 uShape[SLOTS];
uniform vec4 uFrame[SLOTS];
uniform vec4 uTint[SLOTS];
uniform vec4 uHover;
uniform vec2 uBounds;
uniform float uSplit;
uniform float uOpacity;

out vec4 fragColor;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float angleOf(vec2 v) {
  vec2 a = abs(v);
  float t = min(a.x, a.y) / max(max(a.x, a.y), 1e-6);
  float r = t * (0.5 + 0.1738 * (1.0 - t));
  return a.y > a.x ? 1.0 - r : r;
}

float nearness(vec2 plane) {
  vec2 offset = plane - uHover.xy;
  return uHover.z * exp(-dot(offset, offset) * uHover.w);
}

vec3 prismOf(vec3 tint) {
  return mix(tint, vec3(dot(tint, vec3(0.3333))), 0.65) * 0.85;
}

vec4 toneMap(vec3 light) {
  float peak = max(max(light.r, light.g), light.b);
  if (peak <= 0.0) return vec4(0.0);
  float level = 1.0 - exp(-peak);
  vec3 color = mix(light * (level / peak), vec3(level), smoothstep(1.4, 3.6, peak) * 0.4);
  return vec4(color, level);
}
`;

  var GLOW = `
uniform vec4 uHalo;
uniform vec3 uRange;

float haloOf(float d) {
  float fall = exp(-d * uHalo.y);
  float tight = fall * fall;
  tight *= tight;
  float window = clamp(1.0 - (d - uRange.x) * uRange.y, 0.0, 1.0);
  return (uHalo.z * tight + uHalo.w * fall) * window * window;
}

void main() {
  vec3 projected = uInverse * vec3((gl_FragCoord.xy * uScale - 0.5 * uResolution) / uUnit, 1.0);
  vec2 plane = projected.xy / projected.z;
  vec2 base = plane - uCenter;
  float reach = length(base);
  if (projected.z <= 0.0 || reach < uBounds.x || reach > uBounds.y) {
    fragColor = vec4(0.0);
    return;
  }
  float boost = 1.0 + 1.6 * nearness(plane);
  float limit = uRange.z + uSplit;
  vec3 light = vec3(0.0);
  float alpha = 0.0;

  for (int i = 0; i < SLOTS; i++) {
    if (i >= uCount) break;
    vec4 shape = uShape[i];
    vec4 frame = uFrame[i];
    vec2 w = base - frame.xy;
    float len = length(w);
    float d = abs(len - shape.x);
    if (d > limit) continue;
    float a = angleOf(vec2(dot(w, frame.zw), frame.z * w.y - frame.w * w.x));
    if (a > shape.w) continue;
    float energy = shape.y * max(exp(-shape.z * a * a * a) - 0.002, 0.0) * boost;
    vec3 tint = uTint[i].rgb;
#ifdef PRISM
    float offset = uSplit * shape.x;
    vec3 halo = vec3(haloOf(abs(len - shape.x - offset)), haloOf(d), haloOf(abs(len - shape.x + offset)));
#else
    vec3 halo = vec3(haloOf(d));
#endif
#ifdef LIGHT
    float layer = clamp(energy * dot(halo, vec3(0.3333)), 0.0, 1.0);
    light = tint * layer + light * (1.0 - layer);
    alpha = layer + alpha * (1.0 - layer);
#else
#ifdef PRISM
    tint = prismOf(tint);
#endif
    light += tint * energy * halo;
#endif
  }
#ifdef LIGHT
  fragColor = vec4(light, alpha);
#elif defined(PACKED)
  fragColor = vec4(1.0 - exp(-light), 1.0);
#else
  fragColor = vec4(light, 1.0);
#endif
}`;

  var COMPOSE = `
uniform sampler2D uGlow;
uniform float uGrain;
uniform float uTime;

void main() {
  vec4 glow = texture(uGlow, gl_FragCoord.xy / uResolution);
  float grain = 1.0;
  if (uGrain > 0.0) grain += uGrain * (hash(gl_FragCoord.xy + fract(uTime * 7.31) * 413.0) - 0.5) * 1.8;
  float dither = (hash(gl_FragCoord.xy) - 0.5) / 255.0;
#ifdef LIGHT
  float alpha = clamp(glow.a * grain, 0.0, 1.0);
  if (alpha <= 0.0) {
    fragColor = vec4(0.0);
    return;
  }
  vec3 ink = glow.rgb * grain;
  alpha = clamp(alpha + dither, 0.0, 1.0);
  fragColor = vec4(min(ink, vec3(alpha)), alpha) * uOpacity;
#else
#ifdef PACKED
  vec3 light = -log(1.0 - min(glow.rgb, vec3(0.9995))) * grain;
#else
  vec3 light = glow.rgb * grain;
#endif
  vec4 color = toneMap(light);
  if (color.a <= 0.0) {
    fragColor = vec4(0.0);
    return;
  }
  float alpha = clamp(color.a + dither, 0.0, 1.0);
  fragColor = vec4(min(color.rgb, vec3(alpha)), alpha) * uOpacity;
#endif
}`;

  var LINE = `
flat in int vSlot;
in vec2 vPlane;
uniform float uWidth;

float coverage(float pixels, float halfWidth) {
  return clamp(max(halfWidth, 0.5) - pixels + 0.5, 0.0, 1.0) * min(halfWidth * 2.0, 1.0);
}

void main() {
  vec4 shape = uShape[vSlot];
  vec4 frame = uFrame[vSlot];
  vec4 tint = uTint[vSlot];
  vec2 w = vPlane - uCenter - frame.xy;
  float len = length(w);
  float stretch = 1.0 / max(length(vec2(dFdx(len), dFdy(len))), 1e-6);
  float a = angleOf(vec2(dot(w, frame.zw), frame.z * w.y - frame.w * w.x));
  float near = nearness(vPlane);
  float energy = shape.y * max(exp(-shape.z * a * a * a) - 0.002, 0.0) * (1.0 + 1.6 * near) * step(a, shape.w);
  float halfWidth = uWidth * (1.0 + 0.45 * near) * max(1.0 - a, 0.5) * tint.w;
  float pixels = abs(len - shape.x) * stretch;
#ifdef PRISM
  float offset = uSplit * shape.x;
  vec3 core = vec3(
    coverage(abs(len - shape.x - offset) * stretch, halfWidth),
    coverage(pixels, halfWidth),
    coverage(abs(len - shape.x + offset) * stretch, halfWidth)
  );
#else
  vec3 core = vec3(coverage(pixels, halfWidth));
#endif
#ifdef LIGHT
  float hot = core.g * clamp(1.0 - pixels / max(halfWidth * 0.35, 0.3), 0.0, 1.0);
  float layer = energy * max(max(core.r, core.g), core.b);
  if (layer <= 0.0) discard;
#ifdef PRISM
  vec3 color = clamp(1.0 - (1.0 - tint.rgb) * core * 1.4, 0.0, 1.0);
#else
  vec3 color = tint.rgb;
#endif
  color = mix(color, vec3(1.0), hot * 0.7);
  fragColor = vec4(color * layer, layer) * uOpacity;
#else
#ifdef PRISM
  vec4 color = toneMap(prismOf(tint.rgb) * energy * core * 1.7);
#else
  vec4 color = toneMap(tint.rgb * energy * core * 1.7);
#endif
  if (color.a <= 0.0) discard;
  fragColor = color * uOpacity;
#endif
}`;

  var FRAGMENTS = { glow: GLOW, compose: COMPOSE, line: LINE };
  var PASSES = ['glow', 'compose', 'line'];
  var MOTIONS = ['pulse', 'ripple', 'breathe'];
  var RING_STEPS = [4, 6, 8, 10];
  var CYCLE = 3.45;
  var STAGGER = 0.5;
  var DEPTH = 2.6;
  var BURST_LIFE = 1.1;
  var BURST_SPEED = 0.9;

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function smoothstep(from, to, value) {
    var t = clamp((value - from) / (to - from), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function pulseLife(t) {
    return Math.min(smoothstep(0, 0.7, t), 1 - smoothstep(0.5, 3.25, t));
  }
  function toLinear(channel) {
    return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
  }
  function sqlString(body, flags) {
    var parts = ['#version 300 es', 'precision highp float;', '#define SLOTS ' + SLOTS];
    for (var i = 0; i < flags.length; i++) parts.push('#define ' + flags[i]);
    parts.push(body);
    return parts.join('\n');
  }

  function compile(gl, type, source) {
    var shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }

  function link(gl, vertexSource, fragmentSource) {
    var vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
    var fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
    var program = vertex && fragment ? gl.createProgram() : null;
    if (!vertex || !fragment || !program) {
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
      if (program) gl.deleteProgram(program);
      return null;
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    var ok = gl.getProgramParameter(program, gl.LINK_STATUS);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!ok) {
      gl.deleteProgram(program);
      return null;
    }
    var uniforms = {};
    var count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (var index = 0; index < count; index++) {
      var info = gl.getActiveUniform(program, index);
      if (info) uniforms[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(program, info.name);
    }
    return { program: program, uniforms: uniforms };
  }

  function invert(m) {
    var a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5], g = m[6], h = m[7], i = m[8];
    var A = e * i - f * h;
    var B = f * g - d * i;
    var C = d * h - e * g;
    var det = a * A + b * B + c * C;
    return [
      A, c * h - b * i, b * f - c * e,
      B, a * i - c * g, c * d - a * f,
      C, b * g - a * h, a * e - b * d
    ].map(function (value) { return value / det; });
  }

  function planeFor(tiltX, tiltY) {
    var ax = (tiltX * Math.PI) / 180;
    var ay = (tiltY * Math.PI) / 180;
    var cx = Math.cos(ax), sx = Math.sin(ax);
    var cy = Math.cos(ay), sy = Math.sin(ay);
    var forward = [cy, sy * sx, 0, 0, cx, 0, (sy * cx) / DEPTH, -sx / DEPTH, 1];
    return { forward: forward, inverse: invert(forward) };
  }

  function project(m, x, y) {
    var w = m[6] * x + m[7] * y + m[8];
    return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w, w];
  }

  window.V04_DEMOS.magic_rings = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Magic Rings WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Magic Rings · Instanced Halo</span>' +
              '<span class="v7-chip" data-chip-state>6 rings · Pulse</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">MAGIC RINGS SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-rings>Rings: 6</button>' +
          '<button type="button" class="v7-btn" data-mode>Mode: Pulse</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>move to bend the halo · click to send a burst ring · adapts to active Serum pack</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var ringsBtn = root.querySelector('[data-rings]');
      var modeBtn = root.querySelector('[data-mode]');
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
          powerPreference: 'default'
        });
      } catch (e) { gl = null; }

      var vao = null, stripVao = null, stripBuffer = null;
      var glowTexture = null, glowBuffer = null;
      var variants = new Map();
      var floatGlow = false;
      var initialised = false;
      var ok = false;

      function getVariant(flags) {
        var key = flags.join(',');
        if (variants.has(key)) return variants.get(key);
        var programs = PASSES.map(function (name) {
          return link(gl, sqlString(name === 'line' ? STRIP : FULLSCREEN, flags), sqlString(COMMON + FRAGMENTS[name], flags));
        });
        var good = programs[0] && programs[1] && programs[2];
        if (!good) {
          programs.forEach(function (entry) { if (entry) gl.deleteProgram(entry.program); });
          programs = null;
        }
        variants.set(key, programs);
        return programs;
      }

      if (gl) {
        floatGlow = !!gl.getExtension('EXT_color_buffer_float');
        vao = gl.createVertexArray();
        stripVao = gl.createVertexArray();
        stripBuffer = gl.createBuffer();
        var strip = new Float32Array((SEGMENTS + 1) * 4);
        for (var index = 0; index <= SEGMENTS; index++) {
          strip.set([index / SEGMENTS, -1, index / SEGMENTS, 1], index * 4);
        }
        gl.bindVertexArray(stripVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, stripBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, strip, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindVertexArray(null);
        glowTexture = gl.createTexture();
        glowBuffer = gl.createFramebuffer();
        initialised = true;
      }

      if (!gl || !initialised) {
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Magic Rings native Blood component remains available via <code>serumui.components.magic_rings</code>.</div>';
        emit('magic_rings — WebGL2 fallback active');
        return function () {};
      }

      var glowSize = { width: 0, height: 0 };
      var shape = new Float32Array(SLOTS * 4);
      var frameData = new Float32Array(SLOTS * 4);
      var tints = new Float32Array(SLOTS * 4);
      var size = { width: 1, height: 1, ratio: 1, unit: 1 };
      var pointer = { x: 0, y: 0, inside: false, touch: false };
      var spring = { x: 0, y: 0, vx: 0, vy: 0, hover: 0, hoverVelocity: 0 };
      var bursts = [];

      var DEFAULTS = {
        ringCount: 6, motion: 'pulse', speed: 1, lineThickness: 2, glow: 1,
        baseRadius: 0.35, radiusStep: 0.1, expansion: 0.1, taper: 1.5,
        rotation: 0, spin: 0, tilt: 0, dispersion: 0, grain: 0, opacity: 1,
        followMouse: false, mouseInfluence: 0.2, hoverScale: 1.2, hoverIntensity: 1,
        parallax: 0.05, clickBurst: true, maxRatio: 2
      };
      var S = { ringIdx: 1, motionIdx: 0, paused: false };
      var introLive = false;
      var time = 1.6;
      var clock = 0;
      var raf = 0;
      var last = 0;
      var visible = true;
      var lost = false;
      var disposed = false;
      var dirty = true;
      var themeTimer = 0;

      var probe = document.createElement('canvas');
      probe.width = 1; probe.height = 1;
      var pctx = probe.getContext('2d', { willReadFrequently: true });
      var parseCache = {};
      function parseColor(value, fallback) {
        var key = String(value || '').trim();
        if (!key) return fallback;
        if (parseCache[key]) return parseCache[key];
        if (!pctx) return fallback;
        try {
          pctx.clearRect(0, 0, 1, 1);
          pctx.fillStyle = '#000000';
          pctx.fillStyle = key;
          pctx.fillRect(0, 0, 1, 1);
          var d = pctx.getImageData(0, 0, 1, 1).data;
          var rgb = [d[0] / 255, d[1] / 255, d[2] / 255];
          parseCache[key] = rgb;
          return rgb;
        } catch (e) {
          return fallback;
        }
      }
      var theme = {
        sig: '', light: false,
        color1: [0.66, 0.33, 0.97], color2: [0.39, 0.4, 0.95]
      };
      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var accent = cs.getPropertyValue('--accent').trim() || '#e02424';
        var linkC = cs.getPropertyValue('--link').trim() || '#93baed';
        var bg = cs.getPropertyValue('--bg').trim() || '#060607';
        var sig = accent + '|' + linkC + '|' + bg;
        if (sig === theme.sig) return false;
        theme.sig = sig;
        var first = parseColor(accent, [0.88, 0.14, 0.14]);
        var second = parseColor(linkC, [0.58, 0.73, 0.93]);
        var bgRgb = parseColor(bg, [0.024, 0.024, 0.027]);
        var luma = 0.2126 * bgRgb[0] + 0.7152 * bgRgb[1] + 0.0722 * bgRgb[2];
        theme.light = luma > 0.55;
        theme.color1 = theme.light ? first.slice() : first.map(toLinear);
        theme.color2 = theme.light ? second.slice() : second.map(toLinear);
        return true;
      }

      var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

      function look() {
        return {
          color: theme.color1,
          colorTwo: theme.color2,
          ringCount: RING_STEPS[S.ringIdx],
          motion: MOTIONS[S.motionIdx],
          speed: DEFAULTS.speed,
          lineThickness: DEFAULTS.lineThickness,
          glow: DEFAULTS.glow,
          baseRadius: DEFAULTS.baseRadius,
          radiusStep: DEFAULTS.radiusStep,
          expansion: DEFAULTS.expansion,
          taper: DEFAULTS.taper,
          rotation: (DEFAULTS.rotation * Math.PI) / 180,
          spin: DEFAULTS.spin,
          tilt: clamp(DEFAULTS.tilt, -80, 80),
          dispersion: clamp(DEFAULTS.dispersion, 0, 1),
          grain: clamp(DEFAULTS.grain, 0, 1),
          opacity: clamp(DEFAULTS.opacity, 0, 1),
          followMouse: DEFAULTS.followMouse,
          mouseInfluence: DEFAULTS.mouseInfluence,
          hoverScale: Math.max(0.5, DEFAULTS.hoverScale),
          hoverIntensity: Math.max(0, DEFAULTS.hoverIntensity),
          parallax: DEFAULTS.parallax,
          clickBurst: DEFAULTS.clickBurst,
          light: theme.light,
          maxRatio: clamp(DEFAULTS.maxRatio, 0.5, 3)
        };
      }

      function updateChip() {
        var name = MOTIONS[S.motionIdx].charAt(0).toUpperCase() + MOTIONS[S.motionIdx].slice(1);
        var count = RING_STEPS[S.ringIdx];
        if (chipState) chipState.textContent = count + ' rings · ' + name + (S.paused ? ' · paused' : '');
        if (ringsBtn) ringsBtn.textContent = 'Rings: ' + count;
        if (modeBtn) modeBtn.textContent = 'Mode: ' + name;
        if (pauseBtn) {
          pauseBtn.textContent = S.paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', S.paused);
        }
      }

      function allocateGlow(useFloat) {
        gl.bindTexture(gl.TEXTURE_2D, glowTexture);
        gl.texImage2D(
          gl.TEXTURE_2D, 0,
          useFloat ? gl.RGBA16F : gl.RGBA8,
          glowSize.width, glowSize.height, 0,
          gl.RGBA,
          useFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
          null
        );
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, glowBuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, glowTexture, 0);
        var complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return complete;
      }

      function resize() {
        var s = look();
        var width = Math.max(1, box.clientWidth);
        var height = Math.max(1, box.clientHeight);
        var ratio = Math.min(window.devicePixelRatio || 1, s.maxRatio);
        var cw = Math.max(1, Math.round(width * ratio));
        var ch = Math.max(1, Math.round(height * ratio));
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
        }
        size.width = cw; size.height = ch; size.ratio = ratio;
        size.unit = Math.max(1, Math.min(cw, ch));
        var gw = Math.max(1, Math.ceil(cw / 2));
        var gh = Math.max(1, Math.ceil(ch / 2));
        if (glowSize.width !== gw || glowSize.height !== gh) {
          glowSize.width = gw; glowSize.height = gh;
          if (!allocateGlow(floatGlow)) {
            floatGlow = false;
            allocateGlow(false);
          }
        }
      }

      function flagsFor(s) {
        var flags = [];
        if (s.light) flags.push('LIGHT');
        if (s.dispersion > 0) flags.push('PRISM');
        if (!floatGlow) flags.push('PACKED');
        return flags;
      }

      function ringState(s, index, count) {
        var mix = count > 1 ? index / (count - 1) : 0;
        if (s.motion === 'ripple') {
          var span = count * s.radiusStep + s.expansion;
          var period = CYCLE * Math.max(1, count) * 0.32;
          var phase = time / period + index / count;
          var progress = phase - Math.floor(phase);
          var born = time - progress * period >= -1e-4 || !introLive;
          var life = born ? smoothstep(0, 0.12, progress) * (1 - smoothstep(0.62, 1, progress)) : 0;
          var position = progress * Math.max(1, count - 1);
          return { radius: s.baseRadius + progress * span, life: life, virtual: position, mix: progress, opening: 1 };
        }
        if (s.motion === 'breathe') {
          var wave = Math.sin((time / 4) * Math.PI * 2 - index * 0.55);
          var rise = introLive ? smoothstep(index * 0.12, index * 0.12 + 0.9, time) : 1;
          return {
            radius: s.baseRadius + index * s.radiusStep + s.expansion * 0.5 * (1 + wave),
            life: (0.78 + 0.22 * wave) * rise,
            virtual: index,
            mix: mix,
            opening: 1
          };
        }
        var local = time - index * STAGGER;
        var t = ((local % CYCLE) + CYCLE) % CYCLE;
        var plife = introLive && local < 0 ? 0 : pulseLife(t);
        return {
          radius: s.baseRadius + index * s.radiusStep + (1 - Math.pow(1 - t / CYCLE, 2)) * s.expansion,
          life: plife,
          virtual: index,
          mix: mix,
          opening: introLive && local < CYCLE ? smoothstep(0, 0.9, local) : 1
        };
      }

      function render() {
        if (lost || !gl) return;
        readTheme();
        var s = look();
        var progs = getVariant(flagsFor(s));
        if (!progs) return;
        var count = s.ringCount;
        var hover = spring.hover;
        var still = reduced ? 0 : 1;
        var scale = 1 + (s.hoverScale - 1) * hover * still;
        var mouseX = spring.x * still;
        var mouseY = spring.y * still;
        var leanX = s.tilt - mouseY * s.parallax * 260;
        var leanY = mouseX * s.parallax * 260;
        var view = planeFor(leanX, leanY);
        var center = s.followMouse ? [mouseX * s.mouseInfluence, mouseY * s.mouseInfluence] : [0, 0];
        var spinBase = s.spin * time * 0.6;

        var slots = 0;
        var lowest = Infinity;
        var highest = 0;
        var shiftMax = 0;
        function place(radius, life, cut, angle, shiftX, shiftY, mix, width) {
          if (life <= 0.002) return;
          var gain = 10 * radius * cut * cut * cut;
          shape.set([radius, life, gain, gain > 6.2 ? Math.cbrt(6.2 / gain) : 2], slots * 4);
          frameData.set([shiftX, shiftY, Math.cos(angle), Math.sin(angle)], slots * 4);
          tints.set([
            s.color[0] + (s.colorTwo[0] - s.color[0]) * mix,
            s.color[1] + (s.colorTwo[1] - s.color[1]) * mix,
            s.color[2] + (s.colorTwo[2] - s.color[2]) * mix,
            width
          ], slots * 4);
          lowest = Math.min(lowest, radius);
          highest = Math.max(highest, radius);
          shiftMax = Math.max(shiftMax, Math.hypot(shiftX, shiftY));
          slots++;
        }

        for (var index = 0; index < count; index++) {
          var state = ringState(s, index, count);
          var radius = state.radius * scale;
          var life = state.life;
          for (var bi = 0; bi < bursts.length; bi++) {
            var burst = bursts[bi];
            var bAge = clock - burst.start;
            var bWave = (burst.radius + bAge * BURST_SPEED) * scale;
            var bFade = Math.pow(Math.max(0, 1 - bAge / BURST_LIFE), 1.5);
            var gap = (bWave - radius) / 0.08;
            radius += 0.04 * Math.exp(-gap * gap) * bFade;
            life = Math.min(1.6, life + 0.9 * Math.exp(-gap * gap * 1.6) * bFade);
          }
          var cut = Math.pow(s.taper, state.virtual) / Math.max(0.08, state.opening);
          var angle = s.rotation + spinBase * (index % 2 ? -1 : 1) * (1 + index * 0.15);
          place(radius, life, cut, angle, index * s.parallax * mouseX, index * s.parallax * mouseY, state.mix, 1);
        }
        for (var bj = 0; bj < bursts.length; bj++) {
          var burst2 = bursts[bj];
          var age = clock - burst2.start;
          var fade = Math.pow(Math.max(0, 1 - age / BURST_LIFE), 1.5);
          place((burst2.radius + age * BURST_SPEED) * scale, 1.5 * fade, 0.85, s.rotation, 0, 0, clamp(age / BURST_LIFE, 0, 1), 1.15);
        }

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (!slots) return;

        var glowProgram = progs[0];
        var composeProgram = progs[1];
        var lineProgram = progs[2];

        var glowScale = (s.light ? 0.3 : 1) * (1 - s.dispersion * 0.45);
        var outer = 0.012 + 0.033 * s.glow;
        var innerAmount = 0.5 * Math.min(1, s.glow) * glowScale;
        var outerAmount = 0.9 * s.glow * glowScale;
        var range = outer * 4.5 + 0.008;
        var split = s.dispersion * 0.03;
        var margin = range + split * highest + shiftMax + 0.01;
        var width = s.lineThickness * size.ratio;
        var reach = width * (1 + 0.45 * s.hoverIntensity) * 1.15 + 1.5;
        var cursor = project(view.inverse, pointer.x, pointer.y);

        function shared(program) {
          var u = program.uniforms;
          gl.useProgram(program.program);
          gl.uniform2f(u.uResolution, canvas.width, canvas.height);
          gl.uniform1f(u.uUnit, size.unit);
          gl.uniform2f(u.uCenter, center[0], center[1]);
          gl.uniform1i(u.uCount, slots);
          gl.uniform4fv(u.uShape, shape);
          gl.uniform4fv(u.uFrame, frameData);
          gl.uniform4fv(u.uTint, tints);
          gl.uniform4f(u.uHover, cursor[0] - center[0], cursor[1] - center[1], hover * s.hoverIntensity, 1 / 0.03);
          gl.uniform1f(u.uSplit, split);
          gl.uniform1f(u.uOpacity, s.opacity);
          return u;
        }

        gl.bindVertexArray(vao);
        gl.bindFramebuffer(gl.FRAMEBUFFER, glowBuffer);
        gl.viewport(0, 0, glowSize.width, glowSize.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        var glowU = shared(glowProgram);
        gl.uniform2f(glowU.uScale, canvas.width / glowSize.width, canvas.height / glowSize.height);
        gl.uniformMatrix3fv(glowU.uInverse, true, view.inverse);
        gl.uniform2f(glowU.uBounds, Math.max(0, lowest - margin), highest + margin);
        gl.uniform4f(glowU.uHalo, 0, 1 / outer, innerAmount, outerAmount);
        gl.uniform3f(glowU.uRange, range * 0.45, 1 / (range * 0.55), range);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        var composeU = shared(composeProgram);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, glowTexture);
        gl.uniform1i(composeU.uGlow, 0);
        gl.uniform1f(composeU.uGrain, s.grain);
        gl.uniform1f(composeU.uTime, clock);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        var lineU = shared(lineProgram);
        gl.uniformMatrix3fv(lineU.uForward, true, view.forward);
        gl.uniform1f(lineU.uReach, reach);
        gl.uniform1f(lineU.uWidth, width);
        gl.enable(gl.BLEND);
        if (s.light) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        else gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_COLOR, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindVertexArray(stripVao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2, slots);
        gl.disable(gl.BLEND);
        gl.bindVertexArray(null);
      }

      function ensure() {
        if (disposed || lost || S.paused || reduced || !visible || document.hidden) return;
        if (!raf) {
          last = 0;
          raf = requestAnimationFrame(frame);
        }
      }

      function frame(now) {
        raf = 0;
        if (disposed || lost || S.paused || reduced || !visible || document.hidden) return;
        if (!last) last = now;
        var dt = clamp((now - last) / 1000 || 0, 0, 0.05);
        last = now;
        var s = look();
        clock += dt;
        time += dt * s.speed;

        var targetX = pointer.inside ? pointer.x / Math.max(1e-6, size.width / size.unit) : 0;
        var targetY = pointer.inside ? pointer.y / Math.max(1e-6, size.height / size.unit) : 0;
        var stiffness = 70;
        var damping = 2 * Math.sqrt(stiffness) * 0.9;
        var steps = Math.max(1, Math.ceil(dt / (1 / 240)));
        var h = dt / steps;
        for (var step = 0; step < steps; step++) {
          spring.vx += (stiffness * (targetX - spring.x) - damping * spring.vx) * h;
          spring.vy += (stiffness * (targetY - spring.y) - damping * spring.vy) * h;
          spring.x += spring.vx * h;
          spring.y += spring.vy * h;
          var hoverTarget = pointer.inside ? 1 : 0;
          spring.hoverVelocity += (40 * (hoverTarget - spring.hover) - 2 * Math.sqrt(40) * spring.hoverVelocity) * h;
          spring.hover += spring.hoverVelocity * h;
        }

        for (var index = bursts.length - 1; index >= 0; index--) {
          if (clock - bursts[index].start > BURST_LIFE) bursts.splice(index, 1);
        }
        render();
        if (!S.paused && !reduced && visible && !document.hidden) raf = requestAnimationFrame(frame);
      }

      function wake() {
        if (reduced) return;
        if (S.paused) {
          if (dirty) { dirty = false; render(); }
          return;
        }
        if (visible && !document.hidden) ensure();
      }

      function locate(event) {
        var rect = box.getBoundingClientRect();
        var inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
        var unit = Math.max(1, Math.min(rect.width, rect.height));
        return {
          x: (event.clientX - rect.left - rect.width / 2) / unit,
          y: (rect.top + rect.height / 2 - event.clientY) / unit,
          inside: inside
        };
      }

      function onPointerMove(event) {
        if (event.pointerType === 'touch' && !pointer.touch) return;
        var spot = locate(event);
        pointer.x = spot.x;
        pointer.y = spot.y;
        pointer.inside = spot.inside;
        if (!reduced && !S.paused) ensure();
      }
      function onPointerDown(event) {
        var spot = locate(event);
        if (!spot.inside) return;
        pointer.x = spot.x;
        pointer.y = spot.y;
        pointer.inside = true;
        pointer.touch = event.pointerType === 'touch';
        var s = look();
        var burst = false;
        if (s.clickBurst && !reduced && !S.paused) {
          bursts.push({ start: clock, radius: Math.max(0.04, s.baseRadius * 0.45) });
          if (bursts.length > MAX_BURSTS) bursts.shift();
          burst = true;
          ensure();
        }
        emit('magic_rings · ' + (burst ? 'burst ring' : 'pointer down') + ' · ' + s.ringCount + ' rings ' + s.motion + ' at (' + pointer.x.toFixed(2) + ', ' + pointer.y.toFixed(2) + ')');
      }
      function onPointerUp(event) {
        if (event.pointerType !== 'touch') return;
        pointer.touch = false;
        pointer.inside = false;
        if (!reduced && !S.paused) ensure();
      }
      function onLeave() {
        pointer.inside = false;
        if (!reduced && !S.paused) ensure();
      }

      function renderStatic() {
        dirty = false;
        if (!lost) render();
      }

      function onRings() {
        S.ringIdx = (S.ringIdx + 1) % RING_STEPS.length;
        updateChip();
        renderStatic();
        emit('magic_rings · ' + RING_STEPS[S.ringIdx] + ' concentric rings');
      }
      function onMode() {
        S.motionIdx = (S.motionIdx + 1) % MOTIONS.length;
        updateChip();
        renderStatic();
        emit('magic_rings · ' + MOTIONS[S.motionIdx] + ' motion');
      }
      function onPause() {
        S.paused = !S.paused;
        updateChip();
        if (S.paused) {
          if (raf) { cancelAnimationFrame(raf); raf = 0; }
          renderStatic();
          emit('magic_rings · paused');
        } else {
          last = 0;
          ensure();
          emit('magic_rings · running');
        }
      }
      function onReset() {
        S.ringIdx = 1; S.motionIdx = 0; S.paused = false;
        clock = 0; time = 1.6; introLive = false;
        bursts.length = 0;
        pointer.x = 0; pointer.y = 0; pointer.inside = false; pointer.touch = false;
        spring.x = 0; spring.y = 0; spring.vx = 0; spring.vy = 0; spring.hover = 0; spring.hoverVelocity = 0;
        last = 0;
        updateChip();
        renderStatic();
        ensure();
        emit('magic_rings · reset to 6 pulsing rings');
      }
      function onLost(event) {
        event.preventDefault();
        lost = true;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        emit('magic_rings · WebGL context lost');
      }
      function onVisibility() {
        last = 0;
        if (!document.hidden) { dirty = true; ensure(); }
      }

      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function () {
        resize();
        if (S.paused || reduced) renderStatic();
        ensure();
      }) : null;
      if (ro) ro.observe(box);
      else window.addEventListener('resize', onWindowResize);
      function onWindowResize() {
        resize();
        if (S.paused || reduced) renderStatic();
        ensure();
      }
      var io = typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(function (entries) {
            visible = entries.some(function (entry) { return entry.isIntersecting; });
            if (visible) { last = 0; ensure(); }
          })
        : null;
      if (io) io.observe(box);

      box.addEventListener('pointermove', onPointerMove, { passive: true });
      box.addEventListener('pointerdown', onPointerDown, { passive: true });
      box.addEventListener('pointerup', onPointerUp, { passive: true });
      box.addEventListener('pointercancel', onPointerUp, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);
      document.addEventListener('visibilitychange', onVisibility);
      if (ringsBtn) ringsBtn.addEventListener('click', onRings);
      if (modeBtn) modeBtn.addEventListener('click', onMode);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      themeTimer = setInterval(function () {
        if (lost) return;
        if (readTheme()) {
          if (S.paused || reduced) renderStatic();
          else ensure();
        }
      }, 600);

      readTheme();
      resize();
      var initial = getVariant(flagsFor(look()));
      if (!initial) {
        if (gl && !gl.isContextLost()) {
          gl.deleteVertexArray(vao);
          gl.deleteVertexArray(stripVao);
          gl.deleteBuffer(stripBuffer);
          gl.deleteTexture(glowTexture);
          gl.deleteFramebuffer(glowBuffer);
          variants.forEach(function (progs) {
            if (progs) progs.forEach(function (entry) { if (entry) gl.deleteProgram(entry.program); });
          });
          variants.clear();
        }
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Magic Rings native Blood component remains available via <code>serumui.components.magic_rings</code>.</div>';
        emit('magic_rings — WebGL2 fallback active');
        return function () {};
      }
      updateChip();
      render();

      return function cleanup() {
        if (disposed) return;
        disposed = true;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        clearInterval(themeTimer);
        if (ro) ro.disconnect();
        else window.removeEventListener('resize', onWindowResize);
        if (io) io.disconnect();
        box.removeEventListener('pointermove', onPointerMove);
        box.removeEventListener('pointerdown', onPointerDown);
        box.removeEventListener('pointerup', onPointerUp);
        box.removeEventListener('pointercancel', onPointerUp);
        box.removeEventListener('pointerleave', onLeave);
        canvas.removeEventListener('webglcontextlost', onLost);
        document.removeEventListener('visibilitychange', onVisibility);
        if (ringsBtn) ringsBtn.removeEventListener('click', onRings);
        if (modeBtn) modeBtn.removeEventListener('click', onMode);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          gl.deleteVertexArray(vao);
          gl.deleteVertexArray(stripVao);
          gl.deleteBuffer(stripBuffer);
          gl.deleteTexture(glowTexture);
          gl.deleteFramebuffer(glowBuffer);
          variants.forEach(function (progs) {
            if (progs) progs.forEach(function (entry) { if (entry) gl.deleteProgram(entry.program); });
          });
          variants.clear();
        }
      };
    }
  };
})();

/* SerumUI — Round 08 WebGL2 demo: Splash Cursor
 * Adapted from React Bits (SplashCursor) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. A real-time Navier-Stokes ink simulation
 * (curl, vorticity, divergence, pressure Jacobi, gradient, advection, bloom)
 * contained to the stage canvas, seeded with settled theme-coloured ink. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var QUALITY = {
    low: { sim: 64, dye: 512, iterations: 10 },
    medium: { sim: 96, dye: 1024, iterations: 16 },
    high: { sim: 128, dye: 1440, iterations: 20 }
  };
  var BLOOM_RESOLUTION = 256;
  var BLOOM_ITERATIONS = 4;
  var BLOOM_THRESHOLD = 0.3;
  var BLOOM_KNEE = 0.7;
  var SEED_SPLATS = 9;
  var SEED_BURSTS = 3;
  var SETTLE_STEPS = 20;
  var AMBIENT_PERIOD = 0.62;

  var VERTEX = `#version 300 es
precision highp float;
in vec2 aPosition;
uniform vec2 texelSize;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  vL = vUv - vec2(texelSize.x, 0.0);
  vR = vUv + vec2(texelSize.x, 0.0);
  vT = vUv + vec2(0.0, texelSize.y);
  vB = vUv - vec2(0.0, texelSize.y);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

  var HEADER = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 outColor;
`;

  var SHADERS = {
    copy: `uniform sampler2D uTexture;
void main() {
  outColor = texture(uTexture, vUv);
}`,
    clear: `uniform sampler2D uTexture;
uniform float value;
void main() {
  outColor = value * texture(uTexture, vUv);
}`,
    splat: `uniform sampler2D uTarget;
uniform float aspectRatio;
uniform vec3 color;
uniform vec2 pointA;
uniform vec2 pointB;
uniform float radius;
void main() {
  vec2 scale = vec2(aspectRatio, 1.0);
  vec2 pa = (vUv - pointA) * scale;
  vec2 ba = (pointB - pointA) * scale;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-9), 0.0, 1.0);
  vec2 d = pa - ba * h;
  vec3 base = texture(uTarget, vUv).xyz;
  outColor = vec4(base + exp(-dot(d, d) / radius) * color, 1.0);
}`,
    burst: `uniform sampler2D uTarget;
uniform float aspectRatio;
uniform vec2 point;
uniform float radius;
uniform float strength;
uniform float seed;
void main() {
  vec2 d = (vUv - point) * vec2(aspectRatio, 1.0);
  float distance = length(d);
  vec2 direction = d / max(distance, 0.00001);
  float angle = atan(d.y, d.x);
  float petals = 0.78 + 0.22 * sin(angle * 5.0 + seed) * sin(angle * 3.0 - seed * 1.7);
  vec2 twist = vec2(-direction.y, direction.x) * 0.3 * sin(angle * 4.0 + seed * 2.3);
  float falloff = exp(-dot(d, d) / radius) * distance / sqrt(radius);
  outColor = vec4(texture(uTarget, vUv).xy + (direction * petals + twist) * falloff * strength, 0.0, 1.0);
}`,
    crown: `uniform sampler2D uTarget;
uniform float aspectRatio;
uniform vec2 point;
uniform float radius;
uniform vec3 colorA;
uniform vec3 colorB;
uniform float seed;
void main() {
  vec2 d = (vUv - point) * vec2(aspectRatio, 1.0);
  vec3 ink = exp(-dot(d, d) / (radius * 0.45)) * colorA;
  for (int i = 0; i < 7; i++) {
    float index = float(i);
    float angle = seed + index * 0.8975979 + sin(seed * 3.0 + index * 1.9) * 0.35;
    float reach = sqrt(radius) * (0.75 + 0.45 * fract(sin(seed * 7.1 + index * 3.7) * 43.7));
    float drop = radius * (0.08 + 0.12 * fract(sin(seed * 2.9 + index * 5.3) * 31.9));
    vec2 q = d - vec2(cos(angle), sin(angle)) * reach;
    ink += exp(-dot(q, q) / drop) * mix(colorA, colorB, fract(index * 0.37 + 0.2));
  }
  outColor = vec4(texture(uTarget, vUv).xyz + ink, 1.0);
}`,
    advection: `uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 texelSize;
uniform float dt;
uniform float dissipation;
void main() {
  vec2 coord = vUv - dt * texture(uVelocity, vUv).xy * texelSize;
  outColor = texture(uSource, coord) / (1.0 + dissipation * dt);
}`,
    divergence: `uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).x;
  float R = texture(uVelocity, vR).x;
  float T = texture(uVelocity, vT).y;
  float B = texture(uVelocity, vB).y;
  vec2 C = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) L = -C.x;
  if (vR.x > 1.0) R = -C.x;
  if (vT.y > 1.0) T = -C.y;
  if (vB.y < 0.0) B = -C.y;
  outColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`,
    curl: `uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).y;
  float R = texture(uVelocity, vR).y;
  float T = texture(uVelocity, vT).x;
  float B = texture(uVelocity, vB).x;
  outColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}`,
    vorticity: `uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float curl;
uniform float dt;
void main() {
  float L = texture(uCurl, vL).x;
  float R = texture(uCurl, vR).x;
  float T = texture(uCurl, vT).x;
  float B = texture(uCurl, vB).x;
  float C = texture(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001;
  force *= curl * C;
  force.y *= -1.0;
  vec2 velocity = texture(uVelocity, vUv).xy + force * dt;
  outColor = vec4(clamp(velocity, -1000.0, 1000.0), 0.0, 1.0);
}`,
    pressure: `uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  float divergence = texture(uDivergence, vUv).x;
  outColor = vec4((L + R + B + T - divergence) * 0.25, 0.0, 0.0, 1.0);
}`,
    gradient: `uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  vec2 velocity = texture(uVelocity, vUv).xy - vec2(R - L, T - B);
  outColor = vec4(velocity, 0.0, 1.0);
}`,
    prefilter: `uniform sampler2D uTexture;
uniform vec3 curve;
uniform float threshold;
void main() {
  vec3 c = texture(uTexture, vUv).rgb;
  float br = max(c.r, max(c.g, c.b));
  float rq = clamp(br - curve.x, 0.0, curve.y);
  rq = curve.z * rq * rq;
  c *= max(rq, br - threshold) / max(br, 0.0001);
  outColor = vec4(c, 0.0);
}`,
    blur: `uniform sampler2D uTexture;
uniform float intensity;
void main() {
  vec4 sum = texture(uTexture, vL) + texture(uTexture, vR) + texture(uTexture, vT) + texture(uTexture, vB);
  outColor = sum * 0.25 * intensity;
}`,
    display: `uniform sampler2D uTexture;
uniform sampler2D uBloom;
uniform vec2 texelSize;
uniform float shading;
uniform float bloom;
uniform float light;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
void main() {
  vec3 c = texture(uTexture, vUv).rgb;
  if (shading > 0.0) {
    float dx = length(texture(uTexture, vR).rgb) - length(texture(uTexture, vL).rgb);
    float dy = length(texture(uTexture, vT).rgb) - length(texture(uTexture, vB).rgb);
    vec3 n = normalize(vec3(dx, dy, length(texelSize)));
    c *= mix(1.0, clamp(n.z + 0.7, 0.7, 1.0), shading);
  }
  if (bloom > 0.0) {
    c += max(texture(uBloom, vUv).rgb, 0.0) * bloom;
  }
  c = max(c, 0.0);
  float peak = max(c.r, max(c.g, c.b));
  float grain = (hash(gl_FragCoord.xy) - 0.5) / 255.0 * smoothstep(0.0, 0.03, peak);
  if (light > 0.5) {
    vec3 transmit = exp(-2.4 * c);
    float low = min(transmit.r, min(transmit.g, transmit.b));
    float alpha = clamp(1.0 - low + grain, 0.0, 1.0);
    outColor = vec4(min(transmit - low, vec3(alpha)), alpha);
  } else {
    c = max(c + grain, 0.0);
    float alpha = clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0);
    outColor = vec4(min(c, vec3(alpha)), alpha);
  }
}`
  };

  function clamp(value, lo, hi) { return Math.min(hi, Math.max(lo, value)); }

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
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  window.V04_DEMOS.splash_cursor = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Splash cursor Navier-Stokes fluid WebGL2 demo"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Splash cursor · Navier–Stokes ink</span>' +
              '<span class="v7-chip" data-chip-state>high · 20 Jacobi steps</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">SPLASH CURSOR SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-burst>Burst</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>drag to paint swirling ink trails, click to burst a colourful splash · adapts to active Serum pack</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var burstBtn = root.querySelector('[data-burst]');
      var pauseBtn = root.querySelector('[data-pause]');
      var resetBtn = root.querySelector('[data-reset]');
      var chipState = root.querySelector('[data-chip-state]');
      var emit = typeof out === 'function' ? out : function () {};
      if (!box || !canvas) return function () {};

      function fail() {
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 float render targets unavailable in this browser — Splash cursor native Blood component remains available via <code>serumui.components.splash_cursor</code>.</div>';
        emit('splash_cursor · WebGL2 fallback active');
        return function () {};
      }

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', {
          alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false
        });
      } catch (e) { gl = null; }
      if (!gl) return fail();
      try {
        gl.getExtension('EXT_color_buffer_float');
        gl.getExtension('EXT_color_buffer_half_float');
      } catch (e1) { /* surfaced by renderable checks below */ }

      function renderable(internal, format) {
        var texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, internal, 4, 4, 0, format, gl.HALF_FLOAT, null);
        var fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        var complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.deleteFramebuffer(fbo);
        gl.deleteTexture(texture);
        return complete;
      }
      try {
        if (!renderable(gl.RGBA16F, gl.RGBA)) return fail();
      } catch (e2) { return fail(); }
      var rgba = { internal: gl.RGBA16F, format: gl.RGBA };
      var rg = { internal: gl.RG16F, format: gl.RG };
      try {
        if (renderable(gl.RG16F, gl.RG)) rg = { internal: gl.RG16F, format: gl.RG };
      } catch (e3) { rg = rgba; }
      var r = { internal: gl.R16F, format: gl.RED };
      try {
        if (renderable(gl.R16F, gl.RED)) r = { internal: gl.R16F, format: gl.RED };
        else r = rg;
      } catch (e4) { r = rg; }

      function compile(type, source) {
        var shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
        if (window.console && console.warn) console.warn('[splash-cursor] shader compile failed:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      var programs = {};
      var broken = false;
      var vertex = compile(gl.VERTEX_SHADER, VERTEX);
      if (!vertex) return fail();
      Object.keys(SHADERS).forEach(function (name) {
        if (broken) return;
        var fragment = compile(gl.FRAGMENT_SHADER, HEADER + SHADERS[name]);
        var program = fragment ? gl.createProgram() : null;
        if (!fragment || !program) { broken = true; return; }
        gl.attachShader(program, vertex);
        gl.attachShader(program, fragment);
        gl.bindAttribLocation(program, 0, 'aPosition');
        gl.linkProgram(program);
        gl.deleteShader(fragment);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          if (window.console && console.warn) console.warn('[splash-cursor] link failed:', gl.getProgramInfoLog(program));
          broken = true;
          return;
        }
        var uniforms = {};
        var count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
        for (var i = 0; i < count; i++) {
          var info = gl.getActiveUniform(program, i);
          if (info) uniforms[info.name] = gl.getUniformLocation(program, info.name);
        }
        programs[name] = { program: program, uniforms: uniforms };
      });
      gl.deleteShader(vertex);
      if (broken || !programs.display || !programs.splat || !programs.advection) {
        Object.keys(programs).forEach(function (key) {
          if (programs[key] && programs[key].program) gl.deleteProgram(programs[key].program);
        });
        return fail();
      }

      var buffer = gl.createBuffer();
      var vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      var targets = [];
      var disposed = false;
      var lost = false;

      function use(name) {
        var item = programs[name];
        gl.useProgram(item.program);
        return item.uniforms;
      }
      function blit(target) {
        if (target) {
          gl.viewport(0, 0, target.width, target.height);
          gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
        } else {
          gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        }
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      function createTarget(width, height, format, filter) {
        gl.activeTexture(gl.TEXTURE0);
        var texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, format.internal, width, height, 0, format.format, gl.HALF_FLOAT, null);
        var fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        gl.viewport(0, 0, width, height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        var target = {
          texture: texture,
          fbo: fbo,
          width: width,
          height: height,
          texelX: 1 / width,
          texelY: 1 / height,
          attach: function (unit) {
            gl.activeTexture(gl.TEXTURE0 + unit);
            gl.bindTexture(gl.TEXTURE_2D, texture);
            return unit;
          }
        };
        targets.push(target);
        return target;
      }
      function destroyTarget(target) {
        if (!target) return;
        gl.deleteFramebuffer(target.fbo);
        gl.deleteTexture(target.texture);
        var idx = targets.indexOf(target);
        if (idx >= 0) targets.splice(idx, 1);
      }
      function clearTarget(target) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
        gl.viewport(0, 0, target.width, target.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      function reshape(target, width, height, format) {
        gl.bindTexture(gl.TEXTURE_2D, target.texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, format.internal, width, height, 0, format.format, gl.HALF_FLOAT, null);
        target.width = width;
        target.height = height;
        target.texelX = 1 / width;
        target.texelY = 1 / height;
      }
      function createDouble(width, height, format, filter) {
        var pair = {
          read: createTarget(width, height, format, filter),
          write: createTarget(width, height, format, filter),
          width: width,
          height: height,
          texelX: 1 / width,
          texelY: 1 / height,
          swap: function () {
            var current = pair.read;
            pair.read = pair.write;
            pair.write = current;
          }
        };
        return pair;
      }
      function resizeDouble(pair, width, height, format, filter, keep) {
        if (keep) {
          var next = createTarget(width, height, format, filter);
          var u = use('copy');
          gl.uniform1i(u.uTexture, pair.read.attach(0));
          blit(next);
          destroyTarget(pair.read);
          pair.read = next;
        } else {
          reshape(pair.read, width, height, format);
        }
        reshape(pair.write, width, height, format);
        pair.width = width;
        pair.height = height;
        pair.texelX = 1 / width;
        pair.texelY = 1 / height;
      }

      function resolution(base) {
        var width = canvas.width;
        var height = canvas.height;
        var aspect = Math.max(width, height) / Math.max(1, Math.min(width, height));
        var shortSide = Math.max(1, Math.round(base));
        var longSide = Math.max(1, Math.round(base * aspect));
        return width > height ? { width: longSide, height: shortSide } : { width: shortSide, height: longSide };
      }
      function fit() {
        var ratio = Math.min(window.devicePixelRatio || 1, 2);
        var width = Math.max(1, Math.floor(box.clientWidth * ratio));
        var height = Math.max(1, Math.floor(box.clientHeight * ratio));
        if (canvas.width === width && canvas.height === height) return false;
        canvas.width = width;
        canvas.height = height;
        return true;
      }

      var settings = {
        palette: [[0.878, 0.141, 0.141], [0.576, 0.729, 0.929], [0.878, 0.682, 0.341]],
        rainbow: false,
        colorSpeed: 0.4,
        intensity: 1,
        size: 1,
        force: 1,
        swirl: 3,
        trail: 1,
        momentum: 1,
        shading: 1,
        glow: 0,
        quality: 'high',
        clickSplash: true,
        light: false
      };
      function sizes() {
        var q = QUALITY[settings.quality];
        var shortSide = Math.min(canvas.width, canvas.height);
        return { sim: resolution(q.sim), ink: resolution(Math.max(q.sim, Math.min(q.dye, shortSide))) };
      }

      // Theme sync from the active Serum pack.
      var parse = makeColorProbe();
      var theme = { sig: '', light: false };
      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var accent = cs.getPropertyValue('--accent').trim() || '#e02424';
        var linkC = cs.getPropertyValue('--link').trim() || '#93baed';
        var warn = cs.getPropertyValue('--warn').trim() || '#e0ae57';
        var bg = cs.getPropertyValue('--bg').trim() || '#060607';
        var sig = accent + '|' + linkC + '|' + warn + '|' + bg;
        if (sig === theme.sig) return false;
        theme.sig = sig;
        var acc = parse(accent, [0.878, 0.141, 0.141]);
        var lnk = parse(linkC, [0.576, 0.729, 0.929]);
        var wrn = parse(warn, [0.878, 0.682, 0.341]);
        var bgr = parse(bg, [0.024, 0.024, 0.027]);
        var luma = 0.2126 * bgr[0] + 0.7152 * bgr[1] + 0.0722 * bgr[2];
        theme.light = luma > 0.55;
        settings.light = theme.light;
        var bright = function (c, t) { return mix3(c, [1, 1, 1], t); };
        settings.palette = [
          bright(acc, theme.light ? 0.0 : 0.02),
          mix3(lnk, acc, theme.light ? 0.1 : 0.12),
          mix3(wrn, theme.light ? acc : lnk, 0.14)
        ];
        return true;
      }
      readTheme();

      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var state = { paused: false, visible: true, cleaned: false };
      var timeBase = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      var dye = null, velocity = null, pressure = null, divergence = null, curl = null;
      var bloom = null, bloomChain = [];
      var raf = 0, last = 0, lastActivity = 0;
      var pointers = new Map();
      var bursts = [];
      var seedRng = null;
      var liveRng = mulberry32(0xA11CE5);
      var burstSeed = 1;
      var ambientClock = 0;
      var ambientCount = 0;

      function dropBloom() {
        destroyTarget(bloom);
        bloomChain.forEach(destroyTarget);
        bloom = null;
        bloomChain = [];
      }
      function ensureBloom() {
        if (bloom) return bloom;
        var size = resolution(BLOOM_RESOLUTION);
        var created = createTarget(size.width, size.height, rgba, gl.LINEAR);
        for (var i = 0; i < BLOOM_ITERATIONS; i++) {
          var width = size.width >> (i + 1);
          var height = size.height >> (i + 1);
          if (width < 2 || height < 2) break;
          bloomChain.push(createTarget(width, height, rgba, gl.LINEAR));
        }
        bloom = created;
        return created;
      }

      function resize(allowSeed) {
        var changed = fit();
        if (!dye) {
          var initial = sizes();
          dye = createDouble(initial.ink.width, initial.ink.height, rgba, gl.LINEAR);
          velocity = createDouble(initial.sim.width, initial.sim.height, rg, gl.LINEAR);
          pressure = createDouble(initial.sim.width, initial.sim.height, r, gl.NEAREST);
          divergence = createTarget(initial.sim.width, initial.sim.height, r, gl.NEAREST);
          curl = createTarget(initial.sim.width, initial.sim.height, r, gl.NEAREST);
          updateChip();
          return true;
        }
        if (!changed) return false;
        var next = sizes();
        if (dye.width !== next.ink.width || dye.height !== next.ink.height) {
          resizeDouble(dye, next.ink.width, next.ink.height, rgba, gl.LINEAR, true);
        }
        if (velocity.width !== next.sim.width || velocity.height !== next.sim.height) {
          resizeDouble(velocity, next.sim.width, next.sim.height, rg, gl.LINEAR, true);
          resizeDouble(pressure, next.sim.width, next.sim.height, r, gl.NEAREST, false);
          reshape(divergence, next.sim.width, next.sim.height, r);
          reshape(curl, next.sim.width, next.sim.height, r);
        }
        var glowSize = resolution(BLOOM_RESOLUTION);
        if (bloom && (bloom.width !== glowSize.width || bloom.height !== glowSize.height)) dropBloom();
        updateChip();
        if (allowSeed) render();
        return true;
      }

      function radiusFor(scale) {
        var aspect = canvas.width / canvas.height;
        return ((0.2 * settings.size * scale) / 100) * (aspect > 1 ? aspect : 1);
      }

      function splat(ax, ay, bx, by, vx, vy, color, radius) {
        var u = use('splat');
        gl.uniform1i(u.uTarget, velocity.read.attach(0));
        gl.uniform1f(u.aspectRatio, canvas.width / canvas.height);
        gl.uniform2f(u.pointA, ax, ay);
        gl.uniform2f(u.pointB, bx, by);
        gl.uniform3f(u.color, vx, vy, 0);
        gl.uniform1f(u.radius, radius);
        blit(velocity.write);
        velocity.swap();
        gl.uniform1i(u.uTarget, dye.read.attach(0));
        gl.uniform3f(u.color, color[0], color[1], color[2]);
        blit(dye.write);
        dye.swap();
      }

      function hsv(h, s, v) {
        var i = Math.floor(h * 6);
        var f = h * 6 - i;
        var p = v * (1 - s);
        var q = v * (1 - f * s);
        var t = v * (1 - (1 - f) * s);
        var sector = ((i % 6) + 6) % 6;
        if (sector === 0) return [v, t, p];
        if (sector === 1) return [q, v, p];
        if (sector === 2) return [p, v, t];
        if (sector === 3) return [p, q, v];
        if (sector === 4) return [t, p, v];
        return [v, p, q];
      }
      function colorAt(offset, now, rng) {
        if (rng) offset += rng() * 0.28;
        var phase = (((offset + ((now - timeBase) / 1000) * settings.colorSpeed * 0.6) % 1) + 1) % 1;
        if (settings.rainbow) return hsv(phase, 1, 1);
        var palette = settings.palette;
        if (palette.length === 1) return palette[0];
        var position = phase * palette.length;
        var from = palette[Math.floor(position) % palette.length];
        var to = palette[(Math.floor(position) + 1) % palette.length];
        var t = position - Math.floor(position);
        var blend = t * t * (3 - 2 * t);
        return [
          from[0] + (to[0] - from[0]) * blend,
          from[1] + (to[1] - from[1]) * blend,
          from[2] + (to[2] - from[2]) * blend
        ];
      }
      function inkFor(color, amount) {
        return [
          (settings.light ? 1 - color[0] : color[0]) * amount,
          (settings.light ? 1 - color[1] : color[1]) * amount,
          (settings.light ? 1 - color[2] : color[2]) * amount
        ];
      }

      function flush(pointer, dt, now) {
        var aspect = canvas.width / canvas.height;
        var length = Math.hypot((pointer.x - pointer.px) * aspect, pointer.y - pointer.py);
        if (length > 0.35) {
          pointer.px = pointer.x;
          pointer.py = pointer.y;
          return;
        }
        var dx = pointer.x - pointer.px;
        var dy = pointer.y - pointer.py;
        if (aspect < 1) dx *= aspect;
        else dy /= aspect;
        var radius = radiusFor(1);
        var spread = 1 + length / (1.77 * Math.sqrt(radius));
        var push = (6000 * settings.force) / Math.sqrt(spread);
        var amount = (0.15 * settings.intensity * Math.min(dt * 60, 1)) / Math.sqrt(spread);
        var color = inkFor(colorAt(pointer.offset, now), amount);
        splat(pointer.px, pointer.py, pointer.x, pointer.y, dx * push, dy * push, color, radius);
        pointer.px = pointer.x;
        pointer.py = pointer.y;
      }

      function burst(x, y, now, rng) {
        var seed = (burstSeed++ * 2.399963 + 0.7) % (Math.PI * 2);
        if (rng) seed = rng() * Math.PI * 2;
        var aspect = canvas.width / canvas.height;
        var u = use('burst');
        gl.uniform1i(u.uTarget, velocity.read.attach(0));
        gl.uniform1f(u.aspectRatio, aspect);
        gl.uniform2f(u.point, x, y);
        gl.uniform1f(u.radius, radiusFor(3));
        gl.uniform1f(u.strength, 1100 * settings.force);
        gl.uniform1f(u.seed, seed);
        blit(velocity.write);
        velocity.swap();
        var offset = rng ? rng() : (seed / (Math.PI * 2));
        var amount = 1.6 * settings.intensity;
        var first = inkFor(colorAt(offset, now), amount);
        var second = inkFor(colorAt(offset + 0.3, now), amount);
        u = use('crown');
        gl.uniform1i(u.uTarget, dye.read.attach(0));
        gl.uniform1f(u.aspectRatio, aspect);
        gl.uniform2f(u.point, x, y);
        gl.uniform1f(u.radius, radiusFor(1.6));
        gl.uniform3f(u.colorA, first[0], first[1], first[2]);
        gl.uniform3f(u.colorB, second[0], second[1], second[2]);
        gl.uniform1f(u.seed, seed);
        blit(dye.write);
        dye.swap();
      }

      function step(dt) {
        var iterations = QUALITY[settings.quality].iterations;
        gl.disable(gl.BLEND);

        var u = use('curl');
        gl.uniform2f(u.texelSize, velocity.texelX, velocity.texelY);
        gl.uniform1i(u.uVelocity, velocity.read.attach(0));
        blit(curl);

        u = use('vorticity');
        gl.uniform2f(u.texelSize, velocity.texelX, velocity.texelY);
        gl.uniform1i(u.uVelocity, velocity.read.attach(0));
        gl.uniform1i(u.uCurl, curl.attach(1));
        gl.uniform1f(u.curl, settings.swirl);
        gl.uniform1f(u.dt, dt);
        blit(velocity.write);
        velocity.swap();

        u = use('divergence');
        gl.uniform2f(u.texelSize, velocity.texelX, velocity.texelY);
        gl.uniform1i(u.uVelocity, velocity.read.attach(0));
        blit(divergence);

        u = use('clear');
        gl.uniform1i(u.uTexture, pressure.read.attach(0));
        gl.uniform1f(u.value, 0.1);
        blit(pressure.write);
        pressure.swap();

        u = use('pressure');
        gl.uniform2f(u.texelSize, velocity.texelX, velocity.texelY);
        gl.uniform1i(u.uDivergence, divergence.attach(0));
        for (var i = 0; i < iterations; i++) {
          gl.uniform1i(u.uPressure, pressure.read.attach(1));
          blit(pressure.write);
          pressure.swap();
        }

        u = use('gradient');
        gl.uniform2f(u.texelSize, velocity.texelX, velocity.texelY);
        gl.uniform1i(u.uPressure, pressure.read.attach(0));
        gl.uniform1i(u.uVelocity, velocity.read.attach(1));
        blit(velocity.write);
        velocity.swap();

        u = use('advection');
        gl.uniform2f(u.texelSize, velocity.texelX, velocity.texelY);
        gl.uniform1i(u.uVelocity, velocity.read.attach(0));
        gl.uniform1i(u.uSource, velocity.read.attach(0));
        gl.uniform1f(u.dt, dt);
        gl.uniform1f(u.dissipation, 2 / settings.momentum);
        blit(velocity.write);
        velocity.swap();

        gl.uniform1i(u.uVelocity, velocity.read.attach(0));
        gl.uniform1i(u.uSource, dye.read.attach(1));
        gl.uniform1f(u.dissipation, 3.5 / settings.trail);
        blit(dye.write);
        dye.swap();
      }

      function applyBloom(amount) {
        var base = ensureBloom();
        if (!bloomChain.length) return;
        gl.disable(gl.BLEND);
        var u = use('prefilter');
        var knee = BLOOM_THRESHOLD * BLOOM_KNEE + 0.0001;
        gl.uniform3f(u.curve, BLOOM_THRESHOLD - knee, knee * 2, 0.25 / knee);
        gl.uniform1f(u.threshold, BLOOM_THRESHOLD);
        gl.uniform1i(u.uTexture, dye.read.attach(0));
        blit(base);
        u = use('blur');
        gl.uniform1f(u.intensity, 1);
        var lastTarget = base;
        bloomChain.forEach(function (target) {
          gl.uniform2f(u.texelSize, lastTarget.texelX, lastTarget.texelY);
          gl.uniform1i(u.uTexture, lastTarget.attach(0));
          blit(target);
          lastTarget = target;
        });
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.enable(gl.BLEND);
        for (var i = bloomChain.length - 2; i >= 0; i--) {
          var target = bloomChain[i];
          gl.uniform2f(u.texelSize, lastTarget.texelX, lastTarget.texelY);
          gl.uniform1i(u.uTexture, lastTarget.attach(0));
          blit(target);
          lastTarget = target;
        }
        gl.disable(gl.BLEND);
        gl.uniform1f(u.intensity, amount);
        gl.uniform2f(u.texelSize, lastTarget.texelX, lastTarget.texelY);
        gl.uniform1i(u.uTexture, lastTarget.attach(0));
        blit(base);
      }

      function render() {
        if (!dye || disposed || lost) return;
        if (settings.glow > 0) applyBloom(2 * settings.glow);
        gl.disable(gl.BLEND);
        var u = use('display');
        gl.uniform2f(u.texelSize, 1 / Math.max(1, gl.drawingBufferWidth), 1 / Math.max(1, gl.drawingBufferHeight));
        gl.uniform1i(u.uTexture, dye.read.attach(0));
        gl.uniform1i(u.uBloom, (bloom || dye.read).attach(1));
        gl.uniform1f(u.shading, settings.shading);
        gl.uniform1f(u.bloom, settings.glow > 0 ? 1 : 0);
        gl.uniform1f(u.light, settings.light ? 1 : 0);
        blit(null);
      }

      function seedInk() {
        // Clear every simulation target and drop in deterministic, settled splats.
        [dye.read, dye.write, velocity.read, velocity.write, pressure.read, pressure.write, divergence, curl].forEach(clearTarget);
        dropBloom();
        seedRng = mulberry32(0x50A5A08);
        var now = timeBase;
        for (var i = 0; i < SEED_SPLATS; i++) {
          var cx = 0.14 + seedRng() * 0.72;
          var cy = 0.18 + seedRng() * 0.64;
          var angle = seedRng() * Math.PI * 2;
          var half = 0.05 + seedRng() * 0.08;
          var ax = clamp(cx - Math.cos(angle) * half * 0.62, 0.03, 0.97);
          var ay = clamp(cy - Math.sin(angle) * half, 0.03, 0.97);
          var bx = clamp(cx + Math.cos(angle) * half, 0.03, 0.97);
          var by = clamp(cy + Math.sin(angle) * half, 0.03, 0.97);
          var speed = 8500 + seedRng() * 7500;
          var tint = 0.85 + seedRng() * 0.45;
          var hue = colorAt((i * 0.37 + 0.08) % 1, now, seedRng);
          var ink = inkFor(hue, 1.05 * tint);
          splat(ax, ay, bx, by, (bx - ax) * speed, (by - ay) * speed, ink, radiusFor(1.25 + seedRng() * 0.5));
        }
        for (var b = 0; b < SEED_BURSTS; b++) {
          burst(0.2 + seedRng() * 0.6, 0.24 + seedRng() * 0.52, now + b * 40, seedRng);
        }
        for (var s = 0; s < SETTLE_STEPS; s++) step(1 / 60);
        render();
        seedRng = null;
      }

      // Gentle ambient emitters keep the ink alive after the initial seed has settled.
      function ambientSplat(now) {
        var n = ambientCount++;
        var t = n * 2.399963228;
        var cx = 0.5 + 0.34 * Math.cos(t) * (0.55 + 0.45 * Math.sin(t * 1.618 + 0.6));
        var cy = 0.5 + 0.3 * Math.sin(t * 1.31 + 0.4);
        var angle = t * 1.7 + 0.5;
        var half = 0.055 + liveRng() * 0.065;
        var ax = clamp(cx - Math.cos(angle) * half, 0.04, 0.96);
        var ay = clamp(cy - Math.sin(angle) * half, 0.05, 0.95);
        var bx = clamp(cx + Math.cos(angle) * half, 0.04, 0.96);
        var by = clamp(cy + Math.sin(angle) * half, 0.05, 0.95);
        var speed = 4200 + liveRng() * 5200;
        var hue = colorAt((n * 0.29 + 0.12) % 1, now, liveRng);
        var amount = (0.62 + liveRng() * 0.4) * settings.intensity;
        splat(ax, ay, bx, by, (bx - ax) * speed, (by - ay) * speed, inkFor(hue, amount), radiusFor(0.9 + liveRng() * 0.35));
      }

      function updateChip() {
        if (!dye) { if (chipState) chipState.textContent = 'high · 20 Jacobi steps'; return; }
        var q = QUALITY[settings.quality];
        if (chipState) chipState.textContent = settings.quality + ' · ' + q.iterations + ' Jacobi · ' + velocity.width + '×' + velocity.height;
        if (pauseBtn) {
          pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', state.paused);
        }
      }

      function holdPointers() {
        pointers.forEach(function (pointer) {
          pointer.px = pointer.x;
          pointer.py = pointer.y;
          pointer.moved = false;
        });
      }

      function stopLoop() {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      }

      function frame(now) {
        raf = 0;
        if (disposed || lost || state.paused || !state.visible || document.hidden) return;
        if (!dye) return;
        var dt = clamp((now - last) / 1000, 0, 1 / 60);
        last = now;
        resize(false);
        if (reduce) {
          // Reduced motion: no continuous advection; only react to explicit clicks.
          var pending = bursts.splice(0);
          if (!pending.length) return;
          pending.forEach(function (point) { burst(point.x, point.y, now, liveRng); });
          for (var r = 0; r < 8; r++) step(1 / 60);
          render();
          lastActivity = now;
          return;
        }
        pointers.forEach(function (pointer) {
          if (!pointer.moved) return;
          pointer.moved = false;
          flush(pointer, dt, now);
        });
        bursts.splice(0).forEach(function (point) { burst(point.x, point.y, now, liveRng); });
        ambientClock += dt;
        if (ambientClock >= AMBIENT_PERIOD) {
          ambientClock -= AMBIENT_PERIOD;
          ambientSplat(now);
        }
        step(dt);
        render();
        var quiet = (2.2 * settings.trail + 0.4) * 1000;
        if (now - lastActivity < quiet) raf = requestAnimationFrame(frame);
        else holdPointers();
      }

      function wake() {
        if (disposed || lost || state.paused || !state.visible || document.hidden || !dye) return;
        lastActivity = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        if (!reduce) last = lastActivity;
        if (raf) return;
        raf = requestAnimationFrame(frame);
      }

      function locate(clientX, clientY) {
        var rect = box.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;
        var x = (clientX - rect.left) / rect.width;
        var y = 1 - (clientY - rect.top) / rect.height;
        if (x < 0 || x > 1 || y < 0 || y > 1) return null;
        return { x: x, y: y };
      }
      function track(id, clientX, clientY) {
        var point = locate(clientX, clientY);
        var pointer = pointers.get(id);
        if (!point) {
          if (pointer) pointer.ready = false;
          return;
        }
        if (!pointer) {
          pointer = { x: 0, y: 0, px: 0, py: 0, ready: false, moved: false, offset: (id * 0.381966 + 0.11) % 1 };
          pointers.set(id, pointer);
        }
        if (!pointer.ready) {
          pointer.x = pointer.px = point.x;
          pointer.y = pointer.py = point.y;
          pointer.ready = true;
          return;
        }
        pointer.x = point.x;
        pointer.y = point.y;
        pointer.moved = true;
        if (!state.paused) wake();
      }
      function press(clientX, clientY) {
        if (!settings.clickSplash || !dye || state.paused) return;
        var point = locate(clientX, clientY);
        if (!point) return;
        bursts.push(point);
        wake();
        emit('splash_cursor · splash at ' + Math.round(point.x * 100) + '%, ' + Math.round(point.y * 100) + '%');
      }

      function onPointerMove(e) {
        if (e.pointerType === 'touch') return;
        track(e.pointerId || 1, e.clientX, e.clientY);
      }
      function onPointerDown(e) {
        if (e.pointerType === 'touch') return;
        if (e.button !== undefined && e.button !== 0) return;
        track(e.pointerId || 1, e.clientX, e.clientY);
        press(e.clientX, e.clientY);
      }
      function onTouchStart(e) {
        Array.prototype.forEach.call(e.changedTouches || [], function (touch) {
          pointers.delete('t' + touch.identifier);
          track('t' + touch.identifier, touch.clientX, touch.clientY);
          press(touch.clientX, touch.clientY);
        });
      }
      function onTouchMove(e) {
        Array.prototype.forEach.call(e.changedTouches || [], function (touch) {
          track('t' + touch.identifier, touch.clientX, touch.clientY);
        });
      }
      function onTouchEnd(e) {
        Array.prototype.forEach.call(e.changedTouches || [], function (touch) {
          pointers.delete('t' + touch.identifier);
        });
      }
      function onLeave() {
        pointers.forEach(function (pointer) { pointer.ready = false; });
        holdPointers();
      }
      function onVisibility() {
        last = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (!document.hidden) wake();
      }
      function onLost(e) {
        e.preventDefault();
        lost = true;
        stopLoop();
        emit('splash_cursor · WebGL context lost');
      }

      function onBurst() {
        if (state.paused || !dye) return;
        bursts.push({ x: 0.5, y: 0.5 });
        wake();
        emit('splash_cursor · centre burst');
      }
      function onPause() {
        state.paused = !state.paused;
        if (state.paused) {
          stopLoop();
        } else {
          last = typeof performance !== 'undefined' ? performance.now() : Date.now();
          lastActivity = last;
          wake();
        }
        updateChip();
        emit('splash_cursor · ' + (state.paused ? 'paused' : 'running'));
      }
      function onReset() {
        state.paused = false;
        seedRng = null;
        liveRng = mulberry32(0xA11CE5);
        ambientClock = 0;
        ambientCount = 0;
        pointers.forEach(function (pointer) { pointer.ready = false; pointer.moved = false; });
        bursts.length = 0;
        holdPointers();
        fit();
        resize(false);
        seedInk();
        updateChip();
        last = typeof performance !== 'undefined' ? performance.now() : Date.now();
        lastActivity = last;
        raf = requestAnimationFrame(frame);
        emit('splash_cursor · reset');
      }

      // First settled frame: size the canvas, allocate targets, seed + settle, render.
      fit();
      resize(false);
      seedInk();
      updateChip();

      // Theme changes repaint the current frame even while paused / quiet.
      function onThemeChange() {
        if (readTheme() && dye) {
          render();
          if (!state.paused && !reduce && !raf) wake();
        }
      }

      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function () {
        if (disposed || lost) return;
        if (resize(true) && !state.paused && !reduce) wake();
      }) : null;
      if (ro) ro.observe(box);
      else window.addEventListener('resize', onWindowResize);
      function onWindowResize() {
        if (disposed || lost) return;
        if (resize(true) && !state.paused && !reduce) wake();
      }

      var io = typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(function (entries) {
            state.visible = entries.some(function (en) { return en.isIntersecting; });
            if (state.visible) {
              last = typeof performance !== 'undefined' ? performance.now() : Date.now();
              wake();
            }
          })
        : null;
      if (io) io.observe(box);

      var mo = typeof MutationObserver === 'function'
        ? new MutationObserver(onThemeChange)
        : null;
      if (mo) {
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'class', 'style'] });
        if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'class', 'style'] });
      }
      var themeTimer = setInterval(onThemeChange, 600);

      box.addEventListener('pointermove', onPointerMove, { passive: true });
      box.addEventListener('pointerdown', onPointerDown, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      box.addEventListener('pointercancel', onLeave, { passive: true });
      box.addEventListener('touchstart', onTouchStart, { passive: true });
      box.addEventListener('touchmove', onTouchMove, { passive: true });
      box.addEventListener('touchend', onTouchEnd, { passive: true });
      box.addEventListener('touchcancel', onTouchEnd, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);
      document.addEventListener('visibilitychange', onVisibility);
      if (burstBtn) burstBtn.addEventListener('click', onBurst);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      emit('splash_cursor · ready · drag to paint ink, click to splash');

      return function cleanup() {
        if (disposed) return;
        disposed = true;
        stopLoop();
        clearInterval(themeTimer);
        if (ro) ro.disconnect(); else window.removeEventListener('resize', onWindowResize);
        if (io) io.disconnect();
        if (mo) mo.disconnect();
        box.removeEventListener('pointermove', onPointerMove);
        box.removeEventListener('pointerdown', onPointerDown);
        box.removeEventListener('pointerleave', onLeave);
        box.removeEventListener('pointercancel', onLeave);
        box.removeEventListener('touchstart', onTouchStart);
        box.removeEventListener('touchmove', onTouchMove);
        box.removeEventListener('touchend', onTouchEnd);
        box.removeEventListener('touchcancel', onTouchEnd);
        canvas.removeEventListener('webglcontextlost', onLost);
        document.removeEventListener('visibilitychange', onVisibility);
        if (burstBtn) burstBtn.removeEventListener('click', onBurst);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (!gl.isContextLost()) {
          targets.slice().forEach(destroyTarget);
          Object.keys(programs).forEach(function (key) {
            if (programs[key] && programs[key].program) gl.deleteProgram(programs[key].program);
          });
          gl.deleteBuffer(buffer);
          gl.deleteVertexArray(vao);
        }
      };
    }
  };
})();

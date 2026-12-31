/* SerumUI — Round 08 WebGL2 demo: Liquid Ether
 * Adapted from React Bits (LiquidEther) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var PIXEL_BUDGET = 2.4e6;
  var MAX_CELLS = 140000;
  var PRESSURE_STEPS = 32;
  var PALETTE_SIZE = 256;

  // Reference defaults (LiquidEther.jsx): intensity 1, mouseForce 20,
  // cursorSize 100, persistence 0.75, viscosity 0, resolution 0.5,
  // bounceEdges false, clickBurst true, autoDemo true, autoSpeed 0.5,
  // autoIntensity 2.2, autoResumeDelay 1000, maxDevicePixelRatio 2.
  var DEFAULTS = {
    intensity: 1.0,
    force: 20.0,
    radius: 100.0,
    persistence: 0.75,
    viscosity: 0.0,
    resolution: 0.5,
    autoSpeed: 0.5,
    autoIntensity: 2.2,
    autoResumeDelay: 1000.0
  };
  var VISCOSITY_STEPS = [0.0, 0.4, 0.8];

  var VERTEX = `#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  vUv = corners[gl_VertexID] * 0.5 + 0.5;
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`;

  var HEADER = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
out vec4 fragColor;
uniform vec2 uTexel;
`;

  var SPLAT = `${HEADER}
uniform sampler2D uVelocity;
uniform vec2 uSize;
uniform vec4 uSegment;
uniform vec2 uForce;
uniform float uRadius;

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
  return length(p - a - ab * t);
}

void main() {
  float d = segment(vUv * uSize, uSegment.xy, uSegment.zw) / uRadius;
  vec2 velocity = texture(uVelocity, vUv).xy + uForce * exp(-d * d * 6.0);
  fragColor = vec4(velocity, 0.0, 1.0);
}`;

  var SMOOTH = `${HEADER}
uniform sampler2D uVelocity;
uniform float uAmount;

void main() {
  vec2 center = texture(uVelocity, vUv).xy;
  vec2 around =
    texture(uVelocity, vUv - vec2(uTexel.x, 0.0)).xy +
    texture(uVelocity, vUv + vec2(uTexel.x, 0.0)).xy +
    texture(uVelocity, vUv - vec2(0.0, uTexel.y)).xy +
    texture(uVelocity, vUv + vec2(0.0, uTexel.y)).xy;
  fragColor = vec4(mix(center, around * 0.25, uAmount), 0.0, 1.0);
}`;

  var DIVERGENCE = `${HEADER}
uniform sampler2D uVelocity;
uniform float uWalls;

void main() {
  vec2 center = texture(uVelocity, vUv).xy;
  float left = texture(uVelocity, vUv - vec2(uTexel.x, 0.0)).x;
  float right = texture(uVelocity, vUv + vec2(uTexel.x, 0.0)).x;
  float down = texture(uVelocity, vUv - vec2(0.0, uTexel.y)).y;
  float up = texture(uVelocity, vUv + vec2(0.0, uTexel.y)).y;
  float edge = uWalls > 0.5 ? -1.0 : 0.0;
  if (vUv.x - uTexel.x < 0.0) left = edge * center.x;
  if (vUv.x + uTexel.x > 1.0) right = edge * center.x;
  if (vUv.y - uTexel.y < 0.0) down = edge * center.y;
  if (vUv.y + uTexel.y > 1.0) up = edge * center.y;
  fragColor = vec4(0.5 * (right - left + up - down), 0.0, 0.0, 1.0);
}`;

  var EDGE = `
uniform float uWalls;

float pressureAt(sampler2D field, vec2 uv) {
  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return texture(field, uv).x * mix(inside.x * inside.y, 1.0, uWalls);
}
`;

  var PRESSURE = `${HEADER}
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
${EDGE}
void main() {
  vec2 reach = uTexel * 2.0;
  float sum =
    pressureAt(uPressure, vUv - vec2(reach.x, 0.0)) +
    pressureAt(uPressure, vUv + vec2(reach.x, 0.0)) +
    pressureAt(uPressure, vUv - vec2(0.0, reach.y)) +
    pressureAt(uPressure, vUv + vec2(0.0, reach.y));
  fragColor = vec4(sum * 0.25 - texture(uDivergence, vUv).x, 0.0, 0.0, 1.0);
}`;

  var PROJECT = `${HEADER}
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
${EDGE}
void main() {
  float left = pressureAt(uPressure, vUv - vec2(uTexel.x, 0.0));
  float right = pressureAt(uPressure, vUv + vec2(uTexel.x, 0.0));
  float down = pressureAt(uPressure, vUv - vec2(0.0, uTexel.y));
  float up = pressureAt(uPressure, vUv + vec2(0.0, uTexel.y));
  vec2 velocity = texture(uVelocity, vUv).xy - 0.5 * vec2(right - left, up - down);
  fragColor = vec4(velocity, 0.0, 1.0);
}`;

  var ADVECT = `${HEADER}
uniform sampler2D uVelocity;
uniform vec2 uStep;
uniform float uKeep;
uniform float uWalls;

vec2 at(vec2 uv) {
  vec2 outside = max(-uv, uv - 1.0) / uTexel;
  float open = clamp(1.0 - max(outside.x, outside.y) / 1.5, 0.0, 1.0);
  return texture(uVelocity, uv).xy * mix(open, 1.0, uWalls);
}

void main() {
  vec2 start = vUv - at(vUv) * uStep;
  vec2 back = start + at(start) * uStep;
  vec2 corrected = vUv - (back - vUv) * 0.5;
  vec2 origin = corrected - at(corrected) * uStep;
  vec2 a = at(origin + vec2(-0.5, -0.5) * uTexel);
  vec2 b = at(origin + vec2(0.5, -0.5) * uTexel);
  vec2 c = at(origin + vec2(-0.5, 0.5) * uTexel);
  vec2 d = at(origin + vec2(0.5, 0.5) * uTexel);
  vec2 velocity = clamp(at(origin), min(min(a, b), min(c, d)), max(max(a, b), max(c, d)));
  fragColor = vec4(velocity * uKeep, 0.0, 1.0);
}`;

  var DISPLAY = `${HEADER}
uniform sampler2D uVelocity;
uniform sampler2D uPalette;
uniform vec2 uSimSize;
uniform float uSpeedScale;
uniform float uLight;
uniform vec4 uBackground;

vec2 velocityAt(vec2 uv) {
  vec2 st = uv * uSimSize - 0.5;
  vec2 i = floor(st);
  vec2 f = st - i;
  vec2 f2 = f * f;
  vec2 f3 = f2 * f;
  vec2 w0 = (-f3 + 3.0 * f2 - 3.0 * f + 1.0) / 6.0;
  vec2 w1 = (3.0 * f3 - 6.0 * f2 + 4.0) / 6.0;
  vec2 w2 = (-3.0 * f3 + 3.0 * f2 + 3.0 * f + 1.0) / 6.0;
  vec2 w3 = f3 / 6.0;
  vec2 g0 = w0 + w1;
  vec2 g1 = w2 + w3;
  vec2 h0 = (i - 0.5 + w1 / g0) / uSimSize;
  vec2 h1 = (i + 1.5 + w3 / g1) / uSimSize;
  vec2 a = texture(uVelocity, vec2(h0.x, h0.y)).xy;
  vec2 b = texture(uVelocity, vec2(h1.x, h0.y)).xy;
  vec2 c = texture(uVelocity, vec2(h0.x, h1.y)).xy;
  vec2 d = texture(uVelocity, vec2(h1.x, h1.y)).xy;
  return g0.y * (g0.x * a + g1.x * b) + g1.y * (g0.x * c + g1.x * d);
}

void main() {
  float speed = length(velocityAt(vUv)) * uSpeedScale;
  float level = speed < 0.75 ? speed : 0.75 + 0.25 * tanh((speed - 0.75) * 4.0);
  vec3 ink = texture(uPalette, vec2(level, 0.5)).rgb;
  float alpha = level;
  if (uLight > 0.5) {
    float hollow = smoothstep(0.7, 1.6, speed);
    alpha = smoothstep(0.08, 0.5, level) * mix(0.85, 0.1, hollow);
  } else {
    float hot = 1.0 - exp(-max(speed - 0.75, 0.0) * 1.2);
    ink = mix(ink, min(ink * 1.8 + 0.06, vec3(1.0)), hot);
  }
  vec3 color = ink * alpha + uBackground.rgb * uBackground.a * (1.0 - alpha);
  float coverage = alpha + uBackground.a * (1.0 - alpha);
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  color += (grain - 0.5) / 255.0 * step(0.002, coverage);
  fragColor = vec4(clamp(color, vec3(0.0), vec3(coverage)), coverage);
}`;

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function keepFor(persistence, dt) {
    return Math.pow(0.5, dt / (0.35 + persistence * persistence * 12));
  }

  function toLinear(c) {
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function makeProbe() {
    var c = document.createElement('canvas');
    c.width = 1; c.height = 1;
    var ctx = c.getContext('2d', { willReadFrequently: true });
    var cache = {};
    return function parse01(val, fallback) {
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

  function mixRgb(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function rgbCss(c) {
    return 'rgb(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ')';
  }

  function buildPalette(stopsRgb) {
    var stops = stopsRgb.length ? stopsRgb : [[1, 1, 1]];
    var values = stops.map(function (color) { return color.map(toLinear); });
    var data = new Uint8Array(PALETTE_SIZE * 4);
    for (var index = 0; index < PALETTE_SIZE; index++) {
      var t = clamp((index / (PALETTE_SIZE - 1)) * values.length - 0.5, 0, values.length - 1);
      var from = Math.min(Math.floor(t), Math.max(values.length - 2, 0));
      var to = Math.min(from + 1, values.length - 1);
      var k = t - from;
      var eased = k * k * (3 - 2 * k);
      for (var channel = 0; channel < 3; channel++) {
        var value = values[from][channel] + (values[to][channel] - values[from][channel]) * eased;
        data[index * 4 + channel] = Math.round(clamp(value, 0, 1) * 255);
      }
      data[index * 4 + 3] = 255;
    }
    return data;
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
    var program = vertex && fragment ? gl.createProgram() : null;
    if (!vertex || !fragment || !program) {
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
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
    for (var index = 0; index < count; index++) {
      var info = gl.getActiveUniform(program, index);
      if (info) uniforms[info.name] = gl.getUniformLocation(program, info.name);
    }
    return { program: program, uniforms: uniforms };
  }

  window.V04_DEMOS.liquid_ether = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Liquid Ether WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Liquid Ether · Stable Fluid</span>' +
              '<span class="v7-chip" data-chip-state>Auto stir</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">LIQUID ETHER SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-visc>Viscosity: 0.00</button>' +
          '<button type="button" class="v7-btn" data-walls>Walls: Open</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>move through the ether to stir the fluid · click for a velocity burst · adapts to active Serum pack</div>' +
      '</div>';
    },

    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var viscBtn = root.querySelector('[data-visc]');
      var wallsBtn = root.querySelector('[data-walls]');
      var pauseBtn = root.querySelector('[data-pause]');
      var resetBtn = root.querySelector('[data-reset]');
      var chipState = root.querySelector('[data-chip-state]');
      var emit = typeof out === 'function' ? out : function () {};

      if (!box || !canvas) return function () {};

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
      } catch (e) { gl = null; }

      var programs = null;
      var floatOk = false;
      if (gl) {
        programs = {
          splat: link(gl, SPLAT),
          smooth: link(gl, SMOOTH),
          divergence: link(gl, DIVERGENCE),
          pressure: link(gl, PRESSURE),
          project: link(gl, PROJECT),
          advect: link(gl, ADVECT),
          display: link(gl, DISPLAY)
        };
        var allLinked = true;
        for (var key in programs) {
          if (!programs[key] || !programs[key].program) allLinked = false;
        }
        if (allLinked) {
          floatOk = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
        }
        if (!allLinked) {
          for (var pk in programs) {
            if (programs[pk] && programs[pk].program) gl.deleteProgram(programs[pk].program);
          }
          programs = null;
        }
      }
      if (!gl || !programs) {
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Liquid Ether native Blood component remains available via <code>serumui.components.liquid_ether</code>.</div>';
        emit('liquid_ether — WebGL2 fallback active');
        return function () {};
      }

      var vao = gl.createVertexArray();
      var size = { width: 1, height: 1 };
      var grid = { width: 0, height: 0 };
      var targets = {};

      var paletteTexture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, paletteTexture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      var parse01 = makeProbe();
      var theme = { sig: '', stops: [], light: 0, loadedSig: '' };
      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var accentCss = cs.getPropertyValue('--accent').trim() || '#e02424';
        var linkCss = cs.getPropertyValue('--link').trim() || '#93baed';
        var warnCss = cs.getPropertyValue('--warn').trim() || '#e0ae57';
        var bgCss = cs.getPropertyValue('--bg').trim() || '#060607';
        var textCss = cs.getPropertyValue('--text').trim() || '#f3f1ed';
        var sig = accentCss + '|' + linkCss + '|' + warnCss + '|' + bgCss + '|' + textCss;
        if (sig === theme.sig) return;
        theme.sig = sig;
        var accent = parse01(accentCss, [0.88, 0.24, 0.22]);
        var link = parse01(linkCss, [0.58, 0.73, 0.93]);
        var warn = parse01(warnCss, [0.88, 0.68, 0.34]);
        var bg = parse01(bgCss, [0.06, 0.06, 0.08]);
        var text = parse01(textCss, [0.95, 0.945, 0.929]);
        var luma = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2];
        theme.light = luma > 0.55 ? 1 : 0;
        // Flow-velocity palette: lifted crimson -> rose -> periwinkle -> warm gold.
        theme.stops = [
          mixRgb(accent, link, 0.22),
          mixRgb(mixRgb(accent, link, 0.55), text, 0.18),
          mixRgb(link, text, 0.3),
          mixRgb(warn, text, 0.2)
        ];
        theme.stopsCss = theme.stops.map(rgbCss);
      }
      function syncPalette() {
        if (theme.sig === theme.loadedSig) return;
        theme.loadedSig = theme.sig;
        gl.bindTexture(gl.TEXTURE_2D, paletteTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, PALETTE_SIZE, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, buildPalette(theme.stops));
      }

      var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var s = {
        viscosity: DEFAULTS.viscosity,
        walls: 0,
        clickBurst: true,
        autoDemo: true,
        paused: false,
        light: 0
      };
      var viscIdx = 0;
      var pointer = { x: 0, y: 0, fromX: 0, fromY: 0, dx: 0, dy: 0, inside: false, ready: false, moved: false, last: 0 };
      var auto = { phase: Math.random() * 100, x: 0, y: 0, ready: false, ramp: 0 };
      var splats = [];
      var puffs = [];
      var energy = 1;
      var lastInput = -Infinity;
      var raf = 0;
      var last = 0;
      var visible = true;
      var pageVisible = document.visibilityState !== 'hidden';
      var lost = false;
      var cleaned = false;
      var themeTimer = 0;

      function makeTarget(width, height, channels) {
        var texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, channels === 2 ? gl.RG16F : gl.R16F, width, height, 0, channels === 2 ? gl.RG : gl.RED, gl.HALF_FLOAT, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        var framebuffer = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return { texture: texture, framebuffer: framebuffer };
      }

      function dropTargets() {
        Object.keys(targets).forEach(function (name) {
          gl.deleteTexture(targets[name].texture);
          gl.deleteFramebuffer(targets[name].framebuffer);
          delete targets[name];
        });
      }

      function swap(a, b) {
        var held = targets[a];
        targets[a] = targets[b];
        targets[b] = held;
      }

      function bindTexture(unit, texture, location) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(location, unit);
      }

      function run(entry, output, bind) {
        gl.useProgram(entry.program);
        gl.uniform2f(entry.uniforms.uTexel, 1 / grid.width, 1 / grid.height);
        bind(entry.uniforms);
        gl.bindFramebuffer(gl.FRAMEBUFFER, output ? output.framebuffer : null);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function simulate(dt, pressureSteps) {
        gl.viewport(0, 0, grid.width, grid.height);
        var walls = s.walls ? 1 : 0;
        splats.forEach(function (splat) {
          run(programs.splat, targets.velocityNext, function (u) {
            bindTexture(0, targets.velocity.texture, u.uVelocity);
            gl.uniform2f(u.uSize, size.width, size.height);
            gl.uniform4f(u.uSegment, splat.ax, splat.ay, splat.bx, splat.by);
            gl.uniform2f(u.uForce, splat.vx, splat.vy);
            gl.uniform1f(u.uRadius, splat.radius);
          });
          swap('velocity', 'velocityNext');
        });
        splats.length = 0;
        var passes = Math.ceil(s.viscosity * 4);
        for (var pass = 0; pass < passes; pass++) {
          (function (p) {
            run(programs.smooth, targets.velocityNext, function (u) {
              bindTexture(0, targets.velocity.texture, u.uVelocity);
              gl.uniform1f(u.uAmount, Math.min(1, s.viscosity * 4 - p) * 0.9);
            });
          })(pass);
          swap('velocity', 'velocityNext');
        }
        run(programs.divergence, targets.divergence, function (u) {
          bindTexture(0, targets.velocity.texture, u.uVelocity);
          gl.uniform1f(u.uWalls, walls);
        });
        for (var iteration = 0; iteration < pressureSteps; iteration++) {
          run(programs.pressure, targets.pressureNext, function (u) {
            bindTexture(0, targets.pressure.texture, u.uPressure);
            bindTexture(1, targets.divergence.texture, u.uDivergence);
            gl.uniform1f(u.uWalls, walls);
          });
          swap('pressure', 'pressureNext');
        }
        run(programs.project, targets.velocityNext, function (u) {
          bindTexture(0, targets.pressure.texture, u.uPressure);
          bindTexture(1, targets.velocity.texture, u.uVelocity);
          gl.uniform1f(u.uWalls, walls);
        });
        swap('velocity', 'velocityNext');
        run(programs.advect, targets.velocityNext, function (u) {
          bindTexture(0, targets.velocity.texture, u.uVelocity);
          gl.uniform2f(u.uStep, dt / size.width, dt / size.height);
          gl.uniform1f(u.uKeep, keepFor(DEFAULTS.persistence, dt));
          gl.uniform1f(u.uWalls, walls);
        });
        swap('velocity', 'velocityNext');
      }

      function render() {
        syncPalette();
        gl.viewport(0, 0, canvas.width, canvas.height);
        run(programs.display, null, function (u) {
          bindTexture(0, targets.velocity.texture, u.uVelocity);
          bindTexture(1, paletteTexture, u.uPalette);
          gl.uniform2f(u.uSimSize, grid.width, grid.height);
          gl.uniform1f(u.uSpeedScale, (1.25 * DEFAULTS.intensity * 1.7) / (0.84 * Math.max(size.width, size.height)));
          gl.uniform1f(u.uLight, theme.light);
          gl.uniform4f(u.uBackground, 0, 0, 0, 0);
        });
      }

      function wander(t) {
        var x = 0.62 * Math.sin(t * 0.83 + 1.3) + 0.38 * Math.sin(t * 1.71 + 0.4);
        var y = 0.6 * Math.sin(t * 1.07 + 2.1) + 0.4 * Math.cos(t * 0.61 + 0.7);
        return [(0.5 + 0.41 * x) * size.width, (0.5 + 0.41 * y) * size.height];
      }

      function addStroke(from, to, dt, scale, radius) {
        splats.push({
          ax: from[0],
          ay: from[1],
          bx: to[0],
          by: to[1],
          vx: clamp(((to[0] - from[0]) / dt) * scale, -6000, 6000),
          vy: clamp(((to[1] - from[1]) / dt) * scale, -6000, 6000),
          radius: radius
        });
      }

      function addBurst(cx, cy, angle, push, radius) {
        var dirX = Math.cos(angle);
        var dirY = Math.sin(angle);
        var reach = radius * 0.5;
        splats.push({
          ax: cx - dirX * reach,
          ay: cy - dirY * reach,
          bx: cx + dirX * reach,
          by: cy + dirY * reach,
          vx: dirX * push,
          vy: dirY * push,
          radius: radius * 0.9
        });
      }

      // Pre-seed the simulation so the very first displayed frame is already a
      // rich, swirling velocity field (replaces the reference intro sweep).
      function warmStart() {
        if (!targets.velocity) return;
        Object.keys(targets).forEach(function (name) {
          var t = targets[name];
          gl.bindFramebuffer(gl.FRAMEBUFFER, t.framebuffer);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
        });
        gl.bindVertexArray(vao);
        gl.disable(gl.BLEND);
        var dt = 1 / 30;
        var steps = 36;
        var phaseA = auto.phase + 1.7;
        var phaseB = auto.phase + 4.6;
        var prevA = wander(phaseA);
        var prevB = wander(phaseB);
        var bursts = [
          [0.16, 0.66, 0.35, 1250],
          [0.34, 0.28, 2.2, 1350],
          [0.50, 0.70, -1.05, 1400],
          [0.66, 0.32, 3.7, 1300],
          [0.84, 0.64, -2.25, 1150],
          [0.78, 0.24, 0.95, 1100],
          [0.24, 0.84, 4.5, 950]
        ];
        for (var i = 0; i < steps; i++) {
          phaseA += dt * DEFAULTS.autoSpeed * 1.6;
          phaseB += dt * DEFAULTS.autoSpeed * 1.6;
          var spotA = wander(phaseA);
          var spotB = wander(phaseB);
          var gustA = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(phaseA * 2.6), 2);
          var gustB = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(phaseB * 2.6 + 1.2), 2);
          addStroke(prevA, spotA, dt, 0.55 * DEFAULTS.autoIntensity * 0.75 * gustA, DEFAULTS.radius);
          addStroke(prevB, spotB, dt, 0.5 * DEFAULTS.autoIntensity * 0.75 * gustB, DEFAULTS.radius * 0.85);
          prevA = spotA;
          prevB = spotB;
          if (i >= 6 && (i - 6) % 4 === 0) {
            var bIdx = (i - 6) / 4;
            if (bIdx < bursts.length) {
              var b = bursts[bIdx];
              addBurst(b[0] * size.width, b[1] * size.height, b[2], b[3], DEFAULTS.radius);
            }
          }
          if (i === 30) {
            addBurst(0.38 * size.width, 0.52 * size.height, -0.4, 1000, DEFAULTS.radius * 0.8);
            addBurst(0.60 * size.width, 0.46 * size.height, 2.6, 1000, DEFAULTS.radius * 0.8);
          }
          var pressureSteps = i >= steps - 5 ? PRESSURE_STEPS : 8;
          simulate(dt, pressureSteps);
        }
        energy = 1;
        auto.x = wander(auto.phase)[0];
        auto.y = wander(auto.phase)[1];
        auto.ready = false;
        auto.ramp = 0;
      }

      function resize() {
        var cssWidth = Math.max(1, box.clientWidth);
        var cssHeight = Math.max(1, box.clientHeight);
        var ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXEL_BUDGET / (cssWidth * cssHeight)));
        var width = Math.max(1, Math.round(cssWidth * ratio));
        var height = Math.max(1, Math.round(cssHeight * ratio));
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        size.width = cssWidth;
        size.height = cssHeight;
        var base = DEFAULTS.resolution * 0.5;
        var scale = base * Math.min(1, Math.sqrt(MAX_CELLS / (cssWidth * cssHeight * base * base)));
        var gridWidth = clamp(Math.round(cssWidth * scale), 16, 1024);
        var gridHeight = clamp(Math.round(cssHeight * scale), 16, 1024);
        if (gridWidth === grid.width && gridHeight === grid.height) return false;
        dropTargets();
        grid.width = gridWidth;
        grid.height = gridHeight;
        targets.velocity = makeTarget(gridWidth, gridHeight, 2);
        targets.velocityNext = makeTarget(gridWidth, gridHeight, 2);
        targets.divergence = makeTarget(gridWidth, gridHeight, 1);
        targets.pressure = makeTarget(gridWidth, gridHeight, 1);
        targets.pressureNext = makeTarget(gridWidth, gridHeight, 1);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        updateChip();
        return true;
      }

      function updateChip() {
        var mode = s.paused ? 'Paused' : (reduced ? 'Static' : (s.autoDemo ? 'Auto stir' : 'Manual'));
        if (chipState) chipState.textContent = mode + ' · ' + grid.width + '×' + grid.height;
        if (viscBtn) viscBtn.textContent = 'Viscosity: ' + s.viscosity.toFixed(2);
        if (wallsBtn) {
          wallsBtn.textContent = 'Walls: ' + (s.walls ? 'Bounce' : 'Open');
          wallsBtn.classList.toggle('on', !!s.walls);
        }
        if (pauseBtn) {
          pauseBtn.textContent = s.paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', s.paused);
        }
      }

      function frame(now) {
        raf = 0;
        if (lost || !visible || !pageVisible) return;

        if (reduced) {
          // Reduced motion: one settled step per interaction, never a loop.
          if (pointer.moved) {
            pointer.moved = false;
            var spanR = Math.max(now - pointer.last, 8) / 1000;
            addStroke([pointer.fromX, pointer.fromY], [pointer.x, pointer.y], spanR, (DEFAULTS.force / 20) * 0.15, DEFAULTS.radius);
            pointer.fromX = pointer.x;
            pointer.fromY = pointer.y;
            pointer.last = now;
          }
          gl.bindVertexArray(vao);
          gl.disable(gl.BLEND);
          if (splats.length) simulate(1 / 60, PRESSURE_STEPS);
          render();
          last = 0;
          return;
        }

        if (s.paused) { render(); return; }

        var dt = clamp((now - last) / 1000 || 0, 0, 1 / 30);
        last = Math.max(last || now, now);
        var pace = Math.min(1, dt * 60);
        var idle = now - lastInput > DEFAULTS.autoResumeDelay && !pointer.inside;

        if (s.autoDemo && idle && dt > 0) {
          auto.ramp = Math.min(1, auto.ramp + dt / 0.8);
          auto.phase += dt * DEFAULTS.autoSpeed * 1.6;
          var spot = wander(auto.phase);
          if (auto.ready) {
            var gust = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(auto.phase * 2.6), 2);
            var scale = (DEFAULTS.force / 20) * 0.45 * DEFAULTS.autoIntensity * auto.ramp * auto.ramp * gust * pace;
            addStroke([auto.x, auto.y], spot, dt, scale, DEFAULTS.radius);
          } else {
            auto.ramp = 0;
          }
          auto.x = spot[0];
          auto.y = spot[1];
          auto.ready = true;
          energy = 1;
        } else {
          auto.ramp = 0;
        }

        if (pointer.moved && dt > 0) {
          pointer.moved = false;
          var span = Math.max(now - pointer.last, 8) / 1000;
          addStroke([pointer.fromX, pointer.fromY], [pointer.x, pointer.y], span, (DEFAULTS.force / 20) * 0.15 * pace, DEFAULTS.radius);
          pointer.fromX = pointer.x;
          pointer.fromY = pointer.y;
          pointer.last = now;
          energy = 1;
        }

        var puff = puffs.shift();
        if (puff) splats.push(puff);

        gl.bindVertexArray(vao);
        gl.disable(gl.BLEND);
        if (dt > 0) simulate(dt, PRESSURE_STEPS);
        render();

        energy *= keepFor(DEFAULTS.persistence, dt);
        var busy = (s.autoDemo && !reduced) || energy > 0.002 || puffs.length > 0 || pointer.moved;
        if (busy && visible && pageVisible) raf = requestAnimationFrame(frame);
      }

      function wake() {
        if (raf || lost || !visible || !pageVisible) return;
        if (s.paused) return;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }

      function locate(e) {
        var rect = box.getBoundingClientRect();
        return {
          x: e.clientX - rect.left,
          y: rect.bottom - e.clientY,
          inside: e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom
        };
      }

      function onPointerMove(e) {
        var spot = locate(e);
        pointer.inside = spot.inside;
        if (!spot.inside) {
          pointer.ready = false;
          return;
        }
        lastInput = performance.now();
        if (!pointer.ready) {
          pointer.fromX = spot.x;
          pointer.fromY = spot.y;
          pointer.x = spot.x;
          pointer.y = spot.y;
          pointer.last = lastInput;
          pointer.ready = true;
        }
        var travelX = spot.x - pointer.x;
        var travelY = spot.y - pointer.y;
        if (Math.hypot(travelX, travelY) > 0.5) {
          pointer.dx = pointer.dx * 0.7 + travelX * 0.3;
          pointer.dy = pointer.dy * 0.7 + travelY * 0.3;
        }
        pointer.x = spot.x;
        pointer.y = spot.y;
        pointer.moved = true;
        if (!s.paused) wake();
      }

      function onPointerDown(e) {
        var spot = locate(e);
        if (!spot.inside) return;
        lastInput = performance.now();
        if (s.paused) {
          emit('liquid_ether · paused — resume to stir');
          return;
        }
        if (!s.clickBurst || reduced) {
          emit('liquid_ether · burst suppressed (reduced motion)');
          return;
        }
        var angle = Math.hypot(pointer.dx, pointer.dy) > 1 ? Math.atan2(pointer.dy, pointer.dx) : Math.random() * Math.PI * 2;
        puffs.push({
          ax: spot.x - Math.cos(angle) * DEFAULTS.radius * 0.5,
          ay: spot.y - Math.sin(angle) * DEFAULTS.radius * 0.5,
          bx: spot.x + Math.cos(angle) * DEFAULTS.radius * 0.5,
          by: spot.y + Math.sin(angle) * DEFAULTS.radius * 0.5,
          vx: Math.cos(angle) * 1400 * (DEFAULTS.force / 20),
          vy: Math.sin(angle) * 1400 * (DEFAULTS.force / 20),
          radius: DEFAULTS.radius * 0.9
        });
        if (puffs.length > 4) puffs.shift();
        energy = 1;
        emit('liquid_ether · velocity burst at ' + spot.x.toFixed(0) + ', ' + spot.y.toFixed(0));
        wake();
      }

      function onLeave() {
        pointer.inside = false;
        pointer.ready = false;
      }

      function onVisc() {
        viscIdx = (viscIdx + 1) % VISCOSITY_STEPS.length;
        s.viscosity = VISCOSITY_STEPS[viscIdx];
        updateChip();
        emit('liquid_ether · viscosity ' + s.viscosity.toFixed(2));
      }
      function onWalls() {
        s.walls = s.walls ? 0 : 1;
        updateChip();
        emit('liquid_ether · edges ' + (s.walls ? 'bounce' : 'open'));
      }
      function onPause() {
        s.paused = !s.paused;
        if (s.paused) {
          cancelAnimationFrame(raf);
          raf = 0;
          render();
        } else {
          last = performance.now();
        }
        updateChip();
        emit('liquid_ether · ' + (s.paused ? 'paused' : 'running'));
        if (!s.paused) wake();
      }
      function onReset() {
        s.viscosity = DEFAULTS.viscosity;
        viscIdx = 0;
        s.walls = 0;
        s.paused = false;
        splats.length = 0;
        puffs.length = 0;
        energy = 1;
        lastInput = -Infinity;
        pointer.x = 0; pointer.y = 0; pointer.fromX = 0; pointer.fromY = 0;
        pointer.dx = 0; pointer.dy = 0; pointer.inside = false; pointer.ready = false; pointer.moved = false;
        auto.phase = Math.random() * 100;
        auto.ready = false;
        auto.ramp = 0;
        last = 0;
        cancelAnimationFrame(raf);
        raf = 0;
        gl.bindVertexArray(vao);
        gl.disable(gl.BLEND);
        warmStart();
        render();
        updateChip();
        emit('liquid_ether · reset to defaults');
        wake();
      }

      function onLost(e) {
        e.preventDefault();
        lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
        emit('liquid_ether · WebGL context lost');
      }
      function onVisibility() {
        pageVisible = document.visibilityState !== 'hidden';
        last = 0;
        if (pageVisible) wake();
      }

      var ro = typeof ResizeObserver === 'function'
        ? new ResizeObserver(function () {
            if (resize()) {
              gl.bindVertexArray(vao);
              gl.disable(gl.BLEND);
              warmStart();
            }
            render();
            wake();
          })
        : null;
      if (ro) ro.observe(box);
      else window.addEventListener('resize', onResetResizeFallback);
      function onResetResizeFallback() {
        if (resize()) { gl.bindVertexArray(vao); gl.disable(gl.BLEND); warmStart(); }
        render();
        wake();
      }

      var io = typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(function (entries) {
            visible = entries.some(function (en) { return en.isIntersecting; });
            if (visible) { last = 0; wake(); }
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

      box.addEventListener('pointermove', onPointerMove, { passive: true });
      box.addEventListener('pointerdown', onPointerDown, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);
      document.addEventListener('visibilitychange', onVisibility);
      if (viscBtn) viscBtn.addEventListener('click', onVisc);
      if (wallsBtn) wallsBtn.addEventListener('click', onWalls);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      // Verify float render targets before committing to the simulation.
      if (!floatOk || !floatTargetsWork()) {
        cleanup();
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Liquid Ether native Blood component remains available via <code>serumui.components.liquid_ether</code>.</div>';
        emit('liquid_ether — WebGL2 fallback active');
        return function () {};
      }
      function floatTargetsWork() {
        var probe = makeTarget(4, 4, 2);
        gl.bindFramebuffer(gl.FRAMEBUFFER, probe.framebuffer);
        var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.deleteTexture(probe.texture);
        gl.deleteFramebuffer(probe.framebuffer);
        return ok;
      }

      readTheme();
      resize();
      gl.bindVertexArray(vao);
      gl.disable(gl.BLEND);
      warmStart();
      render();
      updateChip();
      wake();
      emit('liquid_ether · ready · move to stir, click for a burst');

      function cleanup() {
        if (cleaned) return;
        cleaned = true;
        cancelAnimationFrame(raf);
        raf = 0;
        clearInterval(themeTimer);
        if (ro) ro.disconnect();
        else window.removeEventListener('resize', onResetResizeFallback);
        if (io) io.disconnect();
        if (mo) mo.disconnect();
        box.removeEventListener('pointermove', onPointerMove);
        box.removeEventListener('pointerdown', onPointerDown);
        box.removeEventListener('pointerleave', onLeave);
        canvas.removeEventListener('webglcontextlost', onLost);
        document.removeEventListener('visibilitychange', onVisibility);
        if (viscBtn) viscBtn.removeEventListener('click', onVisc);
        if (wallsBtn) wallsBtn.removeEventListener('click', onWalls);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          dropTargets();
          gl.deleteTexture(paletteTexture);
          gl.deleteVertexArray(vao);
          for (var name in programs) {
            if (programs[name] && programs[name].program) gl.deleteProgram(programs[name].program);
          }
        }
      }
      return cleanup;
    }
  };
})();

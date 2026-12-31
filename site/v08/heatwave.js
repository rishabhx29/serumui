/* SerumUI — Round 08 WebGL2 demo: Heatwave
 * Adapted from React Bits (Heatwave) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var MAX_COLORS = 8;
  var MAX_WAVES = 3;
  var MAX_RENDER_DIM = 2400;
  var WAVE_SECONDS = 2.8;
  var SOURCES = ['bottom', 'top', 'left', 'right', 'center'];

  var VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  var FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform vec3 uColors[${MAX_COLORS}];
uniform float uColorCount;
uniform vec4 uBackground;
uniform vec2 uOrigin;
uniform float uScale;
uniform float uAngle;
uniform float uSpacing;
uniform float uSpread;
uniform float uStretch;
uniform float uSharpness;
uniform float uHeat;
uniform float uFill;
uniform float uHaze;
uniform float uGrain;
uniform float uSeed;
uniform float uShimmer;
uniform float uFlow;
uniform vec4 uCursor;
uniform vec2 uDrag;
uniform vec2 uWaves[${MAX_WAVES}];
uniform vec2 uIntro;
uniform float uFade;
uniform float uOpacity;
out vec4 outColor;

uint hashu(uint x) {
  x ^= x >> 16u; x *= 0x7feb352du;
  x ^= x >> 15u; x *= 0x846ca68bu;
  x ^= x >> 16u; return x;
}
float hash12(vec2 p) {
  ivec2 c = ivec2(floor(p));
  uint h = hashu(uint(c.x) * 0x9e3779b9u ^ hashu(uint(c.y) + 0x7f4a7c15u));
  return float(h) / 4294967295.0;
}
float speckle(vec2 p) {
  ivec2 c = ivec2(floor(p));
  uint h = hashu(uint(c.x) * 0x9e3779b9u ^ hashu(uint(c.y) + 0x7f4a7c15u + uint(uSeed) * 0x632be5abu));
  return float(h) / 4294967295.0;
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec4 ramp(float v) {
  float x = clamp(v, 0.0, 1.0) * uColorCount;
  vec3 c = vec3(0.0);
  float keep = 1.0;
  for (int i = 0; i < ${MAX_COLORS}; i++) {
    if (float(i) >= uColorCount) break;
    float w = smoothstep(float(i), float(i) + 1.0, x);
    c = mix(c, uColors[i], w);
    keep *= 1.0 - w;
  }
  return vec4(c, 1.0 - keep);
}

float feather(float x, float w) {
  if (w <= 0.0) return 1.0;
  float t = clamp(min(x, 1.0 - x) / w, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  vec2 R  = max(uRes, vec2(1.0));
  vec2 uv = gl_FragCoord.xy / R;
  float t = uTime;

  vec2 P = (uv - uOrigin) * vec2(R.x / R.y, 1.0) * uScale;
  vec2 toCursor = P - uCursor.xy;
  float spot = dot(toCursor, toCursor);
  float near = exp(-spot / 0.035);
  P -= toCursor * uCursor.w * near + uDrag * exp(-spot / 0.07);
  if (uShimmer > 0.0) {
    vec2 drift = vec2(0.0, -uFlow);
    float n1 = noise(P * vec2(6.0, 4.0) + drift) + 0.5 * noise(P * vec2(13.0, 9.0) + drift * 1.7 + 17.0);
    float n2 = noise(P * vec2(5.0, 7.0) + drift * 1.3 + 31.0);
    P += uShimmer * vec2(0.02 * (n1 - 0.75), 0.01 * (n2 - 0.5));
  }
  float ca = cos(uAngle);
  float sa = sin(uAngle);
  P = vec2(ca * P.x - sa * P.y, sa * P.x + ca * P.y);
  vec2 Q = P * vec2(uStretch, 1.0);
  float r  = length(Q);
  float th = atan(Q.x, Q.y);

  float rise = pow(max(r, 1e-4), 0.65) * 6.5;
  float u = rise / uSpacing - t * 0.15;
  float f = fract(u);

  float sp = f < 0.6 ? 0.5 * f / 0.6 : 0.5 + 0.5 * (f - 0.6) / 0.4;

  float ang  = exp(-pow(abs(th) / (0.68 * uSpread), 2.4));
  float wave = pow(sin(3.14159265 * sp), (1.6 + 2.6 * (1.0 - ang)) * uSharpness);

  float amp = 0.55 + 0.10 * smoothstep(0.14, 0.28, r)
                   + 0.10 * smoothstep(0.28, 0.43, r)
                   + 0.13 * smoothstep(0.43, 0.63, r)
                   + 0.12 * smoothstep(0.63, 0.85, r);
  float core = smoothstep(0.02, 0.12, r);
  amp *= core;

  float floorv = uFill * smoothstep(0.45, 0.85, r);
  float v = amp * ang * mix(wave, 1.0, floorv);
  v += uHaze * exp(-pow(th / uSpread, 2.0)) * smoothstep(0.03, 0.3, r);
  v *= uHeat;

  for (int k = 0; k < ${MAX_WAVES}; k++) {
    vec2 pulse = uWaves[k];
    if (pulse.y <= 0.0) continue;
    float band = rise - pulse.x;
    v += pulse.y * exp(-band * band / 0.2) * ang * core * mix(0.35, 1.0, wave);
  }
  v *= 1.0 + uCursor.z * near;
  v += uCursor.z * near * 0.05 * ang;
  v *= 1.0 - smoothstep(uIntro.x - 1.1, uIntro.x, rise);
  v += uIntro.y * exp(-pow((rise - uIntro.x + 0.45) / 0.4, 2.0)) * ang * core * mix(0.3, 1.0, wave) * 0.5;

  vec4 ink = ramp(v);
  ink *= feather(uv.x, uFade * 0.34) * feather(uv.y, uFade * 0.44);
  float speck = (speckle(gl_FragCoord.xy) - 0.5) * uGrain + (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
  if (uBackground.a > 0.5) {
    vec3 col = ink.rgb + uBackground.rgb * (1.0 - ink.a) + speck;
    outColor = vec4(clamp(col, 0.0, 1.0), 1.0) * uOpacity;
    return;
  }
  vec3 col = ink.rgb + speck * ink.a;
  outColor = vec4(clamp(col, 0.0, ink.a), ink.a) * uOpacity;
}`;

  var UNIFORMS = [
    'uRes', 'uTime', 'uColors', 'uColorCount', 'uBackground', 'uOrigin', 'uScale', 'uAngle',
    'uSpacing', 'uSpread', 'uStretch', 'uSharpness', 'uHeat', 'uFill', 'uHaze', 'uGrain',
    'uSeed', 'uShimmer', 'uFlow', 'uCursor', 'uDrag', 'uWaves', 'uIntro', 'uFade', 'uOpacity'
  ];

  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
  function mix3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  function compileShader(gl, type, source) {
    var shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  }

  function createProgram(gl) {
    var vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX);
    var fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT);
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

  function placeSource(source, aspect) {
    if (source === 'top') return { x: 0.5, y: 0.92, angle: Math.PI, scale: 1 };
    if (source === 'left') return { x: 0.08, y: 0.5, angle: Math.PI / 2, scale: 1 / aspect };
    if (source === 'right') return { x: 0.92, y: 0.5, angle: -Math.PI / 2, scale: 1 / aspect };
    if (source === 'center') return { x: 0.5, y: 0.5, angle: 0, scale: 1.84 };
    return { x: 0.5, y: 0.08, angle: 0, scale: 1 };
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

  function buildRamp(parse) {
    var cs = getComputedStyle(document.documentElement);
    var accent = parse(cs.getPropertyValue('--accent'), [0.878, 0.141, 0.141]);
    var link = parse(cs.getPropertyValue('--link'), [0.576, 0.729, 0.929]);
    var warn = parse(cs.getPropertyValue('--warn'), [0.878, 0.682, 0.341]);
    var text = parse(cs.getPropertyValue('--text'), [0.953, 0.945, 0.929]);
    var bg = parse(cs.getPropertyValue('--bg'), [0.024, 0.024, 0.027]);
    var luma = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2];
    var light = luma > 0.55;
    var stops;
    if (light) {
      stops = [
        mix3(accent, text, 0.5),
        accent,
        mix3(accent, warn, 0.55),
        mix3(link, accent, 0.32),
        link,
        mix3(link, text, 0.42)
      ];
    } else {
      stops = [
        mix3(bg, accent, 0.5),
        accent,
        mix3(accent, link, 0.66),
        link,
        mix3(link, warn, 0.55),
        mix3(warn, text, 0.55)
      ];
    }
    return {
      stops: stops,
      light: light,
      sig: bg.join(',') + '|' + accent.join(',') + '|' + link.join(',') + '|' + warn.join(',') + '|' + text.join(',')
    };
  }

  window.V04_DEMOS.heatwave = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Heatwave WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Heatwave · thermal arcs</span>' +
              '<span class="v7-chip" data-chip-state>SOURCE · BOTTOM</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">HEATWAVE SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-source>Source: Bottom</button>' +
          '<button type="button" class="v7-btn" data-shimmer>Shimmer: Off</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>move to bend the heat around a warm lens · click to radiate a surge wave · adapts to active Serum pack</div>' +
      '</div>';
    },

    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var sourceBtn = root.querySelector('[data-source]');
      var shimmerBtn = root.querySelector('[data-shimmer]');
      var pauseBtn = root.querySelector('[data-pause]');
      var resetBtn = root.querySelector('[data-reset]');
      var chipState = root.querySelector('[data-chip-state]');
      var emit = typeof out === 'function' ? out : function () {};
      if (!box || !canvas) return function () {};

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'default' });
      } catch (e) { gl = null; }
      var scene = gl ? createProgram(gl) : null;
      if (!gl || !scene) {
        if (gl && scene) gl.deleteProgram(scene.program);
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Heatwave native Blood component remains available via <code>serumui.components.heatwave</code>.</div>';
        emit('heatwave — WebGL2 fallback active');
        return function () {};
      }

      var vao = gl.createVertexArray();
      var parse = makeColorProbe();
      var ramp = buildRamp(parse);
      var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

      function defaults() {
        return {
          source: 'bottom', tilt: 0, spacing: 1, spread: 1, stretch: 1, sharpness: 1, heat: 1,
          fill: 0.3, haze: 0.25, shimmer: 0, speed: 1, grain: 0.25, fade: 0, opacity: 1,
          mouseStrength: 1, clickWave: true
        };
      }

      var s = defaults();
      var colorData = new Float32Array(MAX_COLORS * 3);
      var waveData = new Float32Array(MAX_WAVES * 2);
      var background = [0, 0, 0, 0];
      var state = {
        time: 0.65, flow: 0, clock: 0, frame: 0, surge: 0,
        width: 1, height: 1, rampSig: '', colorCount: 1,
        pointer: { x: 0, y: 0, inside: false, placed: false },
        cursor: { x: 0.5, y: 0.08, glow: 0, energy: 0 },
        trail: { x: 0.5, y: 0.08 },
        drag: { x: 0, y: 0 },
        waves: []
      };
      var paused = false;
      var raf = 0, last = 0, visible = true, alive = true, lost = false;

      function syncRamp() {
        ramp = buildRamp(parse);
        if (ramp.sig === state.rampSig) return;
        state.rampSig = ramp.sig;
        colorData.fill(0);
        ramp.stops.slice(0, MAX_COLORS).forEach(function (color, index) {
          colorData[index * 3] = color[0];
          colorData[index * 3 + 1] = color[1];
          colorData[index * 3 + 2] = color[2];
        });
        state.colorCount = Math.min(ramp.stops.length, MAX_COLORS);
      }

      function render() {
        if (lost || !alive) return;
        syncRamp();
        var w = canvas.width, h = canvas.height;
        var aspect = state.width / Math.max(state.height, 1);
        var place = placeSource(s.source, aspect);
        var u = scene.uniforms;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, w, h);
        gl.disable(gl.BLEND);
        gl.useProgram(scene.program);
        gl.bindVertexArray(vao);
        gl.uniform2f(u.uRes, w, h);
        gl.uniform1f(u.uTime, state.time);
        gl.uniform3fv(u.uColors, colorData);
        gl.uniform1f(u.uColorCount, state.colorCount);
        gl.uniform4f(u.uBackground, background[0], background[1], background[2], background[3]);
        gl.uniform2f(u.uOrigin, place.x, place.y);
        gl.uniform1f(u.uScale, place.scale);
        gl.uniform1f(u.uAngle, place.angle + (s.tilt * Math.PI) / 180);
        gl.uniform1f(u.uSpacing, s.spacing);
        gl.uniform1f(u.uSpread, s.spread);
        gl.uniform1f(u.uStretch, 0.68 / s.stretch);
        gl.uniform1f(u.uSharpness, s.sharpness);
        gl.uniform1f(u.uHeat, s.heat);
        gl.uniform1f(u.uFill, s.fill);
        gl.uniform1f(u.uHaze, s.haze * 0.1);
        gl.uniform1f(u.uGrain, s.grain);
        gl.uniform1f(u.uSeed, state.frame);
        gl.uniform1f(u.uShimmer, s.shimmer);
        gl.uniform1f(u.uFlow, state.flow);
        var cursor = state.cursor;
        var lens = cursor.glow * Math.min(0.3, 0.1 * s.mouseStrength);
        var warmth = cursor.glow * s.mouseStrength * (0.28 + 0.5 * cursor.energy);
        gl.uniform4f(
          u.uCursor,
          (cursor.x - place.x) * aspect * place.scale,
          (cursor.y - place.y) * place.scale,
          warmth,
          lens
        );
        gl.uniform2f(u.uDrag, state.drag.x * aspect * place.scale, state.drag.y * place.scale);
        waveData.fill(0);
        state.waves.forEach(function (pulse, index) {
          if (index >= MAX_WAVES) return;
          var age = state.clock - pulse.start;
          var life = clamp(1 - age / WAVE_SECONDS, 0, 1);
          waveData[index * 2] = -0.4 + age * 3.8;
          waveData[index * 2 + 1] = 0.7 * Math.pow(life, 1.6) * pulse.strength;
        });
        gl.uniform2fv(u.uWaves, waveData);
        gl.uniform2f(u.uIntro, 1000, 0);
        gl.uniform1f(u.uFade, s.fade);
        gl.uniform1f(u.uOpacity, s.opacity);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindVertexArray(null);
      }

      function resize() {
        if (!alive || lost) return;
        var width = Math.max(1, box.clientWidth);
        var height = Math.max(1, box.clientHeight);
        var base = Math.min(window.devicePixelRatio || 1, 2);
        var longest = Math.max(width, height) * base;
        var ratio = longest > MAX_RENDER_DIM ? (base * MAX_RENDER_DIM) / longest : base;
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
        var pointer = state.pointer, cursor = state.cursor, trail = state.trail, drag = state.drag;
        if (moving) {
          state.clock += dt;
          state.frame = (state.frame + 1) % 4096;
          state.surge *= Math.exp(-dt / 0.6);
          state.time += dt * s.speed * (1 + state.surge * 2.5);
          state.flow += dt * (0.7 + Math.abs(s.speed) * 0.3);
          state.waves = state.waves.filter(function (pulse) { return state.clock - pulse.start < WAVE_SECONDS; });
        }
        var active = pointer.inside && !reduce;
        var glowGoal = active ? 1 : 0;
        if (dt > 0) {
          if (active) {
            var px = pointer.x / state.width;
            var py = 1 - pointer.y / state.height;
            var follow = 1 - Math.exp(-dt / 0.06);
            var stepX = (px - cursor.x) * follow;
            var stepY = (py - cursor.y) * follow;
            cursor.x += stepX;
            cursor.y += stepY;
            var aspect = state.width / state.height;
            var pace = Math.hypot(stepX * aspect, stepY) / dt;
            cursor.energy += (Math.min(1, pace * 0.8) - cursor.energy) * (1 - Math.exp(-dt / 0.25));
          } else {
            cursor.energy *= Math.exp(-dt / 0.4);
          }
          var lag = 1 - Math.exp(-dt / 0.22);
          trail.x += (cursor.x - trail.x) * lag;
          trail.y += (cursor.y - trail.y) * lag;
          var limit = 0.035 * Math.min(s.mouseStrength, 2) * cursor.glow;
          var asp = state.width / state.height;
          var pullX = (cursor.x - trail.x) * 0.7;
          var pullY = (cursor.y - trail.y) * 0.7;
          var pull = Math.hypot(pullX * asp, pullY);
          var scale = pull > limit ? limit / pull : 1;
          drag.x = pullX * scale;
          drag.y = pullY * scale;
          cursor.glow += (glowGoal - cursor.glow) * (1 - Math.exp(-dt / (active ? 0.3 : 0.55)));
        }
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
        return { x: x, y: y, inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height };
      }

      function onPointerMove(event) {
        var spot = locate(event);
        var pointer = state.pointer, cursor = state.cursor, trail = state.trail;
        if (spot.inside && !pointer.placed && cursor.glow < 0.05) {
          cursor.x = spot.x / Math.max(state.width, 1);
          cursor.y = 1 - spot.y / Math.max(state.height, 1);
          trail.x = cursor.x;
          trail.y = cursor.y;
        }
        pointer.x = spot.x;
        pointer.y = spot.y;
        pointer.inside = spot.inside;
        pointer.placed = spot.inside;
        wake();
      }

      function onPointerDown(event) {
        if (event.button !== 0 || reduce || paused) return;
        var spot = locate(event);
        if (!spot.inside) return;
        state.surge = Math.min(1.5, state.surge + 1);
        state.waves.push({ start: state.clock, strength: Math.min(1.5, 0.5 + 0.5 * s.mouseStrength) });
        while (state.waves.length > MAX_WAVES) state.waves.shift();
        emit('heatwave · surge wave at ' + Math.round(spot.x) + ',' + Math.round(spot.y));
        wake();
      }

      function onPointerLeave() {
        state.pointer.inside = false;
        state.pointer.placed = false;
        wake();
      }

      function syncUI() {
        if (sourceBtn) sourceBtn.textContent = 'Source: ' + s.source.charAt(0).toUpperCase() + s.source.slice(1);
        if (shimmerBtn) {
          shimmerBtn.textContent = 'Shimmer: ' + (s.shimmer > 0 ? 'On' : 'Off');
          shimmerBtn.classList.toggle('on', s.shimmer > 0);
        }
        if (pauseBtn) {
          pauseBtn.textContent = paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', paused);
        }
        if (chipState) chipState.textContent = (paused ? 'PAUSED' : 'SOURCE') + ' · ' + s.source.toUpperCase();
      }

      function onSource() {
        var idx = SOURCES.indexOf(s.source);
        s.source = SOURCES[(idx + 1) % SOURCES.length];
        syncUI();
        render();
        emit('heatwave · source ' + s.source);
      }

      function onShimmer() {
        s.shimmer = s.shimmer > 0 ? 0 : 0.65;
        syncUI();
        render();
        emit('heatwave · shimmer ' + (s.shimmer > 0 ? 'on' : 'off'));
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
        emit('heatwave · ' + (paused ? 'paused' : 'running'));
      }

      function onReset() {
        s = defaults();
        paused = false;
        last = 0;
        state.time = 0.65; state.flow = 0; state.clock = 0; state.frame = 0; state.surge = 0;
        state.waves = [];
        state.pointer.x = 0; state.pointer.y = 0; state.pointer.inside = false; state.pointer.placed = false;
        state.cursor.x = 0.5; state.cursor.y = 0.08; state.cursor.glow = 0; state.cursor.energy = 0;
        state.trail.x = 0.5; state.trail.y = 0.08;
        state.drag.x = 0; state.drag.y = 0;
        syncUI();
        render();
        wake();
        emit('heatwave · reset');
      }

      function onVisibility() { last = 0; wake(); }

      function onLost(event) {
        event.preventDefault();
        lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
        emit('heatwave · WebGL context lost');
      }

      function onThemeChange() {
        ramp = buildRamp(parse);
        if (ramp.sig !== state.rampSig && !paused) render();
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
      if (sourceBtn) sourceBtn.addEventListener('click', onSource);
      if (shimmerBtn) shimmerBtn.addEventListener('click', onShimmer);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      syncUI();
      resize();
      emit('heatwave · live · move for a warm lens, click to surge');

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
        if (sourceBtn) sourceBtn.removeEventListener('click', onSource);
        if (shimmerBtn) shimmerBtn.removeEventListener('click', onShimmer);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          gl.deleteVertexArray(vao);
          gl.deleteProgram(scene.program);
        }
      };
    }
  };
})();

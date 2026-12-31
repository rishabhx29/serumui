/* SerumUI — Light Rays (Round 07, WebGL2).
   Adapted from React Bits (LightRays) via awesomebits.vercel.app (MIT).
   Real volumetric ray GLSL shader with atmospheric haze, cursor shadow
   occlusion, smooth steering and click-triggered radial pulses. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var PIXEL_BUDGET = 2.4e6;
  var MAX_PULSES = 4;

  var ORIGINS = [
    { id: 'top-center', label: 'Top', anchor: [0.5, -0.2], dir: [0, 1] },
    { id: 'top-left', label: 'Top-L', anchor: [0, -0.2], dir: [0.55, 0.835] },
    { id: 'top-right', label: 'Top-R', anchor: [1, -0.2], dir: [-0.55, 0.835] },
    { id: 'left', label: 'Side', anchor: [-0.2, 0.5], dir: [1, 0] }
  ];

  var VERTEX = `#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`;

  var FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uScale;
uniform float uTime;
uniform vec2 uSource;
uniform vec2 uAim;
uniform float uReach;
uniform vec3 uColor;
uniform vec3 uAccent2;
uniform float uSpread;
uniform float uLength;
uniform float uFade;
uniform float uSaturation;
uniform float uPulsating;
uniform float uNoise;
uniform float uDistortion;
uniform float uDensity;
uniform float uSharpness;
uniform float uGlow;
uniform float uHaze;
uniform float uAtmosphere;
uniform float uIntensity;
uniform vec4 uShadow;
uniform vec4 uPulses[${MAX_PULSES}];
uniform vec2 uIntro;
uniform float uLight;
uniform float uOpacity;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), w.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), w.x), w.y);
}

float shape(float strength, float width) {
  float edge = max(mix(0.5, 0.08, uSharpness), width);
  return mix(strength, smoothstep(0.62 - edge, 0.62 + edge, strength), uSharpness);
}

void main() {
  vec2 coord = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uScale;
  vec2 delta = coord - uSource;
  float dist = length(delta);
  vec2 dir = delta / max(dist, 1e-4);
  float cosAngle = dot(dir, uAim);
  float angle = cosAngle + uDistortion * sin(uTime * 2.0 + dist * 0.02) * 0.2;
  float slope = fwidth(angle);
  float depth = dist / uReach;

  float source = exp(-depth * depth * 9.0) * 0.9 + exp(-depth * 3.2) * 0.25;
  float glowLight = uGlow * source * smoothstep(-0.2, 0.6, cosAngle);
  float spread = pow(max(angle, 0.0), 1.0 / uSpread);
  float lengthFalloff = clamp(1.0 - dist / (uReach * uLength), 0.0, 1.0);
  float fadeFalloff = clamp(1.0 - dist / (uReach * uFade), 0.5, 1.0);
  float envelope = spread * lengthFalloff * fadeFalloff;
  float reveal = uIntensity * uIntro.y * (1.0 - smoothstep(uIntro.x - 0.35, uIntro.x, depth));
  if ((envelope * 1.6 + glowLight) * reveal < 0.0015) {
    fragColor = vec4(0.0);
    return;
  }

  float phaseA = angle * 36.2214 * uDensity + uTime * 1.5;
  float phaseB = -angle * 21.11349 * uDensity + uTime * 1.5;
  float phaseC = angle * 22.3991 * uDensity + uTime * 1.1;
  float phaseD = -angle * 18.0234 * uDensity + uTime * 1.1;
  float strengthA = clamp(0.75 + 0.15 * sin(phaseA) + 0.2 * cos(phaseB), 0.0, 1.0);
  float strengthB = clamp(0.75 + 0.15 * sin(phaseC) + 0.2 * cos(phaseD), 0.0, 1.0);
  float widthA = abs(0.15 * 36.2214 * cos(phaseA) + 0.2 * 21.11349 * sin(phaseB)) * uDensity * slope;
  float widthB = abs(0.15 * 22.3991 * cos(phaseC) + 0.2 * 18.0234 * sin(phaseD)) * uDensity * slope;
  float pulseA = uPulsating > 0.5 ? 0.8 + 0.2 * sin(uTime * 4.5) : 1.0;
  float pulseB = uPulsating > 0.5 ? 0.8 + 0.2 * sin(uTime * 3.3) : 1.0;
  float rayLight = envelope * (0.5 * shape(strengthA, widthA) * pulseA + 0.4 * shape(strengthB, widthB) * pulseB);

  if (uHaze > 0.0) {
    float around = atan(uAim.x * dir.y - uAim.y * dir.x, cosAngle);
    vec2 drift = vec2(around * 2.2 + uTime * 0.035, depth * 2.6 - uTime * 0.11);
    float fog = 0.65 * valueNoise(drift * vec2(3.0, 1.0)) + 0.35 * valueNoise(drift * vec2(7.0, 2.3) + 4.1);
    rayLight *= mix(1.0, 0.25 + 1.2 * fog, uHaze);
  }

  if (uShadow.z > 0.0) {
    vec2 toCursor = uShadow.xy - uSource;
    float cursorDistance = length(toCursor);
    float along = dot(delta, toCursor) / max(cursorDistance * cursorDistance, 1e-4);
    float side = abs(delta.x * toCursor.y - delta.y * toCursor.x) / max(cursorDistance, 1e-4);
    float trail = max(along - 1.0, 0.0);
    float width = uShadow.w * along + 0.22 * trail * cursorDistance;
    float behind = smoothstep(0.97, 1.25, along) * exp(-trail * 1.1);
    float shade = (1.0 - smoothstep(width * 0.3, width * 1.6, side)) * behind;
    rayLight *= 1.0 - uShadow.z * 0.62 * shade;
  }

  float boost = 0.0;
  for (int i = 0; i < ${MAX_PULSES}; i++) {
    vec4 wave = uPulses[i];
    if (wave.z <= 0.0) continue;
    float x = (depth - wave.x) / wave.y;
    boost += wave.z * exp(-x * x);
  }
  float light = (rayLight * (1.0 + boost) + glowLight) * reveal;

  if (uNoise > 0.0) {
    float n = fract(sin(dot(coord * 0.02 + uTime * 0.1, vec2(12.9898, 78.233))) * 43758.5453123);
    light *= 1.0 - uNoise + uNoise * n;
  }

  float near = clamp(1.2 - dist / (uResolution.y / uScale), 0.0, 1.0);
  vec3 tint = mix(vec3(0.92), mix(uAccent2, vec3(1.0), near * 0.65), uAtmosphere * 0.65);
  float gray = dot(tint, vec3(0.299, 0.587, 0.114));
  vec3 baseHue = mix(uAccent2, uColor, clamp(0.45 + near * 0.55, 0.0, 1.0));
  vec3 hue = max(mix(vec3(gray), tint, uSaturation), 0.0) * mix(uColor, baseHue, 0.65);

  float grain = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  if (uLight > 0.5) {
    vec3 color = hue * light;
    float energy = max(color.r, max(color.g, color.b));
    vec3 tone = clamp(1.0 - (1.0 - hue / max(max(hue.r, max(hue.g, hue.b)), 1e-4)) * 1.8, 0.0, 1.0);
    float warm = clamp((min(tone.r, tone.g) - tone.b) * 2.0, 0.0, 1.0);
    vec3 ink = tone * (mix(0.66, 0.94, warm) - 0.1 * smoothstep(0.4, 1.2, energy));
    float density = clamp(0.82 * (1.0 - exp(-1.5 * energy * energy)) * uOpacity + grain, 0.0, 1.0);
    fragColor = vec4(ink * density, density);
    return;
  }
  float level = light < 0.75 ? light : 0.75 + 0.25 * (1.0 - exp(-(light - 0.75) / 0.25));
  float top = max(hue.r, max(hue.g, hue.b));
  hue = mix(hue, vec3(top), smoothstep(0.8, 1.0, level) * 0.45);
  vec3 shown = clamp(hue * level, 0.0, 1.0) * level;
  fragColor = vec4(clamp(shown + grain, 0.0, level) * uOpacity, level * uOpacity);
}`;

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function smoother(t) { var x = clamp(t, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); }

  function makeColorProbe() {
    var canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    var cache = {};
    return function parse(value, fallback) {
      var key = String(value || '').trim();
      if (!key) return fallback;
      if (cache[key]) return cache[key];
      var out = fallback;
      if (ctx) {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = 'rgba(0,0,0,0)';
        ctx.fillStyle = key;
        ctx.fillRect(0, 0, 1, 1);
        var d = ctx.getImageData(0, 0, 1, 1).data;
        if (d[3] > 0) out = [d[0] / 255, d[1] / 255, d[2] / 255];
      }
      cache[key] = out;
      return out;
    };
  }

  function readTheme(parse) {
    var cs = getComputedStyle(document.documentElement);
    var accent = parse(cs.getPropertyValue('--accent'), [0.91, 0.38, 0.36]);
    var link = parse(cs.getPropertyValue('--link'), [0.58, 0.73, 0.93]);
    var bg = parse(cs.getPropertyValue('--bg'), [0.03, 0.04, 0.06]);
    var text = parse(cs.getPropertyValue('--text'), [0.87, 0.89, 0.91]);
    var luma = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2];
    return { accent: accent, link: link, bg: bg, text: text, light: luma > 0.55 };
  }

  function compile(gl, type, source) {
    var shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function link(gl) {
    var vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    var fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    var program = vs && fs ? gl.createProgram() : null;
    if (!vs || !fs || !program) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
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

  window.V04_DEMOS.light_rays = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" id="v7LrBox" style="cursor:crosshair">' +
            '<canvas id="v7LrCanvas" aria-label="Volumetric light rays"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">LIGHT RAYS · WEBGL2</span>' +
              '<span class="v7-chip" id="v7LrChip">TOP · HAZE ON</span>' +
            '</div>' +
          '</div>' +
          '<div class="v7-note">Move pointer to steer &amp; cast occlusion shadow · click anywhere to fire a radial pulse</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">VOLUMETRIC RAYS</span>' +
          '<span class="v7-grow"></span>' +
          '<button class="v7-btn on" id="v7LrOrigin">Origin: Top</button>' +
          '<button class="v7-btn" id="v7LrSpread">Spread: 0.65</button>' +
          '<button class="v7-btn on" id="v7LrHaze">Haze: On</button>' +
          '<button class="v7-btn" id="v7LrPause">Pause</button>' +
        '</div>' +
        '<div class="v7-out" data-out>top-center · haze active · click stage to pulse</div>' +
      '</div>';
    },

    mount: function (root, out) {
      var box = root.querySelector('#v7LrBox');
      var canvas = root.querySelector('#v7LrCanvas');
      var chip = root.querySelector('#v7LrChip');
      var btnOrigin = root.querySelector('#v7LrOrigin');
      var btnSpread = root.querySelector('#v7LrSpread');
      var btnHaze = root.querySelector('#v7LrHaze');
      var btnPause = root.querySelector('#v7LrPause');
      if (!box || !canvas) return null;

      var gl = canvas.getContext('webgl2', {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance'
      });
      var shader = gl ? link(gl) : null;
      if (!gl || !shader) {
        box.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;font:12px/1.5 var(--mono);color:var(--faint);padding:20px;text-align:center">WebGL2 unavailable — native Blood canvas component renders volumetric cone wedges.</div>';
        if (out) out('webgl2 unavailable (fallback shown)');
        return null;
      }

      var parse = makeColorProbe();
      var theme = readTheme(parse);
      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var vao = gl.createVertexArray();
      var size = { width: 1, height: 1, ratio: 1 };
      var pointer = { x: 0.5, y: 0.5, inside: false, seen: false };
      var aim = { x: 0.5, y: 0.5 };
      var shade = { x: 0.5, y: 0.5, presence: 0 };
      var pulses = [];
      var pulseData = new Float32Array(MAX_PULSES * 4);

      var spreads = [0.42, 0.65, 1.05];
      var state = {
        originIdx: 0,
        spreadIdx: 1,
        haze: true,
        paused: false,
        time: 0,
        opening: reduced ? 1 : 0
      };
      var raf = 0;
      var last = 0;
      var visible = true;
      var pageVisible = document.visibilityState !== 'hidden';
      var lost = false;
      var resizePending = true;

      function syncLabel() {
        var o = ORIGINS[state.originIdx];
        var sp = spreads[state.spreadIdx];
        btnOrigin.textContent = 'Origin: ' + o.label;
        btnSpread.textContent = 'Spread: ' + sp.toFixed(2);
        btnHaze.textContent = 'Haze: ' + (state.haze ? 'On' : 'Off');
        btnHaze.classList.toggle('on', state.haze);
        btnPause.textContent = state.paused ? 'Resume' : 'Pause';
        btnPause.classList.toggle('on', state.paused);
        if (chip) chip.textContent = o.label.toUpperCase() + ' · HAZE ' + (state.haze ? 'ON' : 'OFF');
      }

      function applyResize() {
        var rect = box.getBoundingClientRect();
        var cssW = Math.max(1, rect.width);
        var cssH = Math.max(1, rect.height);
        var ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXEL_BUDGET / (cssW * cssH)));
        var w = Math.max(1, Math.round(cssW * ratio));
        var h = Math.max(1, Math.round(cssH * ratio));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        size.width = cssW;
        size.height = cssH;
        size.ratio = w / cssW;
      }

      function draw(now) {
        raf = 0;
        if (lost) return;
        if (resizePending) {
          resizePending = false;
          applyResize();
        }
        var dt = clamp((now - last) / 1000 || 0, 0, 0.05);
        last = Math.max(last, now);

        if (!state.paused) {
          state.time += dt * (reduced ? 0.35 : 1.0);
        }
        if (state.opening < 1) state.opening = Math.min(1, state.opening + dt / 1.5);

        var steer = 1 - Math.exp(-dt / 0.2);
        var targetX = pointer.seen ? pointer.x : 0.5;
        var targetY = pointer.seen ? pointer.y : 0.5;
        aim.x += (targetX - aim.x) * steer;
        aim.y += (targetY - aim.y) * steer;

        var glide = 1 - Math.exp(-dt / 0.08);
        shade.x += (pointer.x - shade.x) * glide;
        shade.y += (pointer.y - shade.y) * glide;
        var shading = pointer.inside && !reduced;
        shade.presence += ((shading ? 1 : 0) - shade.presence) * (1 - Math.exp(-dt / (shading ? 0.22 : 0.45)));

        for (var i = pulses.length - 1; i >= 0; i--) {
          pulses[i].age += dt;
          if (pulses[i].age >= 2.0) pulses.splice(i, 1);
        }
        pulseData.fill(0);
        for (var j = 0; j < pulses.length; j++) {
          var t = pulses[j].age;
          pulseData[j * 4] = 0.05 + t * 1.05;
          pulseData[j * 4 + 1] = 0.14 + t * 0.14;
          pulseData[j * 4 + 2] = 0.95 * smoother(t / 0.15) * (1 - smoother(t / 2.0));
        }

        var origin = ORIGINS[state.originIdx];
        var width = size.width;
        var height = size.height;
        var sourceX = origin.anchor[0] * width;
        var sourceY = origin.anchor[1] * height;
        var dirX = origin.dir[0];
        var dirY = origin.dir[1];
        var mx = aim.x * width - sourceX;
        var my = aim.y * height - sourceY;
        var ml = Math.hypot(mx, my) || 1;
        var bx = dirX + (mx / ml - dirX) * 0.22;
        var by = dirY + (my / ml - dirY) * 0.22;
        var bl = Math.hypot(bx, by) || 1;
        dirX = bx / bl;
        dirY = by / bl;

        var eased = 1 - Math.pow(1 - state.opening, 3);
        var rayTint = [
          clamp(theme.accent[0] * 0.68 + theme.text[0] * 0.32, 0, 1),
          clamp(theme.accent[1] * 0.68 + theme.text[1] * 0.32, 0, 1),
          clamp(theme.accent[2] * 0.68 + theme.text[2] * 0.32, 0, 1)
        ];

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(shader.program);
        gl.bindVertexArray(vao);
        var u = shader.uniforms;
        gl.uniform2f(u.uResolution, canvas.width, canvas.height);
        gl.uniform1f(u.uScale, size.ratio);
        gl.uniform1f(u.uTime, state.time);
        gl.uniform2f(u.uSource, sourceX, sourceY);
        gl.uniform2f(u.uAim, dirX, dirY);
        gl.uniform1f(u.uReach, Math.max(width, height));
        gl.uniform3f(u.uColor, rayTint[0], rayTint[1], rayTint[2]);
        gl.uniform3f(u.uAccent2, theme.link[0], theme.link[1], theme.link[2]);
        gl.uniform1f(u.uSpread, spreads[state.spreadIdx]);
        gl.uniform1f(u.uLength, 2.8);
        gl.uniform1f(u.uFade, 1.15);
        gl.uniform1f(u.uSaturation, 1.0);
        gl.uniform1f(u.uPulsating, 0.0);
        gl.uniform1f(u.uNoise, 0.02);
        gl.uniform1f(u.uDistortion, 0.06);
        gl.uniform1f(u.uDensity, 1.1);
        gl.uniform1f(u.uSharpness, 0.42);
        gl.uniform1f(u.uGlow, 0.72);
        gl.uniform1f(u.uHaze, state.haze ? 0.35 : 0.0);
        gl.uniform1f(u.uAtmosphere, 0.85);
        gl.uniform1f(u.uIntensity, 1.12);
        gl.uniform4f(u.uShadow, shade.x * width, shade.y * height, shade.presence, 16.0);
        gl.uniform4fv(u.uPulses, pulseData);
        gl.uniform2f(u.uIntro, eased * 2.6, smoother(state.opening / 0.5));
        gl.uniform1f(u.uLight, theme.light ? 1.0 : 0.0);
        gl.uniform1f(u.uOpacity, 1.0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        var settling = state.opening < 1 || pulses.length > 0 ||
          Math.abs(aim.x - targetX) > 1e-4 || Math.abs(aim.y - targetY) > 1e-4 ||
          Math.abs((shading ? 1 : 0) - shade.presence) > 1e-3;
        if ((!state.paused || settling) && visible && pageVisible) {
          raf = requestAnimationFrame(draw);
        }
      }

      function wake() {
        if (raf || lost || !visible || !pageVisible) return;
        last = performance.now();
        raf = requestAnimationFrame(draw);
      }

      function locate(event) {
        var rect = box.getBoundingClientRect();
        return {
          x: (event.clientX - rect.left) / Math.max(1, rect.width),
          y: (event.clientY - rect.top) / Math.max(1, rect.height),
          inside: event.clientX >= rect.left && event.clientX <= rect.right &&
            event.clientY >= rect.top && event.clientY <= rect.bottom
        };
      }

      function onMove(event) {
        var s = locate(event);
        if (!pointer.inside && s.inside) {
          shade.x = s.x;
          shade.y = s.y;
        }
        pointer.x = s.x;
        pointer.y = s.y;
        pointer.inside = s.inside;
        pointer.seen = true;
        wake();
      }
      function onDown(event) {
        var s = locate(event);
        if (!s.inside) return;
        pulses.push({ age: 0 });
        if (pulses.length > MAX_PULSES) pulses.shift();
        if (out) out('pulse emitted (' + pulses.length + ' active)');
        wake();
      }
      function onLeave() {
        pointer.inside = false;
        wake();
      }
      function onVisibility() {
        pageVisible = document.visibilityState !== 'hidden';
        wake();
      }
      function onLost(event) {
        event.preventDefault();
        lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
      }

      function onOrigin() {
        state.originIdx = (state.originIdx + 1) % ORIGINS.length;
        syncLabel();
        if (out) out('origin: ' + ORIGINS[state.originIdx].id);
        wake();
      }
      function onSpread() {
        state.spreadIdx = (state.spreadIdx + 1) % spreads.length;
        syncLabel();
        if (out) out('spread: ' + spreads[state.spreadIdx].toFixed(2));
        wake();
      }
      function onHaze() {
        state.haze = !state.haze;
        syncLabel();
        if (out) out('atmospheric haze ' + (state.haze ? 'enabled' : 'off'));
        wake();
      }
      function onPause() {
        state.paused = !state.paused;
        syncLabel();
        if (out) out(state.paused ? 'paused' : 'running');
        wake();
      }

      btnOrigin.addEventListener('click', onOrigin);
      btnSpread.addEventListener('click', onSpread);
      btnHaze.addEventListener('click', onHaze);
      btnPause.addEventListener('click', onPause);
      box.addEventListener('pointerdown', onDown, { passive: true });
      window.addEventListener('pointermove', onMove, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave);
      document.addEventListener('visibilitychange', onVisibility);
      canvas.addEventListener('webglcontextlost', onLost);

      var resizeObs = new ResizeObserver(function () { resizePending = true; wake(); });
      resizeObs.observe(box);
      var interObs = new IntersectionObserver(function (entries) {
        visible = entries.some(function (e) { return e.isIntersecting; });
        wake();
      });
      interObs.observe(box);
      var themeObs = new MutationObserver(function () {
        theme = readTheme(parse);
        wake();
      });
      themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class', 'data-pack', 'data-theme'] });

      syncLabel();
      applyResize();
      wake();

      return function cleanup() {
        cancelAnimationFrame(raf);
        resizeObs.disconnect();
        interObs.disconnect();
        themeObs.disconnect();
        btnOrigin.removeEventListener('click', onOrigin);
        btnSpread.removeEventListener('click', onSpread);
        btnHaze.removeEventListener('click', onHaze);
        btnPause.removeEventListener('click', onPause);
        box.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        document.documentElement.removeEventListener('pointerleave', onLeave);
        document.removeEventListener('visibilitychange', onVisibility);
        canvas.removeEventListener('webglcontextlost', onLost);
        if (!gl.isContextLost()) {
          gl.deleteVertexArray(vao);
          gl.deleteProgram(shader.program);
        }
      };
    }
  };
})();

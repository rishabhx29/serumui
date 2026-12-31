/* SerumUI — Round 08 WebGL2 demo: Light tunnel
 * Adapted from React Bits (LightTunnel) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var SPEED_OPTIONS = [0.1, 0.22, 0.45];
  var GLOW_OPTIONS = [1, 1.6, 0.55];

  var VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

  var FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform vec2 uCenter;
uniform float uScale;
uniform float uRatio;
uniform float uTime;
uniform float uDrift;
uniform vec2 uSteer;
uniform float uBend;
uniform float uCount;
uniform float uSwing;
uniform float uWave;
uniform float uWidth;
uniform float uPulseWidth;
uniform float uHead;
uniform float uTail;
uniform float uChance;
uniform float uSpacing;
uniform float uPulseSpeed;
uniform float uFlow;
uniform float uHalo;
uniform float uGlow;
uniform float uBrightness;
uniform float uVariance;
uniform float uBody;
uniform float uFadeNear;
uniform float uFadeFar;
uniform vec3 uCable;
uniform vec3 uPulse;
uniform vec3 uTunnel;
uniform vec3 uSurge;
uniform float uReveal;
uniform float uGrain;
uniform float uSeed;
uniform float uLight;
uniform float uOpacity;
out vec4 outColor;

const float TAU = 6.2831853;

vec3 inkOf(vec3 color, float depthOfInk) {
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  float peak = max(color.r, max(color.g, color.b));
  float chroma = (peak - min(color.r, min(color.g, color.b))) / max(peak, 0.001);
  return color * min(1.0, mix(depthOfInk, depthOfInk * 1.7, chroma) / max(luma, 0.001));
}

float hash(float n) {
  return fract(sin(n * 127.1 + uSeed * 311.7) * 43758.5453);
}

vec2 bendAt(float depth) {
  float reach = 1.0 - exp(-max(depth, 0.0) * 0.55);
  vec2 wobble = vec2(sin(uDrift * 0.37 + depth * 0.31), cos(uDrift * 0.29 + depth * 0.23)) * uBend;
  return (wobble + uSteer) * reach;
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uResolution - uCenter) / uScale;
  float depth = -log(max(length(p), 1e-5));
  vec2 q = p;
  for (int i = 0; i < 4; i++) {
    q = p - bendAt(depth);
    depth = -log(max(length(q), 1e-5));
  }
  float r = length(q);
  float px = r * uScale;
  float turn = atan(q.y, q.x) / TAU;
  float s = turn - uSwing - uWave * sin(depth * 1.2 + uDrift * 0.5);
  float cell = floor(s * uCount);
  float spacing = TAU * px / uCount;
  float near = smoothstep(0.55, 1.25, r);
  float width = uWidth * (1.0 + near * 1.2);
  float soft = uRatio * (0.55 + near * 0.9);
  float tight = uRatio * uHalo * (1.0 + near);
  float wide = tight * 4.5;

  float lines = 0.0;
  float body = 0.0;
  vec3 glow = vec3(0.0);
  float strokes = 0.0;
  for (int k = -3; k <= 3; k++) {
    float i = cell + float(k);
    float id = mod(i, uCount);
    float h1 = hash(id);
    float h2 = hash(id + 17.0);
    float h3 = hash(id + 41.0);
    float h4 = hash(id + 73.0);
    float center = (i + 0.5 + (h1 - 0.5) * 0.55) / uCount;
    center += 0.12 * sin(depth * (0.8 + h2 * 0.9) + uDrift * (0.4 + h3 * 0.5) + h4 * TAU) / uCount;
    float d = abs(s - center) * TAU * px;
    float shade = 1.0 + uVariance * (h3 - 0.5) * 0.9;
    float reach = smoothstep(spacing * 2.4, spacing * 1.4, d);

    lines += smoothstep(width + soft, width - soft, d) * shade;
    body += exp(-d / max(spacing * 0.22, 0.001)) * shade * reach;

    float x = depth * uSpacing + uTime * uPulseSpeed * (0.55 + h2 * 0.6) * uFlow + h4 * 7.0;
    float lead = (fract(x) - 0.5) / uSpacing * uFlow;
    float lit = step(hash(id * 3.7 + floor(x) * 13.1), uChance);
    float limit = 0.5 / uSpacing;
    float head = exp(-pow(max(-lead, 0.0) / uHead, 2.0)) * smoothstep(-limit, -limit * 0.8, lead);
    float tail = exp(-max(lead, 0.0) / uTail) * smoothstep(limit, limit * 0.55, lead);
    float pulse = (lead < 0.0 ? head : tail) * lit;
    float ring = uSurge.y * exp(-pow((depth - uSurge.x) / uSurge.z, 2.0));
    pulse = max(pulse, ring);
    float hot = pulse * (lead < 0.0 ? 1.0 : exp(-max(lead, 0.0) / (uTail * 0.35)));

    float core = uPulseWidth * width + 0.35 * uRatio;
    float stroke = smoothstep(core + soft, core - soft, d);
    float bloom = (exp(-d / tight) * 0.7 + exp(-d / wide) * 0.18) * uGlow * reach;
    vec3 tint = mix(uPulse, vec3(1.0), hot * 0.55 * (1.0 - uLight));
    glow += tint * pulse * (stroke * 1.5 + bloom) * shade;
    strokes += pulse * stroke * shade;
  }

  float lod = smoothstep(4.0, 1.2, spacing);
  float average = min(2.0 * uWidth / max(spacing, 0.001), 1.0);
  lines = mix(lines, average, lod);
  glow = mix(glow, uPulse * average * 0.6 * uChance, lod);
  strokes = mix(strokes, average * 0.6 * uChance, lod);
  body = mix(body, 1.0, lod) * uBody;

  float rr = r * 0.25;
  float fade = smoothstep(0.0, uFadeNear, rr) * smoothstep(uFadeFar, uFadeFar * 0.55, rr);
  fade *= smoothstep(uReveal - 0.6, uReveal, depth);

  float grain = 1.0;
  if (uGrain > 0.0) {
    grain += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uTime * 7.0) * 43758.5453) - 0.5) * uGrain * 4.0;
  }

  if (uLight > 0.5) {
    float hairline = clamp(lines * 0.26 + body * 0.2, 0.0, 1.0);
    float stroke = clamp(strokes * 1.6, 0.0, 1.0);
    float haze = clamp(length(glow) * 0.12, 0.0, 0.25);
    float ink = clamp(hairline + stroke + haze, 0.0, 1.0) * fade * uOpacity * grain;
    vec3 tone = mix(inkOf(uCable, 0.3), inkOf(uPulse, 0.16), clamp(stroke + haze * 2.0, 0.0, 1.0));
    tone = mix(tone, inkOf(uTunnel, 0.3), clamp(body * uBody, 0.0, 1.0) * 0.5);
    outColor = vec4(tone * ink, ink);
    return;
  }

  vec3 light = (uCable * lines * 0.12 + uTunnel * body * 0.35 + glow) * uBrightness * fade * grain;
  vec3 mapped = (1.0 - exp(-light * 1.4)) * uOpacity;
  outColor = vec4(mapped, max(mapped.r, max(mapped.g, mapped.b)));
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

  function compile(gl, type, src) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return sh;
    if (typeof console !== 'undefined' && console.error) {
      console.error('SerumUI light_tunnel shader:', gl.getShaderInfoLog(sh));
    }
    gl.deleteShader(sh);
    return null;
  }

  function link(gl) {
    var vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    var fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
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
        console.error('SerumUI light_tunnel program:', gl.getProgramInfoLog(prog));
      }
      gl.deleteProgram(prog);
      return null;
    }
    var uniforms = {};
    var count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < count; i++) {
      var info = gl.getActiveUniform(prog, i);
      if (info) uniforms[info.name] = gl.getUniformLocation(prog, info.name);
    }
    return { program: prog, uniforms: uniforms };
  }

  window.V04_DEMOS.light_tunnel = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Light tunnel WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Light tunnel · Fibre Comets</span>' +
              '<span class="v7-chip" data-chip-state>56 cables · inward</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">LIGHT TUNNEL SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-speed>Speed: 0.10</button>' +
          '<button type="button" class="v7-btn" data-flow>Flow: Inward</button>' +
          '<button type="button" class="v7-btn" data-glow>Glow: 1.0</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>hover to steer the fibre bundle · click to fire a surge ring · adapts to active Serum pack</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var speedBtn = root.querySelector('[data-speed]');
      var flowBtn = root.querySelector('[data-flow]');
      var glowBtn = root.querySelector('[data-glow]');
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
          stencil: false
        });
      } catch (e) { gl = null; }

      var linked = gl ? link(gl) : null;
      if (!gl || !linked) {
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Light tunnel native Blood component remains available via <code>serumui.components.light_tunnel</code>.</div>';
        emit('light_tunnel — WebGL2 fallback active');
        return function () {};
      }
      var u = linked.uniforms;

      var buffer = gl.createBuffer();
      var vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      var parse = makeColorProbe();
      var theme = {
        sig: '',
        light: 0,
        bg: [0.02, 0.02, 0.03],
        cable: [0.62, 0.76, 0.93],
        pulse: [0.90, 0.52, 0.36],
        tunnel: [0.66, 0.48, 0.78]
      };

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
        theme.bg = bgRgb;
        theme.light = luma > 0.55 ? 1 : 0;
        // Fibre cables take the link tint, comet pulses mix accent into warn, tunnel body leans accent->link.
        theme.cable = mixRgb(lnkRgb, [1, 1, 1], 0.16);
        theme.pulse = mixRgb(accRgb, wrnRgb, 0.5);
        theme.tunnel = mixRgb(lnkRgb, accRgb, 0.35);
      }

      var DEFAULT_FLOW = -1;
      var settings = {
        tunnelOpacity: 0,
        speed: SPEED_OPTIONS[0],
        flow: DEFAULT_FLOW,
        pulseSpeed: 2,
        pulseLength: 0.28,
        pulseBlend: 0.6,
        pulseWidth: 1,
        pulseDensity: 0.5,
        cableCount: 56,
        thickness: 0.35,
        rimWidth: 0.15,
        waviness: 0.3,
        sway: 0.5,
        bend: 0.4,
        size: 1,
        centerX: 0,
        centerY: 0,
        glow: GLOW_OPTIONS[0],
        fadeNear: 0.5,
        fadeFar: 2,
        brightness: 1,
        colorVariance: true,
        grain: false,
        grainIntensity: 0.05,
        opacity: 1,
        mouseInteraction: true,
        mouseStrength: 0.1,
        clickSurge: true,
        variation: 0
      };
      var speedIdx = 0;
      var glowIdx = 0;

      var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var pointer = { x: 0, y: 0, inside: false };
      var state = {
        time: 0,
        drift: 0,
        steer: { x: 0, y: 0 },
        surge: { age: 10 },
        reveal: 1,
        paused: false,
        lost: false,
        visible: true,
        width: 1,
        height: 1
      };
      var raf = 0;
      var last = 0;
      var themeTimer = 0;

      function updateChip() {
        if (chipState) {
          chipState.textContent = settings.cableCount + ' cables · ' + (settings.flow > 0 ? 'outward' : 'inward');
        }
        if (speedBtn) speedBtn.textContent = 'Speed: ' + settings.speed.toFixed(2);
        if (flowBtn) flowBtn.textContent = 'Flow: ' + (settings.flow > 0 ? 'Outward' : 'Inward');
        if (glowBtn) glowBtn.textContent = 'Glow: ' + settings.glow.toFixed(1);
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
        var ratio = width / Math.max(1, box.clientWidth || state.width);
        var minSide = Math.min(width, height);
        var flow = s.flow;
        var span = 3.4;
        var travel = state.surge.age * 2.6;
        var surgeDepth = flow > 0 ? span - travel : -0.6 + travel;
        var surgeLevel = state.surge.age < 2.4 ? Math.min(1, state.surge.age / 0.12) * Math.exp(-state.surge.age * 1.1) : 0;
        var eased = state.reveal * state.reveal * (3 - 2 * state.reveal);

        gl.viewport(0, 0, width, height);
        gl.useProgram(linked.program);
        gl.bindVertexArray(vao);
        gl.uniform2f(u.uResolution, width, height);
        gl.uniform2f(u.uCenter, s.centerX * minSide, s.centerY * minSide);
        gl.uniform1f(u.uScale, minSide * 0.5 * s.size);
        gl.uniform1f(u.uRatio, ratio);
        gl.uniform1f(u.uTime, state.time);
        gl.uniform1f(u.uDrift, state.drift);
        gl.uniform2f(u.uSteer, state.steer.x, state.steer.y);
        gl.uniform1f(u.uBend, s.bend * 0.45);
        gl.uniform1f(u.uCount, s.cableCount);
        gl.uniform1f(u.uSwing, (Math.sin(state.drift * 0.9) * s.sway * 0.5) / (Math.PI * 2));
        gl.uniform1f(u.uWave, s.waviness * 0.15);
        gl.uniform1f(u.uWidth, (0.25 + s.thickness * 1.5) * ratio);
        gl.uniform1f(u.uPulseWidth, 0.6 + s.pulseWidth * 0.9);
        var length = s.pulseLength * 1.2;
        gl.uniform1f(u.uHead, length * (0.08 + s.pulseBlend * 0.22));
        gl.uniform1f(u.uTail, length * (0.5 + s.pulseBlend * 0.7));
        gl.uniform1f(u.uChance, s.pulseDensity);
        gl.uniform1f(u.uSpacing, 0.4);
        gl.uniform1f(u.uPulseSpeed, s.pulseSpeed * 4);
        gl.uniform1f(u.uFlow, flow);
        gl.uniform1f(u.uHalo, 1.2 + s.rimWidth * 8);
        gl.uniform1f(u.uGlow, s.glow);
        gl.uniform1f(u.uBrightness, s.brightness);
        gl.uniform1f(u.uVariance, s.colorVariance ? 1 : 0);
        gl.uniform1f(u.uBody, s.tunnelOpacity);
        gl.uniform1f(u.uFadeNear, s.fadeNear);
        gl.uniform1f(u.uFadeFar, s.fadeFar);
        gl.uniform3fv(u.uCable, theme.cable);
        gl.uniform3fv(u.uPulse, theme.pulse);
        gl.uniform3fv(u.uTunnel, theme.tunnel);
        gl.uniform3f(u.uSurge, surgeDepth, surgeLevel, 0.22);
        gl.uniform1f(u.uReveal, 1.7 - eased * 3.6);
        gl.uniform1f(u.uGrain, s.grain ? s.grainIntensity : 0);
        gl.uniform1f(u.uSeed, s.variation);
        gl.uniform1f(u.uLight, theme.light ? 1 : 0);
        gl.uniform1f(u.uOpacity, s.opacity);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function frame(now) {
        raf = 0;
        if (state.lost || !state.visible || document.hidden) return;
        if (state.paused) {
          last = 0;
          render();
          return;
        }
        var dt = last ? clamp((now - last) / 1000, 0.0005, 0.05) : 1 / 60;
        last = now;
        var motion = reduced ? 0 : 1;
        state.time += dt * settings.speed * motion;
        state.drift += dt * (settings.speed + 0.2) * motion;
        state.surge.age += dt * motion;
        state.reveal = 1;

        var engaged = settings.mouseInteraction && pointer.inside && !reduced;
        var reach = settings.mouseStrength * 2.5;
        var tx = engaged ? pointer.x * reach : 0;
        var ty = engaged ? pointer.y * reach : 0;
        var follow = 1 - Math.exp(-dt / 0.6);
        state.steer.x += (tx - state.steer.x) * follow;
        state.steer.y += (ty - state.steer.y) * follow;

        render();
        var settled = Math.abs(tx - state.steer.x) < 0.0005 && Math.abs(ty - state.steer.y) < 0.0005;
        var busy = motion > 0 || !settled || state.surge.age < 2.4;
        if (busy) raf = requestAnimationFrame(frame);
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
        pointer.inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
        var scale = Math.min(rect.width, rect.height) * 0.5;
        pointer.x = (x - rect.width / 2) / Math.max(1, scale);
        pointer.y = (rect.height / 2 - y) / Math.max(1, scale);
      }

      function onMove(e) {
        locate(e);
        if (state.paused) render();
        else wake();
      }

      function onDown(e) {
        locate(e);
        if (!pointer.inside) return;
        if (!settings.clickSurge) {
          emit('light tunnel · click surge disabled');
          return;
        }
        if (reduced) {
          emit('light tunnel · reduced motion — surge held steady');
          return;
        }
        state.surge.age = 0;
        emit('light tunnel · surge ring fired · steer x=' + pointer.x.toFixed(2) + ' y=' + pointer.y.toFixed(2));
        wake();
      }

      function onUp(e) {
        if (e.pointerType !== 'mouse') pointer.inside = false;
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
        emit('light tunnel · WebGL context lost');
      }

      function onSpeed() {
        speedIdx = (speedIdx + 1) % SPEED_OPTIONS.length;
        settings.speed = SPEED_OPTIONS[speedIdx];
        updateChip();
        render();
        emit('light tunnel · speed ' + settings.speed.toFixed(2));
      }

      function onFlow() {
        settings.flow = settings.flow > 0 ? -1 : 1;
        updateChip();
        render();
        emit('light tunnel · comets flow ' + (settings.flow > 0 ? 'outward' : 'inward'));
      }

      function onGlow() {
        glowIdx = (glowIdx + 1) % GLOW_OPTIONS.length;
        settings.glow = GLOW_OPTIONS[glowIdx];
        updateChip();
        render();
        emit('light tunnel · glow ' + settings.glow.toFixed(1));
      }

      function onPause() {
        state.paused = !state.paused;
        updateChip();
        emit('light tunnel · ' + (state.paused ? 'paused' : 'running'));
        if (state.paused) render();
        else { last = 0; wake(); }
      }

      function onReset() {
        speedIdx = 0;
        glowIdx = 0;
        settings.speed = SPEED_OPTIONS[0];
        settings.flow = DEFAULT_FLOW;
        settings.glow = GLOW_OPTIONS[0];
        pointer.x = 0;
        pointer.y = 0;
        pointer.inside = false;
        state.time = 0;
        state.drift = 0;
        state.steer.x = 0;
        state.steer.y = 0;
        state.surge.age = 10;
        state.reveal = 1;
        state.paused = false;
        last = 0;
        updateChip();
        render();
        wake();
        emit('light tunnel · reset');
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
      box.addEventListener('pointerup', onUp, { passive: true });
      box.addEventListener('pointercancel', onUp, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);
      document.addEventListener('visibilitychange', onVisibility);
      if (speedBtn) speedBtn.addEventListener('click', onSpeed);
      if (flowBtn) flowBtn.addEventListener('click', onFlow);
      if (glowBtn) glowBtn.addEventListener('click', onGlow);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      updateChip();
      resize();
      emit('light tunnel · ready · hover to steer, click to release a surge ring');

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
        box.removeEventListener('pointerup', onUp);
        box.removeEventListener('pointercancel', onUp);
        box.removeEventListener('pointerleave', onLeave);
        canvas.removeEventListener('webglcontextlost', onLost);
        document.removeEventListener('visibilitychange', onVisibility);
        if (speedBtn) speedBtn.removeEventListener('click', onSpeed);
        if (flowBtn) flowBtn.removeEventListener('click', onFlow);
        if (glowBtn) glowBtn.removeEventListener('click', onGlow);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          gl.deleteProgram(linked.program);
          gl.deleteBuffer(buffer);
          gl.deleteVertexArray(vao);
        }
      };
    }
  };
})();

/* SerumUI — Round 08 WebGL2 demo: Lightning
 * Adapted from React Bits (Lightning) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var MAX_BOLTS = 4;
  var MAX_STRIKES = 4;
  var LEADER = 0.11;
  var LIFE = 1.3;
  var BOLT_STEPS = [1, 2, 3, 4];
  var BRANCH_STEPS = [0.25, 0.5, 0.75, 1.0];

  var VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

  var FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform float uPhase;
uniform vec3 uColor;
uniform float uIntensity;
uniform float uSize;
uniform float uThickness;
uniform float uGlow;
uniform float uFlicker;
uniform float uBranches;
uniform float uXOffset;
uniform float uAngle;
uniform float uSpread;
uniform int uBolts;
uniform vec4 uPointer;
uniform vec4 uStrikes[${MAX_STRIKES}];
uniform vec4 uStrikeInfo[${MAX_STRIKES}];
uniform float uFlash;
uniform float uIntro;
uniform float uLight;
uniform float uFade;
uniform float uOpacity;

out vec4 outColor;

const float TAU = 6.28318530718;
const float PERIOD = 8.0;
const float WARP = 2.1;

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy) * 2.0 - 1.0;
}

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float gnoise(vec2 p, float period) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(hash22(mod(i, period)), f);
  float b = dot(hash22(mod(i + vec2(1.0, 0.0), period)), f - vec2(1.0, 0.0));
  float c = dot(hash22(mod(i + vec2(0.0, 1.0), period)), f - vec2(0.0, 1.0));
  float d = dot(hash22(mod(i + vec2(1.0, 1.0), period)), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p, int octaves) {
  float value = 0.0;
  float amplitude = 0.5;
  float period = PERIOD;
  for (int i = 0; i < 8; i++) {
    if (i >= octaves) break;
    value += amplitude * gnoise(p, period);
    p = p * 2.0 + vec2(17.0, 31.0);
    period *= 2.0;
    amplitude *= 0.5;
  }
  return value;
}

float warpField(vec2 q, float base, float reach, int octaves) {
  float value = 0.0;
  float amplitude = 0.5;
  float period = PERIOD;
  for (int i = 0; i < 8; i++) {
    if (i >= octaves) break;
    float weight = 1.0;
    if (i >= 3) {
      float estimate = abs(base + value * WARP);
      weight = 1.0 - smoothstep(reach * 0.6, reach, estimate);
      if (weight <= 0.0) break;
      reach *= 0.62;
    }
    value += amplitude * gnoise(q, period) * weight;
    q = q * 2.0 + vec2(17.0, 31.0);
    period *= 2.0;
    amplitude *= 0.5;
  }
  return value * WARP;
}

float flicker(float seed) {
  float steady = 0.82 + 0.18 * sin(TAU * (uPhase * 13.0 + seed)) * sin(TAU * (uPhase * 7.0 + seed * 1.7));
  float burst = 0.0;
  for (int j = 0; j < 3; j++) {
    float at = hash11(seed * 17.0 + float(j) * 5.3);
    float since = fract(uPhase - at) * 10.0;
    burst += exp(-since * 7.0) * (0.75 + 0.45 * sin(since * 70.0));
  }
  return mix(1.0, steady + burst * 0.9, uFlicker);
}

float glow(float d, float width) {
  float reach = d / (width * 3.5);
  return width / (d + width * 0.08) / (1.0 + reach * reach);
}

vec2 gDrift;
float gWidth;
float gCore;
float gPixel;

vec3 bolt(
  vec2 p,
  vec2 offset,
  float seed,
  float pinned,
  float front,
  float strength,
  float branches,
  float blink,
  float branchGain,
  vec2 range,
  float heat,
  int octaves
) {
  vec2 q = p * uSize + gDrift + offset;
  float pin = pinned > 0.5 ? fbm(gDrift + offset, octaves) * WARP : 0.0;
  float warp = warpField(q, p.x - pin, 1.3 * max(1.0, uGlow), octaves) - pin;
  float crackle = heat > 0.001 ? heat * 0.012 * gnoise(q * 9.0 + vec2(41.0, 7.0), PERIOD * 9.0) : 0.0;
  float x = p.x + warp + crackle;
  float d = length(vec2(x, max(front - p.y, 0.0)));
  float energy = glow(d, gWidth * (1.0 + heat * 0.6)) * strength;
  float core = (1.0 - smoothstep(gCore - gPixel, gCore + gPixel, d)) * min(strength, 1.6);
  float line = glow(d, gWidth * 0.55) * strength;

  for (int k = 0; k < 6; k++) {
    float order = float(k) + 0.5;
    if (order > branches + heat * 2.0) break;
    float h = seed * 31.0 + float(k) * 13.7;
    float start = mix(range.x, range.y, hash11(h));
    float span = mix(0.22, 0.7, hash11(h + 3.0));
    if (pinned > 0.5) span = min(span, max(start - 0.04, 0.06));
    float along = (start - p.y) / span;
    if (along <= 0.0 || along >= 1.0) continue;
    float side = hash11(h + 1.0) > 0.5 ? 1.0 : -1.0;
    float slope = mix(0.35, 1.15, hash11(h + 2.0));
    float offset = x - side * slope * (start - p.y);
    if (abs(offset) - 0.12 * along > gWidth * 13.0) continue;
    float gain = branchGain;
    if (blink > 0.5) {
      float window = fract(uPhase * 3.0 + hash11(h + 4.0));
      float shown = smoothstep(0.0, 0.03, window) * (1.0 - smoothstep(0.3, 0.42, window));
      gain *= max(shown, heat * 0.8);
      if (gain <= 0.001) continue;
      gain *= flicker(seed + order);
    }
    if (gain <= 0.001) continue;
    vec2 jq = q * 3.0 + vec2(order * 11.0, order * 5.0);
    float jag = (gnoise(jq, PERIOD * 3.0) * 0.12 + gnoise(jq * 3.0 + vec2(5.0, 9.0), PERIOD * 9.0) * 0.035) * along;
    float bd = abs(offset - jag);
    float taper = pow(1.0 - along, 1.6) * smoothstep(0.0, 0.2, along) * smoothstep(front, front + 0.08, p.y);
    energy += glow(bd, gWidth * 0.4) * taper * gain;
    line += glow(bd, gWidth * 0.2) * taper * gain;
    core += (1.0 - smoothstep(gCore * 0.6 - gPixel, gCore * 0.6 + gPixel, bd)) * taper * min(gain, 1.0) * 0.8;
  }
  return vec3(energy, core, line);
}

void main() {
  vec2 uv = (2.0 * gl_FragCoord.xy - uResolution) / uResolution.y;
  gPixel = 2.0 / uResolution.y;
  gDrift = vec2(PERIOD) * uPhase;
  gWidth = 0.07 * uGlow;
  gCore = 0.0032 * uThickness;
  float ca = cos(uAngle);
  float sa = sin(uAngle);
  mat2 turn = mat2(ca, -sa, sa, ca);
  vec2 local = turn * uv;
  vec2 pointer = turn * uPointer.xy;
  vec2 toPointer = uv - uPointer.xy;
  float heat = uPointer.z * exp(-dot(toPointer, toPointer) / 0.09);
  int octaves = uResolution.y > 1400.0 ? 8 : 7;

  float energy = 0.0;
  float core = 0.0;
  float line = 0.0;

  for (int b = 0; b < ${MAX_BOLTS}; b++) {
    if (b >= uBolts) break;
    float seed = float(b) * 7.13 + 0.37;
    float lane = uXOffset + (float(b) - 0.5 * float(uBolts - 1)) * uSpread;
    vec2 p = local - vec2(lane, 0.0);
    float near = exp(-pow(pointer.x - lane, 2.0) / 0.5);
    float lean = uPointer.z * uPointer.w * near * exp(-pow(p.y - pointer.y, 2.0) / 0.14);
    p.x -= lean * clamp(pointer.x - lane, -0.45, 0.45) * 0.55;
    float reveal = uIntro >= 1.0 ? 1.0 : smoothstep(0.0, 0.08, uv.y - (1.1 - 2.4 * uIntro));
    float strength = flicker(seed) * reveal * (1.0 + heat * 1.4) * (1.0 + uFlash);
    vec3 hit = bolt(
      p,
      vec2(float(b) * 3.0, float(b) * 5.0),
      seed,
      0.0,
      -1000.0,
      strength,
      uBranches * 6.0,
      1.0,
      reveal,
      vec2(-0.75, 0.9),
      heat,
      octaves
    );
    energy += hit.x;
    core += hit.y;
    line += hit.z;
  }

  for (int j = 0; j < ${MAX_STRIKES}; j++) {
    vec4 strike = uStrikes[j];
    if (strike.w <= 0.001) continue;
    vec4 info = uStrikeInfo[j];
    vec2 p = local - turn * strike.xy;
    if (p.y < strike.z - 1.6) continue;
    vec3 hit = bolt(
      p,
      vec2(info.x * 0.731, info.x * 1.377),
      info.x,
      1.0,
      strike.z,
      strike.w,
      uBranches * 6.0,
      0.0,
      strike.w,
      vec2(0.12, info.y),
      heat,
      octaves
    );
    energy += hit.x + info.z * strike.w * glow(length(p), gWidth * 0.5) * 0.12;
    core += hit.y;
    line += hit.z;
  }

  float e = energy * uIntensity * 0.6;
  float hot = clamp(core + smoothstep(6.0, 20.0, e) * 0.55, 0.0, 1.0);
  vec2 edge = min(gl_FragCoord.xy, uResolution - gl_FragCoord.xy) / (uResolution.y * max(uFade, 0.0001) * 0.5);
  float fade = uFade > 0.0 ? smoothstep(0.0, 1.0, edge.x) * smoothstep(0.0, 1.0, edge.y) : 1.0;

  vec3 rgb;
  float alpha;
  if (uLight > 0.5) {
    float stroke = smoothstep(1.0, 3.6, line * uIntensity);
    float halo = 1.0 - exp(-e * 0.35);
    vec3 ink = uColor * 0.82;
    alpha = clamp(stroke + halo * 0.15, 0.0, 1.0);
    rgb = mix(ink, vec3(1.0), hot * 0.85) * alpha;
  } else {
    vec3 lit = 1.0 - exp(-uColor * e * 0.9);
    rgb = mix(lit, vec3(1.0), hot);
    alpha = clamp(max(rgb.r, max(rgb.g, rgb.b)), 0.0, 1.0);
  }
  float keep = fade * uOpacity;
  outColor = vec4(rgb * keep, alpha * keep);
}
`;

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

  function compile(gl, type, src) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return sh;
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

  window.V04_DEMOS.lightning = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Lightning WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Lightning · Forked Arc</span>' +
              '<span class="v7-chip" data-chip-state>1 bolt · 50% forks</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">LIGHTNING SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-bolts>Bolts: 1</button>' +
          '<button type="button" class="v7-btn" data-branches>Branches: 50%</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>hover to bend the arc · click to strike · adapts to active Serum pack</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var boltsBtn = root.querySelector('[data-bolts]');
      var branchesBtn = root.querySelector('[data-branches]');
      var pauseBtn = root.querySelector('[data-pause]');
      var resetBtn = root.querySelector('[data-reset]');
      var chipState = root.querySelector('[data-chip-state]');
      var emit = typeof out === 'function' ? out : function () {};
      if (!box || !canvas) return function () {};

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
      } catch (e) { gl = null; }
      var linked = gl ? link(gl) : null;
      if (!gl || !linked) {
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Lightning native Blood component remains available via <code>serumui.components.lightning</code>.</div>';
        emit('lightning — WebGL2 fallback active');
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
      gl.bindVertexArray(null);

      var parse = makeColorProbe();
      var theme = { accent: [0.88, 0.14, 0.14], light: 0, sig: '' };

      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var accent = cs.getPropertyValue('--accent').trim() || '#e02424';
        var bg = cs.getPropertyValue('--bg').trim() || '#060607';
        var sig = accent + '|' + bg;
        if (sig === theme.sig) return false;
        theme.sig = sig;
        theme.accent = parse(accent, [0.88, 0.14, 0.14]);
        var bgRgb = parse(bg, [0.024, 0.024, 0.027]);
        var luma = 0.2126 * bgRgb[0] + 0.7152 * bgRgb[1] + 0.0722 * bgRgb[2];
        theme.light = luma > 0.55 ? 1 : 0;
        return true;
      }

      var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var s = {
        bolts: 1,
        spread: 0.6,
        branches: 0.5,
        xOffset: 0,
        angle: 0,
        size: 1,
        thickness: 1,
        glow: 1,
        intensity: 1,
        speed: 1,
        flicker: 0.6,
        mouseStrength: 1
      };
      var st = {
        clock: 0,
        phase: 0.21,
        paused: false,
        dirty: true,
        lost: false,
        visible: true,
        width: 1,
        height: 1
      };
      var pointer = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, presence: 0, inside: false };
      var strikes = [];
      for (var si = 0; si < MAX_STRIKES; si++) strikes.push({ x: 0, y: 0, born: -1, seed: 0, reach: 2 });
      var next = 0;
      var strikeData = new Float32Array(MAX_STRIKES * 4);
      var infoData = new Float32Array(MAX_STRIKES * 4);
      var raf = 0;
      var last = 0;
      var themeTimer = 0;

      function toUv(x, y) {
        return [(2 * x - st.width) / Math.max(1, st.height), (st.height - 2 * y) / Math.max(1, st.height)];
      }

      function updateChip() {
        if (chipState) {
          chipState.textContent = s.bolts + ' bolt' + (s.bolts > 1 ? 's' : '') + ' · ' + Math.round(s.branches * 100) + '% forks' + (st.paused ? ' · paused' : '');
        }
        if (boltsBtn) boltsBtn.textContent = 'Bolts: ' + s.bolts;
        if (branchesBtn) branchesBtn.textContent = 'Branches: ' + Math.round(s.branches * 100) + '%';
        if (pauseBtn) {
          pauseBtn.textContent = st.paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', st.paused);
        }
      }

      function draw() {
        if (st.lost) return;
        readTheme();
        var flash = 0;
        for (var j = 0; j < MAX_STRIKES; j++) {
          var strike = strikes[j];
          var age = strike.born < 0 ? -1 : st.clock - strike.born;
          var base = j * 4;
          if (age < 0 || age > LIFE) {
            strikeData[base] = 0; strikeData[base + 1] = 0; strikeData[base + 2] = 0; strikeData[base + 3] = 0;
            infoData[base] = 0; infoData[base + 1] = 0; infoData[base + 2] = 0; infoData[base + 3] = 0;
            continue;
          }
          var progress = Math.min(1, age / LEADER);
          var since = age - LEADER;
          var env = 0.45 + 0.35 * progress;
          if (since >= 0) {
            env = 1.8 * Math.exp(-since * 5.5) * (0.85 + 0.2 * Math.sin(since * 70));
            if (since > 0.17) env += Math.exp(-(since - 0.17) * 9);
            if (since > 0.33) env += 0.7 * Math.exp(-(since - 0.33) * 10);
            flash += 0.5 * Math.exp(-since * 9);
            if (since > 0.17) flash += 0.25 * Math.exp(-(since - 0.17) * 12);
          }
          env *= 1 - smootherstep((age - (LIFE - 0.4)) / 0.4);
          strikeData[base] = strike.x;
          strikeData[base + 1] = strike.y;
          strikeData[base + 2] = strike.reach * (1 - Math.pow(progress, 1.6));
          strikeData[base + 3] = env;
          infoData[base] = strike.seed;
          infoData[base + 1] = strike.reach;
          infoData[base + 2] = since >= 0 ? 1 : 0;
          infoData[base + 3] = 0;
        }
        var ptrUv = toUv(pointer.x, pointer.y);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(linked.program);
        gl.bindVertexArray(vao);
        gl.uniform2f(u.uResolution, canvas.width, canvas.height);
        gl.uniform1f(u.uPhase, st.phase);
        gl.uniform3f(u.uColor, theme.accent[0], theme.accent[1], theme.accent[2]);
        gl.uniform1f(u.uIntensity, s.intensity);
        gl.uniform1f(u.uSize, s.size);
        gl.uniform1f(u.uThickness, s.thickness);
        gl.uniform1f(u.uGlow, s.glow);
        gl.uniform1f(u.uFlicker, reduced ? 0 : s.flicker);
        gl.uniform1f(u.uBranches, s.branches);
        gl.uniform1f(u.uXOffset, s.xOffset);
        gl.uniform1f(u.uAngle, (s.angle * Math.PI) / 180);
        gl.uniform1f(u.uSpread, s.spread);
        gl.uniform1i(u.uBolts, s.bolts);
        gl.uniform4f(u.uPointer, ptrUv[0], ptrUv[1], pointer.presence, s.mouseStrength);
        gl.uniform4fv(u.uStrikes, strikeData);
        gl.uniform4fv(u.uStrikeInfo, infoData);
        gl.uniform1f(u.uFlash, Math.min(1, flash));
        gl.uniform1f(u.uIntro, 1.0);
        gl.uniform1f(u.uLight, theme.light);
        gl.uniform1f(u.uFade, 0.0);
        gl.uniform1f(u.uOpacity, 1.0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindVertexArray(null);
      }

      function smootherstep(t) {
        var x = clamp(t, 0, 1);
        return x * x * x * (x * (x * 6 - 15) + 10);
      }

      function frame(now) {
        raf = 0;
        if (st.lost || !st.visible || document.hidden) return;
        var dt = last ? clamp((now - last) / 1000, 0.0005, 0.05) : 1 / 60;
        last = now;
        if (!st.paused && !reduced) {
          st.clock += dt;
          st.phase = (st.phase + (dt * Math.max(0, s.speed)) / 10) % 1;
          var steps = Math.max(1, Math.ceil(dt / (1 / 120)));
          var h = dt / steps;
          for (var n = 0; n < steps; n++) {
            pointer.vx += (120 * (pointer.tx - pointer.x) - 19 * pointer.vx) * h;
            pointer.vy += (120 * (pointer.ty - pointer.y) - 19 * pointer.vy) * h;
            pointer.x += pointer.vx * h;
            pointer.y += pointer.vy * h;
          }
          var goal = pointer.inside ? 1 : 0;
          pointer.presence += (goal - pointer.presence) * (1 - Math.exp(-dt / (goal > pointer.presence ? 0.3 : 0.55)));
          draw();
          st.dirty = false;
        } else if (st.dirty) {
          st.dirty = false;
          draw();
        }
        raf = requestAnimationFrame(frame);
      }

      function ensure() {
        if (!raf && !st.lost && st.visible && !document.hidden) {
          last = 0;
          raf = requestAnimationFrame(frame);
        }
      }

      function resize() {
        var w = Math.max(1, box.clientWidth);
        var h = Math.max(1, box.clientHeight);
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        st.width = w;
        st.height = h;
        canvas.width = Math.max(1, Math.round(w * dpr));
        canvas.height = Math.max(1, Math.round(h * dpr));
        draw();
      }

      function locate(e) {
        var r = box.getBoundingClientRect();
        var x = e.clientX - r.left;
        var y = e.clientY - r.top;
        return [x, y, x >= 0 && y >= 0 && x <= r.width && y <= r.height];
      }

      function onMove(e) {
        var loc = locate(e);
        var x = loc[0], y = loc[1], inside = loc[2];
        if (inside && !pointer.inside && pointer.presence < 0.02) {
          pointer.x = x;
          pointer.y = y;
          pointer.vx = 0;
          pointer.vy = 0;
        }
        pointer.tx = x;
        pointer.ty = y;
        pointer.inside = inside;
        if (!st.paused && !reduced) st.dirty = true;
      }
      function onLeave() {
        pointer.inside = false;
        if (!st.paused && !reduced) st.dirty = true;
      }
      function onDown(e) {
        if (reduced) return;
        var loc = locate(e);
        if (!loc[2]) return;
        var uv = toUv(loc[0], loc[1]);
        var radians = (s.angle * Math.PI) / 180;
        var sa = Math.sin(radians);
        var ca = Math.cos(radians);
        var top = (st.width / Math.max(1, st.height)) * Math.abs(sa) + Math.abs(ca);
        var strike = strikes[next];
        next = (next + 1) % MAX_STRIKES;
        strike.x = uv[0];
        strike.y = uv[1];
        strike.reach = top - (-sa * uv[0] + ca * uv[1]) + 0.2;
        strike.born = st.clock;
        strike.seed = Math.random() * 100;
        st.dirty = true;
        emit('lightning · strike at (' + uv[0].toFixed(2) + ', ' + uv[1].toFixed(2) + ') · ' + s.bolts + ' bolt' + (s.bolts > 1 ? 's' : ''));
      }
      function onBolts() {
        s.bolts = BOLT_STEPS[(BOLT_STEPS.indexOf(s.bolts) + 1) % BOLT_STEPS.length];
        updateChip();
        st.dirty = true;
        if (st.paused || reduced) draw();
        emit('lightning · ' + s.bolts + ' bolt' + (s.bolts > 1 ? 's' : '') + ' in the storm');
      }
      function onBranches() {
        s.branches = BRANCH_STEPS[(BRANCH_STEPS.indexOf(s.branches) + 1) % BRANCH_STEPS.length];
        updateChip();
        st.dirty = true;
        if (st.paused || reduced) draw();
        emit('lightning · forks at ' + Math.round(s.branches * 100) + '%');
      }
      function onPause() {
        st.paused = !st.paused;
        updateChip();
        st.dirty = true;
        last = 0;
        if (st.paused) draw();
        emit('lightning · ' + (st.paused ? 'paused' : 'running'));
      }
      function onReset() {
        s.bolts = 1; s.branches = 0.5; s.intensity = 1; s.speed = 1;
        st.clock = 0;
        st.phase = 0.21;
        st.paused = false;
        pointer.x = 0; pointer.y = 0; pointer.vx = 0; pointer.vy = 0; pointer.tx = 0; pointer.ty = 0; pointer.presence = 0; pointer.inside = false;
        for (var i = 0; i < MAX_STRIKES; i++) { strikes[i].born = -1; strikes[i].x = 0; strikes[i].y = 0; strikes[i].seed = 0; strikes[i].reach = 2; }
        next = 0;
        last = 0;
        updateChip();
        st.dirty = true;
        draw();
        emit('lightning · reset to a single bolt');
      }
      function onVisibility() { last = 0; st.dirty = true; ensure(); }
      function onLost(e) {
        e.preventDefault();
        st.lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
        emit('lightning · WebGL context lost');
      }

      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function () { resize(); }) : null;
      if (ro) ro.observe(box);
      else window.addEventListener('resize', resize);

      var io = typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(function (entries) {
            st.visible = entries.some(function (en) { return en.isIntersecting; });
            if (st.visible) { last = 0; st.dirty = true; ensure(); }
          })
        : null;
      if (io) io.observe(box);

      themeTimer = setInterval(function () {
        if (st.lost) return;
        if (readTheme() && (st.paused || reduced)) draw();
      }, 600);

      box.addEventListener('pointermove', onMove, { passive: true });
      box.addEventListener('pointerdown', onDown, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);
      document.addEventListener('visibilitychange', onVisibility);
      if (boltsBtn) boltsBtn.addEventListener('click', onBolts);
      if (branchesBtn) branchesBtn.addEventListener('click', onBranches);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      readTheme();
      updateChip();
      resize();
      raf = requestAnimationFrame(frame);
      emit('lightning · ready · hover to bend, click to strike');

      return function cleanup() {
        st.lost = true;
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
        if (boltsBtn) boltsBtn.removeEventListener('click', onBolts);
        if (branchesBtn) branchesBtn.removeEventListener('click', onBranches);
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

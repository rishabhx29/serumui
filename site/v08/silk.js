/* SerumUI — Round 08 WebGL2 demo: Silk
 * Adapted from React Bits (Silk) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var WAVE_LIFE = 1.6;
  var DEFAULT_LIGHT = [-0.55, 0.7];
  var LIGHT_TILT = Math.hypot(DEFAULT_LIGHT[0], DEFAULT_LIGHT[1]);

  // Reference defaults (Silk.jsx): speed 5, scale 1, noiseIntensity 1.5,
  // rotation 0, sheen 0.5, depth 0.5, glow 0.3, ripple 1, wave 1, variation 0,
  // interactionStrength 1, fade 0.
  var DEFAULTS = {
    speed: 5,
    scale: 1,
    noiseIntensity: 1.5,
    rotation: 0,
    sheen: 0.5,
    depth: 0.5,
    glow: 0.3,
    ripple: 1,
    wave: 1,
    variation: 0,
    interactionStrength: 1,
    fade: 0
  };

  var VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

  var SILK = `
uniform vec2 uView;
uniform float uScale;
uniform float uRotation;
uniform float uTime;
uniform float uWave;
uniform float uRipple;
uniform float uFold;
uniform vec2 uShift;
uniform vec4 uPointer;
uniform vec2 uDrag;
uniform vec4 uWaves[4];

const float e = 2.71828182845904523536;

float noise(vec2 texCoord) {
  float G = e;
  vec2 r = (G * sin(G * texCoord));
  return fract(r.x * r.y * (1.0 + texCoord.x));
}

vec2 rotateUvs(vec2 uv, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  mat2 rot = mat2(c, -s, s, c);
  return rot * uv;
}

vec2 bend(vec2 uv) {
  vec2 aspect = vec2(uView.x / uView.y, 1.0);
  vec2 offset = (uv - uPointer.xy) * aspect;
  float touch = uPointer.z * exp(-dot(offset, offset) / (uPointer.w * uPointer.w));
  uv -= uDrag * touch;
  for (int i = 0; i < 4; i++) {
    vec4 wave = uWaves[i];
    if (wave.w <= 0.0) continue;
    vec2 q = (uv - wave.xy) * aspect;
    float dist = length(q);
    float front = dist - wave.z;
    float ring = exp(-front * front * 60.0) * wave.w;
    uv += q / max(dist, 0.0001) / aspect * ring * 0.034 * sin(front * 34.0);
  }
  return uv;
}

float silk(vec2 vUv) {
  vec2 uv = rotateUvs(vUv * uScale, uRotation);
  vec2 tex = uv * uScale + uShift;
  float tOffset = uTime;
  tex.y += 0.03 * uWave * sin(8.0 * tex.x - tOffset);
  return 0.6 + 0.4 * uFold * sin(5.0 * (tex.x + tex.y + cos(3.0 * tex.x + 5.0 * tex.y) + 0.02 * tOffset) + uRipple * sin(20.0 * (tex.x + tex.y - 0.1 * tOffset)));
}
`;

  var FIELD = `#version 300 es
precision highp float;
${SILK}
out vec4 outColor;

void main() {
  vec2 vUv = gl_FragCoord.xy / uView;
  float pattern = silk(bend(vUv));
  float n = clamp((pattern - 0.2) / 0.8, 0.0, 1.0);
  outColor = vec4(pow(n, 6.0), 0.0, 0.0, 1.0);
}`;

  var COMPOSITE = `#version 300 es
precision highp float;
${SILK}
uniform sampler2D uBloom;
uniform vec3 uColor;
uniform vec3 uSheenColor;
uniform float uNoiseIntensity;
uniform float uDepth;
uniform float uSheen;
uniform float uGlow;
uniform float uLightMode;
uniform vec3 uLight;
uniform vec2 uStep;
uniform float uPresence;
uniform float uFade;
out vec4 outColor;

float smootherstep01(float t) {
  t = clamp(t, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

vec3 softClip(vec3 c) {
  vec3 over = max(c - 0.75, 0.0);
  return min(c, 0.75) + 0.25 * (1.0 - exp(-over * 4.0));
}

void main() {
  vec2 vUv = gl_FragCoord.xy / uView;
  vec2 coord = bend(vUv);
  float pattern = silk(coord);
  float rnd = noise(gl_FragCoord.xy);
  float n = clamp((pattern - 0.2) / 0.8, 0.0, 1.0);

  float gx = silk(coord + vec2(uStep.x, 0.0)) - pattern;
  float gy = silk(coord + vec2(0.0, uStep.y)) - pattern;
  vec3 normal = normalize(vec3(-gx * 26.0, -gy * 26.0, 1.0));
  vec3 toLight = normalize(vec3(uLight.xy, 0.85));
  float relief = 1.0 + (dot(normal, toLight) - toLight.z) * 1.8 * uDepth;
  vec3 halfway = normalize(toLight + vec3(0.0, 0.0, 1.0));
  float gloss = pow(max(dot(normal, halfway), 0.0), 48.0) * smoothstep(0.25, 0.85, n);
  float crest = pow(n, 5.0);
  float shine = (gloss * 0.85 + crest * 0.4) * uSheen * (1.0 + uLight.z * 0.6);

  float bloom = 0.0;
  if (uGlow > 0.0) {
    bloom += textureLod(uBloom, vUv, 1.0).r * 0.35;
    bloom += textureLod(uBloom, vUv, 2.0).r * 0.3;
    bloom += textureLod(uBloom, vUv, 3.0).r * 0.2;
    bloom += textureLod(uBloom, vUv, 4.0).r * 0.15;
  }

  vec3 result;
  if (uLightMode > 0.5) {
    float fold = smoothstep(0.28, 0.9, pattern);
    float specular = smoothstep(0.72, 0.98, pattern);
    vec3 shadowColor = uColor * (0.72 - 0.12 * uDepth);
    vec3 bodyColor = min(uColor * 1.18, vec3(1.0));
    vec3 lightBase = mix(shadowColor, bodyColor, fold) * mix(1.0, relief, 0.6);
    lightBase = mix(lightBase, vec3(1.0), clamp(specular * 0.92 + shine * 0.22 + bloom * uGlow * 0.2, 0.0, 1.0));
    float fineNoise = noise(gl_FragCoord.xy * 0.63 + vec2(17.0, 41.0));
    float grainSignal = (rnd + fineNoise - 1.0);
    float grainStrength = clamp(uNoiseIntensity * 0.038, 0.0, 0.16);
    result = clamp(lightBase + grainSignal * grainStrength, 0.0, 1.0);
  } else {
    float grain = rnd / 15.0 * uNoiseIntensity;
    float floorValue = mix(0.2, 0.03, uDepth);
    float curve = uDepth > 0.0 ? pow(n, 1.0 + 1.4 * uDepth) : n;
    float shade = uDepth > 0.0 ? floorValue + (1.0 - floorValue) * curve : pattern;
    vec3 tone = mix(uColor, pow(uColor, vec3(1.45)), (1.0 - n) * uDepth);
    vec3 lit = tone * shade * relief - vec3(grain);
    vec3 tint = mix(uColor, uSheenColor, 0.8);
    vec3 extra = tint * (shine + bloom * uGlow * 0.55);
    float blend = clamp((uSheen + uGlow) * 4.0, 0.0, 1.0);
    result = mix(clamp(lit, 0.0, 1.0), clamp(softClip(lit + extra), 0.0, 1.0), blend);
  }

  float edge = uFade * 0.5;
  float mask = 1.0;
  if (edge > 0.0) {
    mask = smootherstep01(vUv.x / edge) * smootherstep01((1.0 - vUv.x) / edge);
    mask *= smootherstep01(vUv.y / edge) * smootherstep01((1.0 - vUv.y) / edge);
  }
  float alpha = uPresence * mask;
  outColor = vec4(result * alpha, alpha);
}`;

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
    var vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    var fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
    var program = gl.createProgram();
    if (!vertex || !fragment || !program) {
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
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
      } catch (e) { return fallback; }
    };
  }

  function mixRgb(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function rgbCss(c) {
    return 'rgb(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ')';
  }

  window.V04_DEMOS.silk = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:grab">' +
            '<canvas data-canvas aria-label="Silk WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Silk · Satin Folds</span>' +
              '<span class="v7-chip" data-chip-state>Satin · depth 0.50 · glow on</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">SILK SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-depth>Depth: 0.50</button>' +
          '<button type="button" class="v7-btn" data-glow>Glow: On</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>hover to pull the satin toward your cursor · click to ripple the cloth · adapts to active Serum pack</div>' +
      '</div>';
    },

    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var depthBtn = root.querySelector('[data-depth]');
      var glowBtn = root.querySelector('[data-glow]');
      var pauseBtn = root.querySelector('[data-pause]');
      var resetBtn = root.querySelector('[data-reset]');
      var chipState = root.querySelector('[data-chip-state]');
      var emit = typeof out === 'function' ? out : function () {};

      if (!box || !canvas) return function () {};

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
      } catch (e) { gl = null; }
      var fieldProgram = gl ? link(gl, FIELD) : null;
      var compositeProgram = gl ? link(gl, COMPOSITE) : null;
      if (!gl || !fieldProgram || !compositeProgram) {
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Silk native Blood component remains available via <code>serumui.components.silk</code>.</div>';
        emit('silk · WebGL2 fallback active');
        if (gl && !gl.isContextLost()) {
          if (fieldProgram) gl.deleteProgram(fieldProgram.program);
          if (compositeProgram) gl.deleteProgram(compositeProgram.program);
        }
        return function () {};
      }

      var buffer = gl.createBuffer();
      var vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      var texture = gl.createTexture();
      var framebuffer = gl.createFramebuffer();
      var target = { width: 0, height: 0 };
      function sizeTarget(width, height) {
        if (target.width === width && target.height === height) return;
        target.width = width;
        target.height = height;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      }

      var parse = makeProbe();
      var palette = {
        sig: '',
        color: [0.91, 0.38, 0.36],
        sheenColor: [1, 1, 1],
        light: 0
      };
      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var accentCss = cs.getPropertyValue('--accent').trim() || '#e02424';
        var linkCss = cs.getPropertyValue('--link').trim() || '#93baed';
        var warnCss = cs.getPropertyValue('--warn').trim() || '#e0ae57';
        var textCss = cs.getPropertyValue('--text').trim() || '#dee2e7';
        var bgCss = cs.getPropertyValue('--bg').trim() || '#060607';
        var sig = accentCss + '|' + linkCss + '|' + warnCss + '|' + textCss + '|' + bgCss;
        if (sig === palette.sig) return;
        palette.sig = sig;
        var accent = parse(accentCss, [0.88, 0.24, 0.22]);
        var link = parse(linkCss, [0.58, 0.73, 0.93]);
        var warn = parse(warnCss, [0.88, 0.68, 0.34]);
        var text = parse(textCss, [0.87, 0.89, 0.91]);
        var bg = parse(bgCss, [0.06, 0.06, 0.08]);
        var luma = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2];
        palette.light = luma > 0.55 ? 1 : 0;
        palette.color = mixRgb(accent, link, 0.16);
        palette.sheenColor = mixRgb(text, warn, 0.2);
      }

      var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var settings = { depth: DEFAULTS.depth, glow: DEFAULTS.glow, paused: false };
      var depthIdx = 1;
      var DEPTH_STEPS = [0.25, 0.5, 0.85];
      var view = { width: 1, height: 1, ratio: 1 };
      var pointer = { x: 0, y: 0, inside: false };
      var waves = [];
      var waveData = new Float32Array(16);
      var state = {
        flow: 0,
        intro: 1,
        touch: 0,
        x: 0,
        y: 0,
        dragX: 0,
        dragY: 0,
        lightX: DEFAULT_LIGHT[0],
        lightY: DEFAULT_LIGHT[1],
        visible: true,
        lost: false
      };
      var raf = 0;
      var last = 0;
      var cleaned = false;
      var themeTimer = 0;

      function updateChip() {
        if (chipState) chipState.textContent = 'Satin · depth ' + settings.depth.toFixed(2) + ' · glow ' + (settings.glow > 0 ? 'on' : 'off') + (settings.paused ? ' · paused' : '');
        if (depthBtn) depthBtn.textContent = 'Depth: ' + settings.depth.toFixed(2);
        if (glowBtn) {
          glowBtn.textContent = 'Glow: ' + (settings.glow > 0 ? 'On' : 'Off');
          glowBtn.classList.toggle('on', settings.glow > 0);
        }
        if (pauseBtn) {
          pauseBtn.textContent = settings.paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', settings.paused);
        }
      }

      function setShared(uniforms, width, height, unfold) {
        gl.uniform2f(uniforms.uView, width, height);
        gl.uniform1f(uniforms.uScale, DEFAULTS.scale);
        gl.uniform1f(uniforms.uRotation, DEFAULTS.rotation);
        gl.uniform1f(uniforms.uTime, state.flow);
        gl.uniform1f(uniforms.uWave, DEFAULTS.wave);
        gl.uniform1f(uniforms.uRipple, DEFAULTS.ripple);
        gl.uniform1f(uniforms.uFold, 0.25 + 0.75 * unfold);
        gl.uniform2f(uniforms.uShift, 0, 0);
        gl.uniform4f(uniforms.uPointer, state.x / view.width, 1 - state.y / view.height, state.touch * DEFAULTS.interactionStrength, 0.32);
        gl.uniform2f(uniforms.uDrag, state.dragX, state.dragY);
        gl.uniform4fv(uniforms.uWaves, waveData);
      }

      function render() {
        if (state.lost) return;
        readTheme();
        var unfold = 1;
        var presence = 1;
        gl.bindVertexArray(vao);

        waveData.fill(0);
        waves.slice(-4).forEach(function (item, index) {
          waveData.set([item.x, item.y, item.age * 0.6, Math.exp(-item.age / (WAVE_LIFE * 0.45))], index * 4);
        });

        if (settings.glow > 0) {
          sizeTarget(Math.max(1, Math.round(canvas.width / 4)), Math.max(1, Math.round(canvas.height / 4)));
          gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
          gl.viewport(0, 0, target.width, target.height);
          gl.useProgram(fieldProgram.program);
          setShared(fieldProgram.uniforms, target.width, target.height, unfold);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.generateMipmap(gl.TEXTURE_2D);
        }

        var c = compositeProgram.uniforms;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(compositeProgram.program);
        setShared(c, canvas.width, canvas.height, unfold);
        gl.uniform3f(c.uColor, palette.color[0], palette.color[1], palette.color[2]);
        gl.uniform3f(c.uSheenColor, palette.sheenColor[0], palette.sheenColor[1], palette.sheenColor[2]);
        gl.uniform1f(c.uNoiseIntensity, DEFAULTS.noiseIntensity);
        gl.uniform1f(c.uDepth, settings.depth);
        gl.uniform1f(c.uSheen, DEFAULTS.sheen);
        gl.uniform1f(c.uGlow, settings.glow);
        gl.uniform1f(c.uLightMode, palette.light);
        gl.uniform3f(c.uLight, state.lightX, state.lightY, state.touch * DEFAULTS.interactionStrength);
        gl.uniform2f(c.uStep, view.ratio / canvas.width, view.ratio / canvas.height);
        gl.uniform1f(c.uPresence, presence);
        gl.uniform1f(c.uFade, DEFAULTS.fade);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(c.uBloom, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function frame(now) {
        raf = 0;
        if (state.lost || !state.visible || document.hidden) return;
        if (settings.paused) { last = 0; return; }
        var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
        last = now;
        var flowing = !settings.paused && !reduced && DEFAULTS.speed !== 0;
        if (flowing) state.flow += dt * 0.1 * DEFAULTS.speed;

        var engaged = pointer.inside && !reduced;
        if (engaged && state.touch < 0.01) {
          state.x = pointer.x;
          state.y = pointer.y;
        }
        var follow = 1 - Math.exp(-dt * 10);
        var prevX = state.x;
        var prevY = state.y;
        state.x += (pointer.x - state.x) * follow;
        state.y += (pointer.y - state.y) * follow;
        var velX = (state.x - prevX) / Math.max(dt, 0.001) / view.height;
        var velY = (state.y - prevY) / Math.max(dt, 0.001) / view.height;
        var dragBlend = 1 - Math.exp(-dt * 4);
        state.dragX += (clamp(velX * 0.03, -0.06, 0.06) - state.dragX) * dragBlend;
        state.dragY += (clamp(-velY * 0.03, -0.06, 0.06) - state.dragY) * dragBlend;
        state.touch += ((engaged ? 1 : 0) - state.touch) * (1 - Math.exp(-dt * (engaged ? 3.5 : 1.4)));

        var lightGoalX = DEFAULT_LIGHT[0];
        var lightGoalY = DEFAULT_LIGHT[1];
        if (engaged) {
          var aimX = (pointer.x / view.width - 0.5) * (view.width / view.height);
          var aimY = 0.5 - pointer.y / view.height;
          var reach = Math.hypot(aimX, aimY);
          if (reach > 0.04) {
            lightGoalX = (aimX / reach) * LIGHT_TILT;
            lightGoalY = (aimY / reach) * LIGHT_TILT;
          } else {
            lightGoalX = state.lightX;
            lightGoalY = state.lightY;
          }
        }
        var lightFollow = 1 - Math.exp(-dt * 3);
        state.lightX += (lightGoalX - state.lightX) * lightFollow;
        state.lightY += (lightGoalY - state.lightY) * lightFollow;

        for (var i = waves.length - 1; i >= 0; i--) {
          waves[i].age += dt;
          if (waves[i].age > WAVE_LIFE * 2.5) waves.splice(i, 1);
        }

        render();

        var settling =
          waves.length > 0 ||
          Math.abs((engaged ? 1 : 0) - state.touch) > 0.002 ||
          Math.abs(state.dragX) + Math.abs(state.dragY) > 0.0002 ||
          Math.abs(pointer.x - state.x) + Math.abs(pointer.y - state.y) > 0.3 ||
          Math.abs(lightGoalX - state.lightX) + Math.abs(lightGoalY - state.lightY) > 0.001;
        if (flowing || settling) raf = requestAnimationFrame(frame);
        else last = 0;
      }

      function wake() {
        if (raf || state.lost || !state.visible || document.hidden) return;
        if (!last) last = 0;
        raf = requestAnimationFrame(frame);
      }

      function resize() {
        var width = Math.max(1, box.clientWidth);
        var height = Math.max(1, box.clientHeight);
        var ratio = Math.min(window.devicePixelRatio || 1, 2);
        view.width = width;
        view.height = height;
        view.ratio = ratio;
        canvas.width = Math.max(1, Math.round(width * ratio));
        canvas.height = Math.max(1, Math.round(height * ratio));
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
        var p = locate(e);
        pointer.x = p.x;
        pointer.y = p.y;
        pointer.inside = p.inside;
        if (settings.paused) wake();
        else wake();
      }
      function onDown(e) {
        var p = locate(e);
        if (!p.inside) return;
        pointer.x = p.x; pointer.y = p.y; pointer.inside = true;
        if (reduced) {
          emit('silk · click ripple suppressed (reduced motion)');
          return;
        }
        waves.push({ x: p.x / view.width, y: 1 - p.y / view.height, age: 0 });
        if (waves.length > 4) waves.shift();
        emit('silk · satin ripple at ' + (p.x / view.width).toFixed(2) + ', ' + (1 - p.y / view.height).toFixed(2));
        wake();
      }
      function onLeave() {
        pointer.inside = false;
        wake();
      }
      function onDepth() {
        depthIdx = (depthIdx + 1) % DEPTH_STEPS.length;
        settings.depth = DEPTH_STEPS[depthIdx];
        updateChip();
        emit('silk · fold depth ' + settings.depth.toFixed(2));
        render();
        wake();
      }
      function onGlow() {
        settings.glow = settings.glow > 0 ? 0 : DEFAULTS.glow;
        updateChip();
        emit('silk · bloom ' + (settings.glow > 0 ? 'on' : 'off'));
        render();
        wake();
      }
      function onPause() {
        settings.paused = !settings.paused;
        updateChip();
        emit('silk · ' + (settings.paused ? 'paused' : 'running'));
        if (settings.paused) render();
        else { last = 0; wake(); }
      }
      function onReset() {
        settings.depth = DEFAULTS.depth;
        settings.glow = DEFAULTS.glow;
        settings.paused = false;
        depthIdx = 1;
        state.flow = 0;
        state.intro = 1;
        state.touch = 0;
        state.x = 0;
        state.y = 0;
        state.dragX = 0;
        state.dragY = 0;
        state.lightX = DEFAULT_LIGHT[0];
        state.lightY = DEFAULT_LIGHT[1];
        waves.length = 0;
        pointer.x = 0; pointer.y = 0; pointer.inside = false;
        last = 0;
        updateChip();
        render();
        if (!reduced) wake();
        emit('silk · reset to defaults');
      }
      function onVisibility() { last = 0; if (!settings.paused && !reduced) wake(); }
      function onLost(e) {
        e.preventDefault();
        state.lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
        emit('silk · WebGL context lost');
      }

      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
      if (ro) ro.observe(box);
      else window.addEventListener('resize', resize);

      var io = typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(function (entries) {
            state.visible = entries.some(function (en) { return en.isIntersecting; });
            if (state.visible) { last = 0; if (!settings.paused && !reduced) wake(); }
          })
        : null;
      if (io) io.observe(box);

      var mo = typeof MutationObserver === 'function'
        ? new MutationObserver(function () { render(); })
        : null;
      if (mo) {
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'class', 'style'] });
        if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'class', 'style'] });
      }
      themeTimer = setInterval(function () {
        var prev = palette.sig;
        readTheme();
        if (palette.sig !== prev) render();
      }, 600);

      box.addEventListener('pointermove', onMove, { passive: true });
      box.addEventListener('pointerdown', onDown, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);
      document.addEventListener('visibilitychange', onVisibility);
      if (depthBtn) depthBtn.addEventListener('click', onDepth);
      if (glowBtn) glowBtn.addEventListener('click', onGlow);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      updateChip();
      readTheme();
      resize();
      if (!settings.paused && !reduced) wake();
      emit('silk · ready · hover to pull the satin, click to ripple');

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
        if (depthBtn) depthBtn.removeEventListener('click', onDepth);
        if (glowBtn) glowBtn.removeEventListener('click', onGlow);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          gl.deleteTexture(texture);
          gl.deleteFramebuffer(framebuffer);
          gl.deleteProgram(fieldProgram.program);
          gl.deleteProgram(compositeProgram.program);
          gl.deleteBuffer(buffer);
          gl.deleteVertexArray(vao);
        }
      };
    }
  };
})();

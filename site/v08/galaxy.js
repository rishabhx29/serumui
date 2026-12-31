/* SerumUI — Round 08 WebGL2 demo: Galaxy
 * Adapted from React Bits (Galaxy) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var MAX_LAYERS = 8;
  var MAX_COLORS = 4;
  var LAYER_OPTIONS = [4, 6, 8, 2];
  var DENSITY_OPTIONS = [1, 1.4, 0.7];

  var VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

  var FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uFocal;
uniform vec2 uRotation;
uniform float uGloss;
uniform float uDepth;
uniform float uDensity;
uniform float uHueShift;
uniform float uSpeed;
uniform vec2 uMouse;
uniform float uStarGlow;
uniform float uFlareGain;
uniform float uSquash;
uniform float uSaturation;
uniform float uMouseRepulsion;
uniform float uTwinkleIntensity;
uniform float uRotationAngle;
uniform float uRepulsionStrength;
uniform float uMouseActiveFactor;
uniform float uAutoCenterRepulsion;
uniform int uLayers;
uniform vec3 uColors[4];
uniform int uColorCount;
uniform float uWarp;
uniform float uReveal;
uniform float uMode;
uniform vec3 uBackground;
uniform float uOpacity;
out vec4 outColor;

#define STAR_COLOR_CUTOFF 0.2
#define MAT45 mat2(0.7071, -0.7071, 0.7071, 0.7071)
#define PERIOD 3.0

float Hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float tri(float x) {
  return abs(fract(x) * 2.0 - 1.0);
}

float tris(float x) {
  float t = fract(x);
  return 1.0 - smoothstep(0.0, 1.0, abs(2.0 * t - 1.0));
}

float trisn(float x) {
  float t = fract(x);
  return 2.0 * (1.0 - smoothstep(0.0, 1.0, abs(2.0 * t - 1.0))) - 1.0;
}

vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

float Star(vec2 uv, float flare, vec2 radial, float invReach) {
#ifdef WARP
  float along = dot(uv, radial);
  float d = sqrt(max(dot(uv, uv) - uSquash * along * along, 0.0));
#else
  float d = length(uv);
#endif
  float m = uStarGlow / d;
  float rays = smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0));
  m += rays * flare * uFlareGain;
  uv *= MAT45;
  rays = smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0));
  m += rays * 0.3 * flare * uFlareGain;
  m *= smoothstep(1.0, 0.2, d * invReach);
#ifdef WARP
  m *= mix(1.0, smoothstep(1.0, 0.55, length(uv) * invReach), min(uWarp * 4.0, 1.0));
#endif
  return m;
}

vec3 StarLayer(vec2 uv, vec2 radial, vec2 repelAt, float pushCells, float spread) {
  vec3 col = vec3(0.0);
  vec2 gv = fract(uv) - 0.5;
  vec2 id = floor(uv);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 offset = vec2(float(x), float(y));
      vec2 si = id + offset;
      float seed = Hash21(si);
      float size = fract(seed * 345.32);
      float glossLocal = tri(uGloss / (PERIOD * seed + 1.0));
      float flareSize = smoothstep(0.9, 1.0, size) * glossLocal;

#ifdef PALETTE
      float pick = Hash21(si + 7.0) * float(uColorCount);
      vec3 base = uColors[int(min(floor(pick), float(uColorCount - 1)))];
#else
      float red = smoothstep(STAR_COLOR_CUTOFF, 1.0, Hash21(si + 1.0)) + STAR_COLOR_CUTOFF;
      float blu = smoothstep(STAR_COLOR_CUTOFF, 1.0, Hash21(si + 3.0)) + STAR_COLOR_CUTOFF;
      float grn = min(red, blu) * seed;
      vec3 base = vec3(red, grn, blu);
      float hue = atan(base.g - base.r, base.b - base.r) / (2.0 * 3.14159) + 0.5;
      hue = fract(hue + uHueShift / 360.0);
      float sat = length(base - vec3(dot(base, vec3(0.299, 0.587, 0.114)))) * uSaturation;
      float val = max(max(base.r, base.g), base.b);
      base = hsv2rgb(vec3(hue, sat, val));
#endif

      vec2 pad = vec2(tris(seed * 34.0 + uTime * uSpeed / 10.0), tris(seed * 38.0 + uTime * uSpeed / 30.0)) - 0.5;
      vec2 shift = vec2(0.0);
      float invReach = 1.0;
#ifdef REPEL
      vec2 away = si + 0.5 + pad - repelAt;
      float dist = length(away);
      float q = dist * spread;
      float cells = pushCells * exp(-q * q);
      float moved = cells * inversesqrt(1.0 + cells * cells * 2.78);
      shift = away * (moved / max(dist, 0.0001));
      invReach = 1.0 / (1.0 - moved);
#endif
      float star = Star(gv - offset - pad - shift, flareSize, radial, invReach);
      float twinkle = trisn(uTime * uSpeed + seed * 6.2831) * 0.5 + 1.0;
      twinkle = mix(1.0, twinkle, uTwinkleIntensity);
      col += star * twinkle * size * base;
    }
  }
  return col;
}

void main() {
  vec2 focalPx = uFocal * uResolution;
  vec2 uv = (gl_FragCoord.xy - focalPx) / uResolution.y;
  vec2 mouseNorm = uMouse - vec2(0.5);

  vec2 repelAt = vec2(0.0);
  float strength = 0.0;
  float push = 0.0;
  if (uAutoCenterRepulsion > 0.0) {
    strength = uAutoCenterRepulsion;
    push = strength * 0.05;
  } else if (uMouseRepulsion > 0.5) {
    repelAt = (uMouse * uResolution - focalPx) / uResolution.y;
    strength = max(uRepulsionStrength, 0.0);
    push = strength * 0.05 * uMouseActiveFactor;
  } else {
    uv += mouseNorm * 0.1 * uMouseActiveFactor;
  }
  float radius = 0.16 + 0.04 * strength;

  vec2 radial = length(uv) > 0.0001 ? normalize(uv) : vec2(1.0, 0.0);
  float angle = uRotationAngle;
  uv = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * uv;
  uv = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x) * uv;
  radial = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * radial;
  radial = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x) * radial;
  repelAt = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * repelAt;
  repelAt = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x) * repelAt;

  vec3 col = vec3(0.0);
  float layers = float(uLayers);
  for (int k = 0; k < 8; k++) {
    if (k >= uLayers) break;
    float i = float(k) / layers;
    float depth = fract(i + uDepth);
    float scale = mix(20.0 * uDensity, 0.5 * uDensity, depth);
    float fade = depth * smoothstep(1.0, 0.9, depth);
    vec2 offset = vec2(i * 453.32);
    col += StarLayer(uv * scale + offset, radial, repelAt * scale + offset, push * scale, 1.0 / (scale * radius)) * fade;
  }
  col *= uReveal;

  if (uMode > 1.5) {
    vec3 lit = col * smoothstep(0.0, 0.3, length(col));
    float energy = max(max(lit.r, lit.g), lit.b);
    vec3 tint = lit / max(energy, 0.0001);
    vec3 ink = tint * (0.16 / max(dot(tint, vec3(0.2126, 0.7152, 0.0722)), 0.16));
    float coverage = pow(min(energy * 1.3, 1.0), 1.3) * 0.92 * uOpacity;
    outColor = uMode > 2.5 ? vec4(ink * coverage, coverage) : vec4(mix(uBackground, ink, coverage), 1.0);
  } else if (uMode > 0.5) {
    float alpha = min(smoothstep(0.0, 0.3, length(col)), 1.0) * uOpacity;
    outColor = vec4(col * alpha, alpha);
  } else {
    outColor = vec4(mix(uBackground, col, uOpacity), 1.0);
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

  function compile(gl, type, src) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return sh;
    if (typeof console !== 'undefined' && console.error) {
      console.error('SerumUI galaxy shader:', gl.getShaderInfoLog(sh));
    }
    gl.deleteShader(sh);
    return null;
  }

  function link(gl, palette, repel, warp) {
    var defines = (palette ? '#define PALETTE\n' : '') + (repel ? '#define REPEL\n' : '') + (warp ? '#define WARP\n' : '');
    var src = FRAGMENT.replace('#version 300 es\n', '#version 300 es\n' + defines);
    var vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    var fs = compile(gl, gl.FRAGMENT_SHADER, src);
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
        console.error('SerumUI galaxy program:', gl.getProgramInfoLog(prog));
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

  window.V04_DEMOS.galaxy = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Galaxy WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Galaxy · Warp Starfield</span>' +
              '<span class="v7-chip" data-chip-state>4 layers</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">GALAXY SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-layers>Layers: 4</button>' +
          '<button type="button" class="v7-btn" data-density>Density: 1.0x</button>' +
          '<button type="button" class="v7-btn" data-warp>Warp: On</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>hover to bend stars toward the cursor · click to jump to warp · adapts to active Serum pack</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var layersBtn = root.querySelector('[data-layers]');
      var densityBtn = root.querySelector('[data-density]');
      var warpBtn = root.querySelector('[data-warp]');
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

      var programs = {};
      var linked = gl ? link(gl, true, false, false) : null;
      if (!gl || !linked) {
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Galaxy native Blood component remains available via <code>serumui.components.galaxy</code>.</div>';
        emit('galaxy — WebGL2 fallback active');
        return function () {};
      }
      programs['100'] = linked;

      function variant(repel, warp) {
        var key = (repel ? '1' : '0') + (warp ? '1' : '0');
        if (!(key in programs)) programs[key] = link(gl, true, repel, warp);
        return programs[key] || null;
      }

      var buffer = gl.createBuffer();
      var vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      var parse = makeColorProbe();
      var colors = new Float32Array(MAX_COLORS * 3);
      var theme = { sig: '', bg: [0.02, 0.02, 0.03], light: 0 };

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
        // Four star tints from the active pack: accent, accent->warn, warn, link.
        var stops = [accRgb, mixRgb(accRgb, wrnRgb, 0.58), wrnRgb, lnkRgb];
        for (var i = 0; i < MAX_COLORS; i++) {
          colors[i * 3] = stops[i][0];
          colors[i * 3 + 1] = stops[i][1];
          colors[i * 3 + 2] = stops[i][2];
        }
      }

      var DEFAULT_LAYERS = LAYER_OPTIONS[0];
      var DEFAULT_DENSITY = DENSITY_OPTIONS[0];
      var settings = {
        focal: [0.5, 0.5],
        rotation: [1.0, 0.0],
        starSpeed: 0.5,
        density: DEFAULT_DENSITY,
        hueShift: 140,
        speed: 1.0,
        mouseInteraction: true,
        glowIntensity: 0.3,
        saturation: 0.0,
        mouseRepulsion: true,
        repulsionStrength: 2,
        twinkleIntensity: 0.3,
        rotationSpeed: 0.1,
        autoCenterRepulsion: 0,
        layers: DEFAULT_LAYERS,
        reverse: false,
        clickWarp: true,
        opacity: 1.0
      };
      var layerIdx = 0;
      var densityIdx = 0;

      var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var pointer = { x: 0.5, y: 0.5, inside: false };
      var state = {
        time: 0,
        gloss: 0,
        depth: 0,
        angle: 0,
        mx: 0.5,
        my: 0.5,
        active: 0,
        boost: 0,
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
          chipState.textContent = settings.layers + ' layers · ' + settings.density.toFixed(1) + 'x' + (settings.clickWarp ? '' : ' · warp off');
        }
        if (layersBtn) layersBtn.textContent = 'Layers: ' + settings.layers;
        if (densityBtn) densityBtn.textContent = 'Density: ' + settings.density.toFixed(1) + 'x';
        if (warpBtn) warpBtn.textContent = 'Warp: ' + (settings.clickWarp ? 'On' : 'Off');
        if (pauseBtn) {
          pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', state.paused);
        }
      }

      function render() {
        if (state.lost) return;
        readTheme();
        var s = settings;
        var base = programs['100'];
        if (!base) return;
        var repel = s.autoCenterRepulsion > 0 || (s.mouseRepulsion && s.repulsionStrength > 0 && state.active > 0);
        var warp = state.boost > 0;
        var prog = (repel || warp) ? (variant(repel, warp) || base) : base;
        var u = prog.uniforms;
        var w = canvas.width;
        var h = canvas.height;

        gl.viewport(0, 0, w, h);
        gl.useProgram(prog.program);
        gl.bindVertexArray(vao);
        gl.uniform1f(u.uTime, state.time);
        gl.uniform2f(u.uResolution, w, h);
        gl.uniform2f(u.uFocal, s.focal[0], s.focal[1]);
        gl.uniform2f(u.uRotation, s.rotation[0], s.rotation[1]);
        gl.uniform1f(u.uGloss, state.gloss);
        gl.uniform1f(u.uDepth, state.depth);
        gl.uniform1f(u.uDensity, s.density);
        gl.uniform1f(u.uHueShift, s.hueShift);
        gl.uniform1f(u.uSpeed, s.speed);
        gl.uniform2f(u.uMouse, state.mx, state.my);
        var stretch = 1 + state.boost * 5;
        gl.uniform1f(u.uStarGlow, (0.05 * s.glowIntensity) / Math.pow(stretch, 0.6));
        gl.uniform1f(u.uFlareGain, s.glowIntensity * 1.0);
        gl.uniform1f(u.uSquash, 1 - 1 / (stretch * stretch));
        gl.uniform1f(u.uSaturation, s.saturation);
        gl.uniform1f(u.uMouseRepulsion, s.mouseRepulsion ? 1 : 0);
        gl.uniform1f(u.uTwinkleIntensity, s.twinkleIntensity);
        gl.uniform1f(u.uRotationAngle, state.angle);
        gl.uniform1f(u.uRepulsionStrength, s.repulsionStrength);
        gl.uniform1f(u.uMouseActiveFactor, state.active);
        gl.uniform1f(u.uAutoCenterRepulsion, s.autoCenterRepulsion);
        gl.uniform1i(u.uLayers, s.layers);
        gl.uniform3fv(u.uColors, colors);
        gl.uniform1i(u.uColorCount, MAX_COLORS);
        gl.uniform1f(u.uWarp, state.boost);
        gl.uniform1f(u.uReveal, 1.0);
        gl.uniform1f(u.uMode, theme.light ? 3.0 : 1.0);
        gl.uniform3fv(u.uBackground, theme.bg);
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
        var flight = (settings.starSpeed / 10) * (settings.reverse ? -1 : 1);
        state.time += dt * motion;
        state.gloss += dt * flight * motion;
        state.depth += dt * flight * settings.speed * motion * (1 + state.boost * 14);
        state.angle += dt * settings.rotationSpeed * motion;
        state.boost *= Math.exp(-dt * 1.3);
        if (state.boost < 0.001) state.boost = 0;

        var follow = 1 - Math.exp(-dt / 0.325);
        var engaged = settings.mouseInteraction && pointer.inside && !reduced;
        if (engaged) {
          state.mx += (pointer.x - state.mx) * follow;
          state.my += (pointer.y - state.my) * follow;
        }
        var target = engaged ? 1 : 0;
        state.active += (target - state.active) * follow;
        if (Math.abs(target - state.active) < 0.001) state.active = target;

        render();
        var busy = motion > 0 || state.boost > 0 || state.active !== target ||
          (engaged && (Math.abs(pointer.x - state.mx) + Math.abs(pointer.y - state.my)) > 0.0005);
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

      function onMove(e) {
        var r = box.getBoundingClientRect();
        var x = e.clientX - r.left;
        var y = e.clientY - r.top;
        pointer.inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height;
        if (pointer.inside) {
          pointer.x = x / Math.max(1, r.width);
          pointer.y = 1 - y / Math.max(1, r.height);
        }
        if (state.paused) render();
        else wake();
      }

      function onDown(e) {
        onMove(e);
        if (!pointer.inside) return;
        if (!settings.clickWarp) {
          emit('galaxy · warp jump disabled');
          return;
        }
        if (reduced) {
          emit('galaxy · reduced motion — warp held steady');
          return;
        }
        state.boost = Math.min(1.6, state.boost + 1);
        emit('galaxy · warp jump · boost ' + state.boost.toFixed(2) + ' at x=' + pointer.x.toFixed(2) + ' y=' + pointer.y.toFixed(2));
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
        emit('galaxy · WebGL context lost');
      }

      function onLayers() {
        layerIdx = (layerIdx + 1) % LAYER_OPTIONS.length;
        settings.layers = LAYER_OPTIONS[layerIdx];
        updateChip();
        render();
        emit('galaxy · ' + settings.layers + ' star layers');
      }

      function onDensity() {
        densityIdx = (densityIdx + 1) % DENSITY_OPTIONS.length;
        settings.density = DENSITY_OPTIONS[densityIdx];
        updateChip();
        render();
        emit('galaxy · density ' + settings.density.toFixed(1) + 'x');
      }

      function onWarp() {
        settings.clickWarp = !settings.clickWarp;
        updateChip();
        emit('galaxy · click warp ' + (settings.clickWarp ? 'on' : 'off'));
      }

      function onPause() {
        state.paused = !state.paused;
        updateChip();
        emit('galaxy · ' + (state.paused ? 'paused' : 'running'));
        if (state.paused) render();
        else { last = 0; wake(); }
      }

      function onReset() {
        layerIdx = 0;
        densityIdx = 0;
        settings.layers = DEFAULT_LAYERS;
        settings.density = DEFAULT_DENSITY;
        settings.clickWarp = true;
        pointer.x = 0.5;
        pointer.y = 0.5;
        pointer.inside = false;
        state.time = 0;
        state.gloss = 0;
        state.depth = 0;
        state.angle = 0;
        state.mx = 0.5;
        state.my = 0.5;
        state.active = 0;
        state.boost = 0;
        state.reveal = 1;
        state.paused = false;
        last = 0;
        updateChip();
        render();
        wake();
        emit('galaxy · reset');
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
      if (layersBtn) layersBtn.addEventListener('click', onLayers);
      if (densityBtn) densityBtn.addEventListener('click', onDensity);
      if (warpBtn) warpBtn.addEventListener('click', onWarp);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      updateChip();
      resize();
      emit('galaxy · ready · hover to repel stars, click to warp');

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
        if (layersBtn) layersBtn.removeEventListener('click', onLayers);
        if (densityBtn) densityBtn.removeEventListener('click', onDensity);
        if (warpBtn) warpBtn.removeEventListener('click', onWarp);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          for (var k in programs) {
            if (programs[k] && programs[k].program) gl.deleteProgram(programs[k].program);
          }
          gl.deleteBuffer(buffer);
          gl.deleteVertexArray(vao);
        }
        programs = {};
      };
    }
  };
})();

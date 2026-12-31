/* SerumUI — Round 08 WebGL2 demo: Sliced Waves
 * Adapted from React Bits (SlicedWaves) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var BAR_VERTEX = `#version 300 es
in vec2 aCorner;
in vec4 aShape;
in vec4 aTop;
in vec4 aBottom;
uniform vec2 uView;
uniform float uAngle;
out vec2 vLocal;
out vec4 vShape;
out vec4 vTop;
out vec4 vBottom;
void main() {
  float halo = aShape.z + 5.0;
  float reachX = aShape.z + max(aTop.w * 2.5, halo * 2.0);
  float reachY = aShape.w + max(aTop.w * 2.5, halo * 2.0);
  vec2 local = aCorner * vec2(reachX, reachY);
  vLocal = local;
  vShape = aShape;
  vTop = aTop;
  vBottom = aBottom;
  float c = cos(uAngle);
  float s = sin(uAngle);
  vec2 p = aShape.xy + local - uView * 0.5;
  p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + uView * 0.5;
  gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);
}`;

  var BAR_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vLocal;
in vec4 vShape;
in vec4 vTop;
in vec4 vBottom;
uniform float uGlow;
uniform float uSlices;
uniform float uBase;
uniform float uHalfBar;
uniform float uScale;
out vec4 outColor;

float erfApprox(float x) {
  float a = x * x;
  float t = 1.0 - exp(-a * (1.2732395 + 0.147 * a) / (1.0 + 0.147 * a));
  return sign(x) * sqrt(max(t, 0.0));
}

float box(float d, float h, float s) {
  float k = 0.70710678 / max(s, 0.3);
  return 0.5 * (erfApprox((h - d) * k) + erfApprox((h + d) * k));
}

void main() {
  float blur = vTop.w;
  float body = box(vLocal.x, vShape.z, blur) * box(vLocal.y, vShape.w, blur * 1.15);
  float halo = vShape.z + 5.0;
  float glow = box(vLocal.x, vShape.z, halo) * box(vLocal.y, vShape.w, halo);
  float t = clamp(vLocal.y / max(vShape.w, 0.001) * 0.5 + 0.5, 0.0, 1.0);
  vec3 color = mix(vTop.rgb, vBottom.rgb, t);
  float v = clamp(vLocal.y / max(vShape.w, 0.001), -1.0, 1.0);
  float coreX = vLocal.x / max(vShape.z + blur * 0.5, 0.5);
  float core = exp(-coreX * coreX * 1.5);
  body *= (1.0 + 0.35 * core) * (1.0 - 0.35 * v * v * v * v);
  if (uSlices > 0.0) {
    float cell = vShape.z / max(uHalfBar, 0.00001) / uSlices;
    float y = (uBase - vShape.y - vLocal.y) / max(cell, 0.001);
    float f = 1.0 - abs(fract(y) - 0.5) * 2.0;
    float soft = clamp(blur / max(cell, 0.001) * 1.6, 0.04, 1.0);
    body *= smoothstep(0.28 - soft, 0.28 + soft, f);
  }
  vec3 tint = color * color / max(max(color.r, max(color.g, color.b)), 0.05);
  outColor = vec4((color * body + tint * uGlow * glow * 0.16) * vBottom.w * uScale, 1.0);
}`;

  var QUAD_VERTEX = `#version 300 es
in vec2 aCorner;
void main() {
  gl_Position = vec4(aCorner, 0.0, 1.0);
}`;

  var COMPOSITE = `#version 300 es
precision highp float;
uniform sampler2D uLight;
uniform vec2 uResolution;
uniform float uScale;
uniform float uExposure;
uniform float uGrain;
uniform float uTime;
uniform float uFade;
uniform float uOpacity;
uniform float uLightMode;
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
  vec3 hdr = texelFetch(uLight, ivec2(gl_FragCoord.xy), 0).rgb / uScale * uExposure;
  vec2 uv = gl_FragCoord.xy / uResolution;
  float edge = uFade * 0.5;
  float mask = smootherstep(edge, uv.x) * smootherstep(edge, 1.0 - uv.x) * smootherstep(edge, uv.y) * smootherstep(edge, 1.0 - uv.y);
  mask *= uOpacity;
  float grain = (hash(gl_FragCoord.xy + fract(uTime * 7.31) * 113.0) - 0.5) * uGrain;
  float peak = max(hdr.r, max(hdr.g, hdr.b));
  if (uLightMode > 0.5) {
    vec3 hue = hdr / max(peak, 0.0001);
    float tone = dot(hue, vec3(0.2126, 0.7152, 0.0722));
    vec3 color = pow(clamp(hue * min(1.0, 0.66 / max(tone, 0.001)), 0.0, 1.0), vec3(1.0 / 2.2));
    float alpha = clamp((1.0 - exp(-peak * 1.1)) * 0.85 * (1.0 + grain), 0.0, 1.0) * mask;
    outColor = vec4(color * alpha, alpha);
  } else {
    vec3 mapped = 1.0 - exp(-hdr);
    mapped = mix(mapped, vec3(1.0), smoothstep(1.1, 3.2, peak) * 0.75);
    float level = max(mapped.r, max(mapped.g, mapped.b));
    mapped = clamp(mapped + grain * (0.25 + level), 0.0, 1.0) * mask;
    outColor = vec4(mapped, max(mapped.r, max(mapped.g, mapped.b)));
  }
}`;

  var TAU = Math.PI * 2;
  var MAX_RIBBONS = 6;
  var FOCAL = 1.1;
  var DISTANCE = 2.6;
  var MAX_RENDER_DIM = 2560;
  var SLICE_STEPS = [0, 6, 12, 18];

  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
  function mix3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  function hash(n) {
    var v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  }

  function noise(x) {
    var i = Math.floor(x);
    var f = x - i;
    var u = f * f * (3 - 2 * f);
    return hash(i) * (1 - u) + hash(i + 1) * u;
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

  function link(gl, vertexSource, fragmentSource, attributes) {
    var vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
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
    attributes.forEach(function (name, index) { gl.bindAttribLocation(program, index, name); });
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
    gl.deleteProgram(program);
    return null;
  }

  function locateUniforms(gl, program, names) {
    var result = {};
    for (var i = 0; i < names.length; i++) result[names[i]] = gl.getUniformLocation(program, names[i]);
    return result;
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

  function buildTheme(parse) {
    var cs = getComputedStyle(document.documentElement);
    var accent = parse(cs.getPropertyValue('--accent'), [0.878, 0.141, 0.141]);
    var link = parse(cs.getPropertyValue('--link'), [0.576, 0.729, 0.929]);
    var warn = parse(cs.getPropertyValue('--warn'), [0.878, 0.682, 0.341]);
    var text = parse(cs.getPropertyValue('--text'), [0.953, 0.945, 0.929]);
    var bg = parse(cs.getPropertyValue('--bg'), [0.024, 0.024, 0.027]);
    var luma = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2];
    var light = luma > 0.55;
    var c1 = mix3(warn, text, 0.5);
    var c2 = accent;
    var c3 = mix3(link, accent, 0.08);
    return {
      palette: [c1, c2, c3],
      light: light,
      sig: bg.join(',') + '|' + accent.join(',') + '|' + link.join(',') + '|' + warn.join(',') + '|' + text.join(',')
    };
  }

  window.V04_DEMOS.sliced_waves = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Sliced Waves WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Sliced Waves · depth-of-field bars</span>' +
              '<span class="v7-chip" data-chip-state>FOCUS · 3 RIBBONS</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">SLICED WAVES SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-slices>Slices: Off</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>move across the bars to rack focus and lift them · click to report focus · adapts to active Serum pack</div>' +
      '</div>';
    },

    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var slicesBtn = root.querySelector('[data-slices]');
      var pauseBtn = root.querySelector('[data-pause]');
      var resetBtn = root.querySelector('[data-reset]');
      var chipState = root.querySelector('[data-chip-state]');
      var emit = typeof out === 'function' ? out : function () {};
      if (!box || !canvas) return function () {};

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
      } catch (e) { gl = null; }
      var floatTarget = false;
      var barProgram = null, compositeProgram = null;
      if (gl) {
        floatTarget = !!gl.getExtension('EXT_color_buffer_float');
        barProgram = link(gl, BAR_VERTEX, BAR_FRAGMENT, ['aCorner', 'aShape', 'aTop', 'aBottom']);
        compositeProgram = link(gl, QUAD_VERTEX, COMPOSITE, ['aCorner']);
      }
      if (!gl || !barProgram || !compositeProgram) {
        if (gl) {
          if (barProgram) gl.deleteProgram(barProgram);
          if (compositeProgram) gl.deleteProgram(compositeProgram);
        }
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Sliced Waves native Blood component remains available via <code>serumui.components.sliced_waves</code>.</div>';
        emit('sliced_waves — WebGL2 fallback active');
        return function () {};
      }

      var lightScale = floatTarget ? 1 : 0.25;
      var bar = locateUniforms(gl, barProgram, ['uView', 'uAngle', 'uGlow', 'uSlices', 'uBase', 'uHalfBar', 'uScale']);
      var composite = locateUniforms(gl, compositeProgram, ['uLight', 'uResolution', 'uScale', 'uExposure', 'uGrain', 'uTime', 'uFade', 'uOpacity', 'uLightMode']);

      var cornerBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var instanceBuffer = gl.createBuffer();
      var barVao = gl.createVertexArray();
      gl.bindVertexArray(barVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuffer);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
      for (var attribute = 1; attribute <= 3; attribute++) {
        gl.enableVertexAttribArray(attribute);
        gl.vertexAttribPointer(attribute, 4, gl.FLOAT, false, 48, (attribute - 1) * 16);
        gl.vertexAttribDivisor(attribute, 1);
      }
      var quadBuffer = gl.createBuffer();
      var quadVao = gl.createVertexArray();
      gl.bindVertexArray(quadVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);

      var lightTexture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, lightTexture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var framebuffer = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, null);

      var parse = makeColorProbe();
      var theme = buildTheme(parse);
      var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var linearCache = new Map();

      function defaults() {
        return {
          ribbons: 3, spacing: 28, barWidth: 0.5, ribbonHeight: 0.26, spread: 0.1, amplitude: 0.1,
          frequency: 1, speed: 1, perspective: 0.45, curve: 0.5, blur: 0.6, glow: 1, brightness: 1.25,
          position: 0.78, rotation: 0, slices: 0, grain: 0.08, mouseInteraction: true, fade: 0, opacity: 1
        };
      }

      var s = defaults();
      var instances = new Float32Array(0);
      var pointer = { x: 0, y: 0, inside: false };
      var state = {
        width: 1, height: 1, targetWidth: 0, targetHeight: 0, time: 0.85, intro: 1,
        focus: DISTANCE, focusVelocity: 0, lift: 0, liftX: 0
      };
      var paused = false;
      var raf = 0, last = 0, visible = true, alive = true, lost = false;

      function toLinear(rgb, key) {
        if (linearCache.has(key)) return linearCache.get(key);
        var out = [Math.pow(rgb[0], 2.2), Math.pow(rgb[1], 2.2), Math.pow(rgb[2], 2.2)];
        linearCache.set(key, out);
        return out;
      }

      function paletteFor(themeObj) {
        var keys = [themeObj.sig + ':c1', themeObj.sig + ':c2', themeObj.sig + ':c3'];
        var out = [];
        for (var i = 0; i < 3; i++) out.push(toLinear(themeObj.palette[i], keys[i]));
        return out;
      }

      function writePalette(palette, x, offset) {
        var n = palette.length;
        var f = ((x % n) + n) % n;
        var i = Math.floor(f);
        var m = f - i;
        m = m * m * (3 - 2 * m);
        var a = palette[i];
        var b = palette[(i + 1) % n];
        for (var c = 0; c < 3; c++) instances[offset + c] = a[c] + (b[c] - a[c]) * m;
      }

      function ensureTarget() {
        if (state.targetWidth === canvas.width && state.targetHeight === canvas.height) return;
        state.targetWidth = canvas.width;
        state.targetHeight = canvas.height;
        gl.bindTexture(gl.TEXTURE_2D, lightTexture);
        if (floatTarget) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, canvas.width, canvas.height, 0, gl.RGBA, gl.HALF_FLOAT, null);
        } else {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, lightTexture, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }

      function layout() {
        var w = state.width, h = state.height;
        var F = h * FOCAL;
        var centerScale = F / DISTANCE;
        var pitch = s.spacing / centerScale;
        var halfBar = pitch * s.barWidth * 0.5;
        var yaw = s.perspective * 0.66;
        var cosYaw = Math.cos(yaw);
        var sinYaw = Math.sin(yaw);
        var bend = s.curve * 0.6;
        var angle = (s.rotation * Math.PI) / 180;
        var span = Math.abs(Math.cos(angle)) * w * 0.5 + Math.abs(Math.sin(angle)) * h * 0.5;
        var reach = Math.ceil(((Math.max(w, h) / F) * DISTANCE * 2.4) / pitch);
        var bars = [];
        for (var i = -reach; i <= reach; i++) {
          var x = i * pitch;
          var local = bend * Math.sin(x * 0.9 + 0.8);
          var X = x * cosYaw - local * sinYaw;
          var Z = x * sinYaw + local * cosYaw + DISTANCE;
          if (Z < 0.45) continue;
          var scale = F / Z;
          var sx = w * 0.5 + X * scale;
          if (Math.abs(sx - w * 0.5) > span + halfBar * scale + 80) continue;
          bars.push({ i: i, x: x, Z: Z, sx: sx, scale: scale });
        }
        return { bars: bars, halfBar: halfBar, centerScale: centerScale };
      }

      function build(view, palette) {
        var w = state.width, h = state.height;
        var bars = view.bars, halfBar = view.halfBar, centerScale = view.centerScale;
        var t = state.time;
        var thickness = (s.ribbonHeight * h * 0.5) / centerScale;
        var separation = (s.spread * h) / centerScale;
        var amplitude = (s.amplitude * h) / centerScale;
        var frequency = 0.22 * s.frequency;
        var base = h * s.position;
        var focus = state.focus;
        var blurScale = s.blur * 16;
        var sweep = 1.6 + 0.04 * (s.ribbons - 1);
        var needed = bars.length * s.ribbons * 12;
        if (needed > instances.length) instances = new Float32Array(needed + 1200);
        var count = 0;
        for (var bi = 0; bi < bars.length; bi++) {
          var b = bars[bi];
          var hw = halfBar * b.scale;
          var across = b.sx / Math.max(w, 1);
          var lift = state.lift * Math.exp(-Math.pow((b.sx - state.liftX) / Math.max(w * 0.12, 60), 2));
          var blurPx = (0.5 + s.blur * 0.6 + blurScale * Math.abs(focus / b.Z - 1)) * (theme.light ? 0.55 : 1);
          for (var r = 0; r < s.ribbons; r++) {
            var offset = (r - (s.ribbons - 1) / 2) * separation;
            var wave =
              0.62 * Math.sin(TAU * frequency * b.x - t * 1.6 + r * 2.1) +
              0.38 * Math.sin(TAU * frequency * 1.9 * b.x + t * 2.25 + r * 1.3);
            var yc = offset + wave * amplitude;
            var swell = 0.5 + 0.5 * Math.sin(TAU * frequency * 0.7 * b.x + t * 1.1 + r * 2.7);
            var grow = clamp((state.intro * sweep - across - r * 0.04) / 0.6, 0, 1);
            var eased = grow * grow * (3 - 2 * grow);
            var th = thickness * (0.6 + 0.4 * swell) * eased;
            var hh = th * b.scale;
            if (hh < 0.4) continue;
            var tone = r * 1.15 + b.x * 0.3 + t * 0.12;
            var o = count * 12;
            instances[o] = b.sx;
            instances[o + 1] = base - yc * b.scale;
            instances[o + 2] = hw;
            instances[o + 3] = hh;
            writePalette(palette, tone - 0.22, o + 4);
            instances[o + 7] = blurPx;
            writePalette(palette, tone + 0.22, o + 8);
            instances[o + 11] =
              (0.75 + 0.25 * noise(b.i * 0.9 + r * 7.7 - t * 1.2)) * (1 + lift * 0.6) * (0.4 + 0.6 * eased);
            count++;
          }
        }
        return { count: count, halfBar: halfBar, base: base };
      }

      function syncTheme() {
        theme = buildTheme(parse);
      }

      function render(view) {
        if (lost || !alive) return;
        syncTheme();
        if (!view) view = layout();
        ensureTarget();
        var built = build(view, paletteFor(theme));
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (built.count > 0) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE);
          gl.useProgram(barProgram);
          gl.uniform2f(bar.uView, state.width, state.height);
          gl.uniform1f(bar.uAngle, (s.rotation * Math.PI) / 180);
          gl.uniform1f(bar.uGlow, theme.light ? s.glow * 0.4 : s.glow);
          gl.uniform1f(bar.uSlices, s.slices);
          gl.uniform1f(bar.uBase, built.base);
          gl.uniform1f(bar.uHalfBar, built.halfBar);
          gl.uniform1f(bar.uScale, lightScale);
          gl.bindVertexArray(barVao);
          gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
          gl.bufferData(gl.ARRAY_BUFFER, instances.subarray(0, built.count * 12), gl.DYNAMIC_DRAW);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, built.count);
          gl.disable(gl.BLEND);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(compositeProgram);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, lightTexture);
        gl.uniform1i(composite.uLight, 0);
        gl.uniform2f(composite.uResolution, canvas.width, canvas.height);
        gl.uniform1f(composite.uScale, lightScale);
        gl.uniform1f(composite.uExposure, 1.6 * s.brightness);
        gl.uniform1f(composite.uGrain, s.grain);
        gl.uniform1f(composite.uTime, state.time % 1000);
        gl.uniform1f(composite.uFade, 0);
        gl.uniform1f(composite.uOpacity, s.opacity);
        gl.uniform1f(composite.uLightMode, theme.light ? 1 : 0);
        gl.bindVertexArray(quadVao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindVertexArray(null);
      }

      function focusTarget(view, x) {
        var best = null;
        for (var i = 0; i < view.bars.length; i++) {
          var b = view.bars[i];
          if (!best || Math.abs(b.sx - x) < Math.abs(best.sx - x)) best = b;
        }
        return best ? best.Z : DISTANCE;
      }

      function resize() {
        if (!alive || lost) return;
        var width = Math.max(1, box.clientWidth);
        var height = Math.max(1, box.clientHeight);
        var base = Math.min(window.devicePixelRatio || 1, 2);
        var longest = Math.max(width, height) * base;
        var ratio = longest > MAX_RENDER_DIM ? (base * MAX_RENDER_DIM) / longest : base;
        state.width = width;
        state.height = height;
        var pw = Math.max(1, Math.round(width * ratio));
        var ph = Math.max(1, Math.round(height * ratio));
        if (canvas.width !== pw) canvas.width = pw;
        if (canvas.height !== ph) canvas.height = ph;
        render();
        wake();
      }

      function frame(now) {
        raf = 0;
        if (!alive || !visible || document.hidden || lost || paused) return;
        var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
        last = now;
        var moving = !reduce;
        if (moving) state.time += dt * s.speed;
        state.intro = 1;

        var engaged = s.mouseInteraction && pointer.inside && !reduce;
        var angle = (s.rotation * Math.PI) / 180;
        var localX =
          Math.cos(angle) * (pointer.x - state.width * 0.5) +
          Math.sin(angle) * (pointer.y - state.height * 0.5) +
          state.width * 0.5;
        var view = layout();
        var target = engaged ? focusTarget(view, localX) : DISTANCE;
        state.focusVelocity += (36 * (target - state.focus) - 11 * state.focusVelocity) * dt;
        state.focus += state.focusVelocity * dt;
        state.lift += ((engaged ? 1 : 0) - state.lift) * (1 - Math.exp(-dt / (engaged ? 0.25 : 0.6)));
        state.liftX += (localX - state.liftX) * (1 - Math.exp(-dt / 0.12));

        render(view);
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
        var loc = locate(event);
        pointer.x = loc.x;
        pointer.y = loc.y;
        pointer.inside = loc.inside;
        wake();
      }

      function onPointerDown(event) {
        if (event.button !== 0 && event.pointerType === 'mouse') return;
        var loc = locate(event);
        if (!loc.inside) return;
        pointer.x = loc.x;
        pointer.y = loc.y;
        pointer.inside = true;
        emit('sliced waves · focus z=' + state.focus.toFixed(2) + ' · ' + s.ribbons + ' ribbons');
        wake();
      }

      function onPointerLeave() {
        pointer.inside = false;
        wake();
      }

      function syncUI() {
        if (slicesBtn) {
          slicesBtn.textContent = 'Slices: ' + (s.slices > 0 ? String(s.slices) : 'Off');
          slicesBtn.classList.toggle('on', s.slices > 0);
        }
        if (pauseBtn) {
          pauseBtn.textContent = paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', paused);
        }
        if (chipState) chipState.textContent = (paused ? 'PAUSED' : 'FOCUS') + ' · ' + s.ribbons + ' RIBBONS' + (s.slices > 0 ? ' · ' + s.slices + ' SLICES' : '');
      }

      function onSlices() {
        var idx = SLICE_STEPS.indexOf(s.slices);
        s.slices = SLICE_STEPS[(idx + 1) % SLICE_STEPS.length];
        syncUI();
        render();
        emit('sliced waves · slices ' + (s.slices > 0 ? s.slices : 'off'));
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
        emit('sliced waves · ' + (paused ? 'paused' : 'running'));
      }

      function onReset() {
        s = defaults();
        paused = false;
        last = 0;
        state.time = 0.85; state.intro = 1;
        state.focus = DISTANCE; state.focusVelocity = 0; state.lift = 0; state.liftX = 0;
        pointer.x = 0; pointer.y = 0; pointer.inside = false;
        syncUI();
        render();
        wake();
        emit('sliced waves · reset');
      }

      function onVisibility() { last = 0; wake(); }

      function onLost(event) {
        event.preventDefault();
        lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
        emit('sliced waves · WebGL context lost');
      }

      function onThemeChange() {
        var next = buildTheme(parse);
        if (next.sig !== theme.sig && !paused) {
          theme = next;
          render();
        } else {
          theme = next;
        }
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
      if (slicesBtn) slicesBtn.addEventListener('click', onSlices);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      syncUI();
      resize();
      emit('sliced waves · live · hover to rack focus across the bars');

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
        if (slicesBtn) slicesBtn.removeEventListener('click', onSlices);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          gl.deleteFramebuffer(framebuffer);
          gl.deleteTexture(lightTexture);
          gl.deleteBuffer(cornerBuffer);
          gl.deleteBuffer(instanceBuffer);
          gl.deleteBuffer(quadBuffer);
          gl.deleteVertexArray(barVao);
          gl.deleteVertexArray(quadVao);
          gl.deleteProgram(barProgram);
          gl.deleteProgram(compositeProgram);
        }
      };
    }
  };
})();

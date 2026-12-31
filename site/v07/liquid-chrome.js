/* SerumUI — Liquid Chrome (WebGL2 port of React Bits LiquidChrome).
   Full-precision iterative cosine domain-warp chrome shader with 2D fluid
   ripple simulation, studio softbox reflections, Fresnel tint, and ACES
   tonemapping. Zero dependencies; themed dynamically from Serum CSS tokens. */
(function () {
  'use strict';

  window.V04_DEMOS = window.V04_DEMOS || {};

  var SIM_CELL = 4;
  var SIM_STEP = 1 / 120;
  var PIXEL_BUDGET = 2.0e6;

  var VERTEX = '#version 300 es\n' +
    'const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));\n' +
    'void main() {\n' +
    '  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);\n' +
    '}';

  var SIM = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform sampler2D uState;\n' +
    'uniform vec2 uSize;\n' +
    'uniform vec4 uStroke;\n' +
    'uniform vec2 uImpulse;\n' +
    'out vec4 fragColor;\n' +
    'float segment(vec2 p, vec2 a, vec2 b) {\n' +
    '  vec2 ab = b - a;\n' +
    '  float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);\n' +
    '  return length(p - a - ab * t);\n' +
    '}\n' +
    'void main() {\n' +
    '  vec2 texel = 1.0 / uSize;\n' +
    '  vec2 uv = gl_FragCoord.xy * texel;\n' +
    '  vec2 state = texture(uState, uv).rg;\n' +
    '  vec2 around =\n' +
    '    texture(uState, uv - vec2(texel.x, 0.0)).rg +\n' +
    '    texture(uState, uv + vec2(texel.x, 0.0)).rg +\n' +
    '    texture(uState, uv - vec2(0.0, texel.y)).rg +\n' +
    '    texture(uState, uv + vec2(0.0, texel.y)).rg -\n' +
    '    4.0 * state;\n' +
    '  float next = state.r + (state.r - state.g) * 0.982 + 0.3 * around.r + 0.08 * (around.r - around.g);\n' +
    '  next *= 0.998;\n' +
    '  if (uImpulse.x != 0.0) {\n' +
    '    float d = segment(gl_FragCoord.xy, uStroke.xy, uStroke.zw) / uImpulse.y;\n' +
    '    next += uImpulse.x * exp(-d * d);\n' +
    '  }\n' +
    '  fragColor = vec4(next, state.r, 0.0, 1.0);\n' +
    '}';

  var SLOPE = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform sampler2D uState;\n' +
    'uniform vec2 uSize;\n' +
    'out vec4 fragColor;\n' +
    'void main() {\n' +
    '  vec2 texel = 1.0 / uSize;\n' +
    '  vec2 uv = gl_FragCoord.xy * texel;\n' +
    '  float left = texture(uState, uv - vec2(texel.x, 0.0)).r;\n' +
    '  float right = texture(uState, uv + vec2(texel.x, 0.0)).r;\n' +
    '  float down = texture(uState, uv - vec2(0.0, texel.y)).r;\n' +
    '  float up = texture(uState, uv + vec2(0.0, texel.y)).r;\n' +
    '  fragColor = vec4((right - left) * 0.5, (up - down) * 0.5, 0.0, 1.0);\n' +
    '}';

  var CHROME = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform vec2 uResolution;\n' +
    'uniform float uUnit;\n' +
    'uniform float uTime;\n' +
    'uniform float uAmplitude;\n' +
    'uniform vec2 uFrequency;\n' +
    'uniform float uDetail;\n' +
    'uniform float uSharpness;\n' +
    'uniform float uDepth;\n' +
    'uniform float uPresence;\n' +
    'uniform vec3 uTint;\n' +
    'uniform vec2 uShift;\n' +
    'uniform float uRoughness;\n' +
    'uniform float uExposure;\n' +
    'uniform float uLight;\n' +
    'uniform sampler2D uSlope;\n' +
    'uniform vec2 uSlopeSize;\n' +
    'uniform float uRipple;\n' +
    'out vec4 fragColor;\n' +
    'vec2 slopeAt(vec2 uv) {\n' +
    '  vec2 st = uv * uSlopeSize - 0.5;\n' +
    '  vec2 i = floor(st);\n' +
    '  vec2 f = st - i;\n' +
    '  vec2 f2 = f * f;\n' +
    '  vec2 f3 = f2 * f;\n' +
    '  vec2 w0 = (-f3 + 3.0 * f2 - 3.0 * f + 1.0) / 6.0;\n' +
    '  vec2 w1 = (3.0 * f3 - 6.0 * f2 + 4.0) / 6.0;\n' +
    '  vec2 w2 = (-3.0 * f3 + 3.0 * f2 + 3.0 * f + 1.0) / 6.0;\n' +
    '  vec2 w3 = f3 / 6.0;\n' +
    '  vec2 g0 = w0 + w1;\n' +
    '  vec2 g1 = w2 + w3;\n' +
    '  vec2 h0 = (i - 0.5 + w1 / g0) / uSlopeSize;\n' +
    '  vec2 h1 = (i + 1.5 + w3 / g1) / uSlopeSize;\n' +
    '  vec2 a = texture(uSlope, vec2(h0.x, h0.y)).rg;\n' +
    '  vec2 b = texture(uSlope, vec2(h1.x, h0.y)).rg;\n' +
    '  vec2 c = texture(uSlope, vec2(h0.x, h1.y)).rg;\n' +
    '  vec2 d = texture(uSlope, vec2(h1.x, h1.y)).rg;\n' +
    '  return g0.y * (g0.x * a + g1.x * b) + g1.y * (g0.x * c + g1.x * d);\n' +
    '}\n' +
    'float lamp(vec2 p, vec2 center, vec2 size, float soft) {\n' +
    '  vec2 grown = size + soft;\n' +
    '  vec2 q = (p - center) / grown;\n' +
    '  q *= q;\n' +
    '  float d = sqrt(sqrt(dot(q, q)));\n' +
    '  float edge = soft / min(grown.x, grown.y);\n' +
    '  float shape = (1.0 - smoothstep(1.0 - edge, 1.0 + edge, d)) * (1.0 - 0.45 * d * d);\n' +
    '  return shape * size.x * size.y / (grown.x * grown.y);\n' +
    '}\n' +
    'vec3 studio(vec3 r, float blur) {\n' +
    '  vec2 p = r.xy / max(r.z + 1.0, 0.05);\n' +
    '  p += uShift * smoothstep(0.3, 1.0, length(p));\n' +
    '  float radius = length(p);\n' +
    '  float soft = 0.008 + blur;\n' +
    '  vec2 dir = p / max(radius, 1e-3);\n' +
    '  float key = lamp(p, vec2(-0.25, 0.42), vec2(0.3, 0.12), soft);\n' +
    '  float side = lamp(p, vec2(0.48, 0.12), vec2(0.06, 0.3), soft);\n' +
    '  float ground = lamp(p, vec2(-0.1, -0.55), vec2(0.45, 0.06), soft);\n' +
    '  float rise = smoothstep(-1.0, 1.0, dir.y);\n' +
    '  if (uLight > 0.5) {\n' +
    '    float edge = 0.008 + blur * 0.8;\n' +
    '    float lobe = smoothstep(0.15, 0.85, 0.5 + 0.5 * sin(atan(dir.y, dir.x) * 2.0 + 0.9));\n' +
    '    float tone = mix(2.4, 0.95, smoothstep(0.5 - edge, 1.0 + edge, radius));\n' +
    '    tone = mix(tone, 0.02, smoothstep(0.98 - edge, 1.12 + edge, radius));\n' +
    '    tone = mix(tone, mix(0.03, 0.3, lobe) * (0.8 + 0.4 * rise), smoothstep(1.15 - edge, 1.3 + edge, radius));\n' +
    '    float width = 0.035 + edge;\n' +
    '    tone += 2.4 * exp(-pow((radius - 1.4) / width, 2.0)) * min(1.0, 0.06 / width) * (0.6 + 0.4 * rise);\n' +
    '    return vec3(tone) * (1.0 - 0.5 * side) * (1.0 - 0.3 * ground) + 0.8 * key;\n' +
    '  }\n' +
    '  float width = 0.015 + soft * 2.0;\n' +
    '  float rim = exp(-abs(radius - 1.0) / width) * 0.031 / width * (0.8 + smoothstep(-0.5, 0.8, p.y));\n' +
    '  float band = 1.0 - 0.95 * smoothstep(1.04 - soft, 1.12 + soft, radius);\n' +
    '  float wall = smoothstep(1.25, 1.55, radius) * (0.6 + 0.4 * rise);\n' +
    '  float streak = smoothstep(0.2, 0.8, 0.5 + 0.5 * sin(atan(dir.y, dir.x) * 3.0 + 0.6));\n' +
    '  vec3 color = vec3(0.004, 0.004, 0.005) + 0.02 * smoothstep(-0.4, 0.6, p.y);\n' +
    '  color += vec3(1.0, 0.97, 0.94) * key * 4.0 + vec3(0.9, 0.95, 1.0) * side * 3.0 + ground * 1.2;\n' +
    '  color += vec3(1.0, 0.98, 0.95) * rim;\n' +
    '  color *= band;\n' +
    '  return color + vec3(mix(0.45, 1.8, streak)) * wall;\n' +
    '}\n' +
    'vec3 shade(vec2 slope, vec3 v, float blur, vec3 f0) {\n' +
    '  float steep = length(slope);\n' +
    '  slope *= 3.0 * tanh(steep / 3.0) / max(steep, 1e-6);\n' +
    '  vec3 n = normalize(vec3(-slope, 1.0));\n' +
    '  vec3 r = reflect(v, n);\n' +
    '  float facing = clamp(dot(n, -v), 0.0, 1.0);\n' +
    '  return studio(r, blur) * (f0 + (1.0 - f0) * pow(1.0 - facing, 5.0));\n' +
    '}\n' +
    'vec3 aces(vec3 x) {\n' +
    '  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);\n' +
    '}\n' +
    'void main() {\n' +
    '  vec2 frag = gl_FragCoord.xy;\n' +
    '  vec2 uv = (2.0 * frag - uResolution) / uUnit;\n' +
    '  vec2 p = uv;\n' +
    '  vec2 rowX = vec2(1.0, 0.0);\n' +
    '  vec2 rowY = vec2(0.0, 1.0);\n' +
    '  float amplitude = uAmplitude * uPresence;\n' +
    '  for (float i = 1.0; i < 9.0; i++) {\n' +
    '    if (i > uDetail) break;\n' +
    '    float a = amplitude / i;\n' +
    '    float soften = exp(0.3 - 0.3 * i);\n' +
    '    float argX = i * uFrequency.x * p.y + uTime;\n' +
    '    p.x += a * cos(argX);\n' +
    '    rowX -= a * sin(argX) * i * uFrequency.x * soften * rowY;\n' +
    '    float argY = i * uFrequency.y * p.x + uTime;\n' +
    '    p.y += a * cos(argY);\n' +
    '    rowY -= a * sin(argY) * i * uFrequency.y * soften * rowX;\n' +
    '  }\n' +
    '  float phase = uTime - p.x - p.y;\n' +
    '  vec2 field = -(rowX + rowY);\n' +
    '  float density = max(length(field), 1e-3);\n' +
    '  vec2 across = field / density;\n' +
    '  float k = uSharpness;\n' +
    '  float sn = sin(phase);\n' +
    '  float cs = cos(phase);\n' +
    '  float th = tanh(k * sn);\n' +
    '  float bevel = (1.0 - th * th) / tanh(k);\n' +
    '  float fade = smoothstep(3.0, 9.0, 3.14159 * uUnit / density);\n' +
    '  float weight = uDepth * uPresence * fade;\n' +
    '  vec2 slope = k * cs * bevel * weight * across + slopeAt(frag / uResolution) * uRipple;\n' +
    '  vec2 sweep = -k * bevel * (sn + 2.0 * k * cs * cs * th) * weight * density * 2.0 / uUnit * across;\n' +
    '  vec2 stepX = dFdx(slope);\n' +
    '  vec2 stepY = dFdy(slope);\n' +
    '  vec2 crease = dot(stepX, stepX) > dot(stepY, stepY) ? stepX : stepY;\n' +
    '  if (dot(crease, crease) > dot(sweep, sweep)) sweep = crease;\n' +
    '  float bend = length(sweep);\n' +
    '  float alpha = smoothstep(0.0, 0.1, length(slope));\n' +
    '  vec3 f0 = mix(vec3(1.0), uTint, smoothstep(0.05, 0.6, length(slope))) * 0.92;\n' +
    '  vec3 v = normalize(vec3(uv * 0.08, -1.0));\n' +
    '  float blur = uRoughness * 0.35;\n' +
    '  vec3 light;\n' +
    '  if (bend < 0.01) {\n' +
    '    light = shade(slope, v, blur + bend * 0.5, f0);\n' +
    '  } else {\n' +
    '    light = vec3(0.0);\n' +
    '    for (float t = -0.375; t < 0.4; t += 0.25) {\n' +
    '      light += shade(slope + sweep * t, v, blur + bend * 0.15, f0);\n' +
    '    }\n' +
    '    light *= 0.25;\n' +
    '  }\n' +
    '  vec3 color = pow(aces(light * uExposure), vec3(1.0 / 2.2));\n' +
    '  float grain = fract(52.9829189 * fract(dot(frag, vec2(0.06711056, 0.00583715))));\n' +
    '  color += (grain - 0.5) / 255.0;\n' +
    '  fragColor = vec4(clamp(color, 0.0, 1.0) * alpha, alpha);\n' +
    '}';

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function makeColorProbe() {
    var c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    return c.getContext('2d', { willReadFrequently: true });
  }

  function parseCssColor(probe, raw, fb) {
    if (!probe || !raw) return fb;
    try {
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = '#000000';
      probe.fillStyle = String(raw).trim();
      probe.fillRect(0, 0, 1, 1);
      var d = probe.getImageData(0, 0, 1, 1).data;
      return [d[0] / 255, d[1] / 255, d[2] / 255];
    } catch (e) {
      return fb;
    }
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

  function link(gl, fragSrc) {
    var vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    var fs = compile(gl, gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }
    var program = gl.createProgram();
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
      if (info) uniforms[info.name] = gl.getUniformLocation(program, info.name);
    }
    return { program: program, uniforms: uniforms };
  }

  window.V04_DEMOS.liquid_chrome = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" id="v7LcBox">' +
            '<canvas id="v7LcCanvas" aria-label="Liquid chrome WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Liquid Chrome · WebGL2</span>' +
              '<span class="v7-chip" id="v7LcMode">GLOSS · AUTO</span>' +
            '</div>' +
          '</div>' +
          '<div class="v7-note">Move cursor to stir fluid ripples · Click to drop a wave impulse</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">DOMAIN WARP · FLUID RIPPLES</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" id="v7LcFinish">Finish: Gloss</button>' +
          '<button type="button" class="v7-btn" id="v7LcDrop">Drop Ripple</button>' +
          '<button type="button" class="v7-btn" id="v7LcPause">Pause</button>' +
        '</div>' +
        '<div class="v7-out" data-out>hover or click canvas · studio chrome synced to active theme</div>' +
      '</div>';
    },

    mount: function (root, out) {
      var box = root.querySelector('#v7LcBox');
      var canvas = root.querySelector('#v7LcCanvas');
      var modeChip = root.querySelector('#v7LcMode');
      var finishBtn = root.querySelector('#v7LcFinish');
      var dropBtn = root.querySelector('#v7LcDrop');
      var pauseBtn = root.querySelector('#v7LcPause');
      if (!box || !canvas) return null;

      var FINISHES = [
        { label: 'Gloss', roughness: 0.22, amplitude: 0.34, sharpness: 1.65 },
        { label: 'Satin', roughness: 0.56, amplitude: 0.44, sharpness: 1.25 },
        { label: 'Liquid', roughness: 0.14, amplitude: 0.58, sharpness: 1.95 }
      ];
      var finishIdx = 0;
      var paused = false;
      var disposed = false;

      var gl = canvas.getContext('webgl2', {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance'
      });

      var chrome = gl ? link(gl, CHROME) : null;
      if (!gl || !chrome) {
        return mountFallback(canvas, modeChip, pauseBtn, finishBtn, dropBtn, out);
      }

      var fluid = Boolean(gl.getExtension('EXT_color_buffer_float'));
      var sim = fluid ? link(gl, SIM) : null;
      var slope = fluid ? link(gl, SLOPE) : null;
      var vao = gl.createVertexArray();
      var blankTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, blankTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      var probe = makeColorProbe();
      var theme = { tint: [1, 1, 1], light: 0 };

      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var accent = parseCssColor(probe, cs.getPropertyValue('--accent'), [0.85, 0.25, 0.32]);
        var bg = parseCssColor(probe, cs.getPropertyValue('--bg'), [0.07, 0.07, 0.09]);
        var lum = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2];
        theme.light = lum > 0.52 ? 1 : 0;
        // Blend silver chrome with active Serum accent for unmistakable theme sync.
        theme.tint = [
          Math.pow(clamp(0.55 + accent[0] * 0.45, 0, 1), 2.2),
          Math.pow(clamp(0.55 + accent[1] * 0.45, 0, 1), 2.2),
          Math.pow(clamp(0.55 + accent[2] * 0.45, 0, 1), 2.2)
        ];
        if (modeChip) {
          modeChip.textContent = FINISHES[finishIdx].label.toUpperCase() + ' · ' + (theme.light ? 'LIGHT' : 'DARK');
        }
      }

      var grid = { width: 1, height: 1 };
      var targets = [];
      var slopeTarget = null;
      var current = 0;
      var unit = 1;
      var pointer = { x: 0, y: 0, nx: 0, ny: 0, inside: false, ready: false };
      var view = { yaw: 0, pitch: 0, vyaw: 0, vpitch: 0 };
      var strokes = [];
      var time = 4.2;
      var presence = 1;
      var energy = 0;
      var accumulator = 0;
      var raf = 0;
      var last = 0;
      var visible = true;
      var pageVisible = document.visibilityState !== 'hidden';
      var lost = false;

      function makeTarget(w, h) {
        var tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, w, h, 0, gl.RG, gl.HALF_FLOAT, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        var fb = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return { texture: tex, framebuffer: fb };
      }

      function dropTarget(t) {
        if (!t) return;
        gl.deleteTexture(t.texture);
        gl.deleteFramebuffer(t.framebuffer);
      }

      function resize() {
        var rect = box.getBoundingClientRect();
        var cw = Math.max(1, rect.width);
        var ch = Math.max(1, rect.height);
        var ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXEL_BUDGET / (cw * ch)));
        var w = Math.max(1, Math.round(cw * ratio));
        var h = Math.max(1, Math.round(ch * ratio));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        unit = Math.min(w, h);
        if (!fluid || !sim || !slope) return;
        var gw = clamp(Math.round(cw / SIM_CELL), 16, 256);
        var gh = clamp(Math.round(ch / SIM_CELL), 16, 256);
        if (gw === grid.width && gh === grid.height && targets.length) return;
        targets.forEach(dropTarget);
        targets.length = 0;
        dropTarget(slopeTarget);
        grid.width = gw;
        grid.height = gh;
        targets.push(makeTarget(gw, gh), makeTarget(gw, gh));
        slopeTarget = makeTarget(gw, gh);
      }

      function simulate(steps) {
        if (!sim || !slope || !slopeTarget) return;
        gl.useProgram(sim.program);
        gl.viewport(0, 0, grid.width, grid.height);
        gl.uniform2f(sim.uniforms.uSize, grid.width, grid.height);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(sim.uniforms.uState, 0);
        for (var s = 0; s < steps; s++) {
          var stroke = s === 0 ? strokes.shift() : null;
          if (stroke) {
            gl.uniform4f(sim.uniforms.uStroke, stroke.ax, stroke.ay, stroke.bx, stroke.by);
            gl.uniform2f(sim.uniforms.uImpulse, stroke.strength, stroke.radius);
          } else {
            gl.uniform2f(sim.uniforms.uImpulse, 0, 1);
          }
          var src = targets[current];
          var dst = targets[1 - current];
          gl.bindTexture(gl.TEXTURE_2D, src.texture);
          gl.bindFramebuffer(gl.FRAMEBUFFER, dst.framebuffer);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          current = 1 - current;
        }
        gl.useProgram(slope.program);
        gl.uniform2f(slope.uniforms.uSize, grid.width, grid.height);
        gl.uniform1i(slope.uniforms.uState, 0);
        gl.bindTexture(gl.TEXTURE_2D, targets[current].texture);
        gl.bindFramebuffer(gl.FRAMEBUFFER, slopeTarget.framebuffer);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function render() {
        var f = FINISHES[finishIdx];
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(chrome.program);
        gl.bindVertexArray(vao);
        var u = chrome.uniforms;
        gl.uniform2f(u.uResolution, canvas.width, canvas.height);
        gl.uniform1f(u.uUnit, unit);
        gl.uniform1f(u.uTime, time);
        gl.uniform1f(u.uAmplitude, f.amplitude);
        gl.uniform2f(u.uFrequency, 3.0, 3.0);
        gl.uniform1f(u.uDepth, 1.0);
        gl.uniform1f(u.uDetail, 4.0);
        gl.uniform1f(u.uSharpness, f.sharpness);
        gl.uniform1f(u.uPresence, 1 - Math.pow(1 - presence, 3));
        gl.uniform3f(u.uTint, theme.tint[0], theme.tint[1], theme.tint[2]);
        gl.uniform2f(u.uShift, view.yaw, view.pitch);
        gl.uniform1f(u.uRoughness, f.roughness);
        gl.uniform1f(u.uExposure, 1.05);
        gl.uniform1f(u.uLight, theme.light);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, slopeTarget ? slopeTarget.texture : blankTex);
        gl.uniform1i(u.uSlope, 0);
        gl.uniform2f(u.uSlopeSize, grid.width, grid.height);
        gl.uniform1f(u.uRipple, slopeTarget ? 2.4 : 0.0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function frame(now) {
        raf = 0;
        if (disposed || lost || !visible || !pageVisible) return;
        var dt = clamp((now - last) / 1000 || 0, 0, 0.05);
        last = Math.max(last, now);
        if (!paused) {
          time += dt * 0.24;
          presence = Math.min(1, presence + dt / 1.1);
        } else if (presence < 1) {
          presence = Math.min(1, presence + dt / 0.5);
        }

        var targetYaw = pointer.inside ? pointer.nx * 0.35 : 0.22 * Math.sin(time * 1.3);
        var targetPitch = pointer.inside ? -pointer.ny * 0.28 : 0.16 * Math.sin(time * 0.9 + 1.7);
        var stiffness = 36;
        var damping = 2 * Math.sqrt(stiffness) * 0.95;
        view.vyaw += ((targetYaw - view.yaw) * stiffness - view.vyaw * damping) * dt;
        view.vpitch += ((targetPitch - view.pitch) * stiffness - view.vpitch * damping) * dt;
        view.yaw += view.vyaw * dt;
        view.pitch += view.vpitch * dt;

        gl.bindVertexArray(vao);
        if (slopeTarget) {
          accumulator += dt;
          var steps = Math.min(4, Math.floor(accumulator / SIM_STEP));
          accumulator -= steps * SIM_STEP;
          if (steps > 0) {
            simulate(steps);
            energy = Math.max(0, energy * Math.pow(0.982, steps));
          }
        }
        render();

        var settling = Math.abs(view.vyaw) + Math.abs(view.vpitch) > 1e-4;
        if (!paused || presence < 1 || settling || energy > 0.002 || strokes.length > 0) {
          raf = requestAnimationFrame(frame);
        }
      }

      function wake() {
        if (raf || disposed || lost || !visible || !pageVisible) return;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }

      function pushRipple(ax, ay, bx, by, strength, radius) {
        if (!slopeTarget) return;
        strokes.push({ ax: ax, ay: ay, bx: bx, by: by, strength: strength, radius: radius });
        if (strokes.length > 6) strokes.shift();
        energy = 1;
        wake();
      }

      function toGrid(e) {
        var r = box.getBoundingClientRect();
        return {
          x: ((e.clientX - r.left) / Math.max(1, r.width)) * grid.width,
          y: (1 - (e.clientY - r.top) / Math.max(1, r.height)) * grid.height,
          nx: ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1,
          ny: ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1
        };
      }

      function onMove(e) {
        var pt = toGrid(e);
        pointer.nx = clamp(pt.nx, -1, 1);
        pointer.ny = clamp(pt.ny, -1, 1);
        pointer.inside = true;
        if (pointer.ready) {
          var travel = Math.hypot(pt.x - pointer.x, pt.y - pointer.y);
          if (travel > 0.25) {
            pushRipple(pointer.x, pointer.y, pt.x, pt.y, -Math.min(0.45, 0.05 + travel * 0.045), 4.0);
          }
        }
        pointer.x = pt.x;
        pointer.y = pt.y;
        pointer.ready = true;
        wake();
      }

      function onDown(e) {
        var pt = toGrid(e);
        pushRipple(pt.x, pt.y, pt.x, pt.y, -1.7, 6.0);
        if (out) out('ripple dropped at (' + Math.round(pt.x) + ', ' + Math.round(pt.y) + ')');
      }

      function onLeave() {
        pointer.inside = false;
        pointer.ready = false;
        wake();
      }

      function onFinish() {
        finishIdx = (finishIdx + 1) % FINISHES.length;
        var f = FINISHES[finishIdx];
        finishBtn.textContent = 'Finish: ' + f.label;
        readTheme();
        render();
        if (out) out('finish: ' + f.label.toLowerCase() + ' · roughness ' + f.roughness.toFixed(2));
      }

      function onDrop() {
        var cx = grid.width * (0.3 + Math.random() * 0.4);
        var cy = grid.height * (0.3 + Math.random() * 0.4);
        pushRipple(cx, cy, cx, cy, -2.0, 6.5);
        if (out) out('impulse ripple triggered' + (fluid ? '' : ' (float RT unavailable)'));
      }

      function onPause() {
        paused = !paused;
        pauseBtn.textContent = paused ? 'Resume' : 'Pause';
        pauseBtn.classList.toggle('on', paused);
        if (out) out(paused ? 'paused · hover & theme sync stay active' : 'running · domain-warp chrome');
        wake();
      }

      function onVis() {
        pageVisible = document.visibilityState !== 'hidden';
        wake();
      }

      function onLost(e) {
        e.preventDefault();
        lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
      }

      box.addEventListener('pointermove', onMove, { passive: true });
      box.addEventListener('pointerdown', onDown, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      finishBtn.addEventListener('click', onFinish);
      dropBtn.addEventListener('click', onDrop);
      pauseBtn.addEventListener('click', onPause);
      document.addEventListener('visibilitychange', onVis);
      canvas.addEventListener('webglcontextlost', onLost);

      var resizeObs = new ResizeObserver(function () { resize(); render(); wake(); });
      resizeObs.observe(box);

      var io = new IntersectionObserver(function (entries) {
        visible = entries.some(function (en) { return en.isIntersecting; });
        wake();
      });
      io.observe(box);

      var mutObs = new MutationObserver(function () { readTheme(); render(); });
      mutObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'style', 'class'] });

      readTheme();
      resize();
      // Drop a welcoming subtle ripple right away if fluid sim is active.
      if (slopeTarget) {
        pushRipple(grid.width * 0.5, grid.height * 0.5, grid.width * 0.5, grid.height * 0.5, -1.2, 6.0);
      }
      render();
      wake();

      return function () {
        disposed = true;
        cancelAnimationFrame(raf);
        resizeObs.disconnect();
        io.disconnect();
        mutObs.disconnect();
        box.removeEventListener('pointermove', onMove);
        box.removeEventListener('pointerdown', onDown);
        box.removeEventListener('pointerleave', onLeave);
        finishBtn.removeEventListener('click', onFinish);
        dropBtn.removeEventListener('click', onDrop);
        pauseBtn.removeEventListener('click', onPause);
        document.removeEventListener('visibilitychange', onVis);
        canvas.removeEventListener('webglcontextlost', onLost);
        if (!gl.isContextLost()) {
          targets.forEach(dropTarget);
          dropTarget(slopeTarget);
          gl.deleteTexture(blankTex);
          gl.deleteVertexArray(vao);
          gl.deleteProgram(chrome.program);
          if (sim) gl.deleteProgram(sim.program);
          if (slope) gl.deleteProgram(slope.program);
        }
      };
    }
  };

  function mountFallback(canvas, chip, pauseBtn, finishBtn, dropBtn, out) {
    var ctx = canvas.getContext('2d');
    if (chip) chip.textContent = 'FALLBACK · 2D';
    if (out) out('WebGL2 unavailable — rendering 2D metallic fallback');
    var paused = false;
    var raf = 0;
    var t = 0;
    function draw() {
      if (!ctx) return;
      var r = canvas.parentElement.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(r.width));
      canvas.height = Math.max(1, Math.floor(r.height));
      var w = canvas.width, h = canvas.height;
      var g = ctx.createLinearGradient(0, 0, w, h);
      var s = 0.5 + 0.5 * Math.sin(t);
      g.addColorStop(0, '#0c0d10');
      g.addColorStop(0.25 + s * 0.15, '#e8ecf4');
      g.addColorStop(0.55, '#16181e');
      g.addColorStop(0.85 - s * 0.1, '#a9b3c4');
      g.addColorStop(1, '#090a0d');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      if (!paused) t += 0.025;
      raf = requestAnimationFrame(draw);
    }
    var onPause = function () { paused = !paused; pauseBtn.textContent = paused ? 'Resume' : 'Pause'; };
    pauseBtn.addEventListener('click', onPause);
    finishBtn.disabled = true;
    dropBtn.disabled = true;
    draw();
    return function () {
      cancelAnimationFrame(raf);
      pauseBtn.removeEventListener('click', onPause);
    };
  }
})();

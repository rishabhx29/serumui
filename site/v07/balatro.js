/* SerumUI — Round 07 WebGL2 demo: Balatro
 * Adapted from React Bits (Balatro) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var MAX_TWIRLS = 4;
  var FIELD_SCALE = 8;
  var STIR_RADIUS = 88;
  var PIXEL_BUDGET = 2.0e6;

  var VERTEX = '#version 300 es\n' +
    'const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));\n' +
    'void main() { gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0); }';

  var FIELD = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform sampler2D uPrev;\n' +
    'uniform vec2 uSize;\n' +
    'uniform vec2 uCss;\n' +
    'uniform vec2 uFrom;\n' +
    'uniform vec2 uTo;\n' +
    'uniform vec2 uPush;\n' +
    'uniform float uRadius;\n' +
    'uniform float uDecay;\n' +
    'out vec4 fragColor;\n' +
    'void main() {\n' +
    '  vec2 cell = gl_FragCoord.xy / uSize;\n' +
    '  vec2 p = vec2(cell.x, 1.0 - cell.y) * uCss;\n' +
    '  vec2 seg = uTo - uFrom;\n' +
    '  float len2 = max(dot(seg, seg), 1e-6);\n' +
    '  float h = clamp(dot(p - uFrom, seg) / len2, 0.0, 1.0);\n' +
    '  vec2 gap = p - uFrom - seg * h;\n' +
    '  vec2 delta = uPush * exp(-dot(gap, gap) / (uRadius * uRadius));\n' +
    '  vec2 src = p - delta;\n' +
    '  vec2 prev = texture(uPrev, vec2(src.x / uCss.x, 1.0 - src.y / uCss.y)).xy;\n' +
    '  fragColor = vec4((prev + delta) * uDecay, 0.0, 1.0);\n' +
    '}';

  var PAINT = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform vec2 uCss;\n' +
    'uniform vec2 uCanvas;\n' +
    'uniform float uBlock;\n' +
    'uniform float uFlow;\n' +
    'uniform float uSpin;\n' +
    'uniform vec2 uOffset;\n' +
    'uniform vec3 uColor1;\n' +
    'uniform vec3 uColor2;\n' +
    'uniform vec3 uColor3;\n' +
    'uniform float uContrast;\n' +
    'uniform float uLighting;\n' +
    'uniform float uSwirl;\n' +
    'uniform float uScale;\n' +
    'uniform int uDetail;\n' +
    'uniform sampler2D uField;\n' +
    'uniform float uFieldOn;\n' +
    'uniform vec4 uTwirls[' + MAX_TWIRLS + '];\n' +
    'uniform float uReveal;\n' +
    'uniform float uLight;\n' +
    'out vec4 fragColor;\n' +
    'vec3 paint(vec2 screenSize, vec2 coords) {\n' +
    '  vec2 uv = (coords - 0.5 * screenSize) / length(screenSize) - uOffset;\n' +
    '  float radius = length(uv);\n' +
    '  float speed = uSpin + 302.2;\n' +
    '  float angle = atan(uv.y, uv.x) + speed - 20.0 * (uSwirl * radius + (1.0 - uSwirl));\n' +
    '  vec2 mid = (screenSize / length(screenSize)) / 2.0;\n' +
    '  uv = vec2(radius * cos(angle) + mid.x, radius * sin(angle) + mid.y) - mid;\n' +
    '  uv *= 30.0 / uScale;\n' +
    '  speed = uFlow;\n' +
    '  vec2 uv2 = vec2(uv.x + uv.y);\n' +
    '  for (int i = 0; i < 8; i++) {\n' +
    '    if (i >= uDetail) break;\n' +
    '    uv2 += sin(max(uv.x, uv.y)) + uv;\n' +
    '    uv += 0.5 * vec2(cos(5.1123314 + 0.353 * uv2.y + speed * 0.131121), sin(uv2.x - 0.113 * speed));\n' +
    '    uv -= cos(uv.x + uv.y) - sin(uv.x * 0.711 - uv.y);\n' +
    '  }\n' +
    '  float contrastMod = 0.25 * uContrast + 0.5 * uSwirl + 1.2;\n' +
    '  float amount = min(2.0, max(0.0, length(uv) * 0.035 * contrastMod));\n' +
    '  float c1 = max(0.0, 1.0 - contrastMod * abs(1.0 - amount));\n' +
    '  float c2 = max(0.0, 1.0 - contrastMod * abs(amount));\n' +
    '  float c3 = 1.0 - min(1.0, c1 + c2);\n' +
    '  float light = (uLighting - 0.2) * max(c1 * 5.0 - 4.0, 0.0) + uLighting * max(c2 * 5.0 - 4.0, 0.0);\n' +
    '  vec3 gap = uLight > 0.5 ? mix(uColor3, vec3(1.0), 0.72) : uColor3;\n' +
    '  float base = 0.3 / uContrast;\n' +
    '  vec3 color = base * uColor1 + (1.0 - base) * (uColor1 * c1 + uColor2 * c2 + gap * c3) + light;\n' +
    '  return mix(gap, color, uReveal);\n' +
    '}\n' +
    'void main() {\n' +
    '  vec2 cell = floor(gl_FragCoord.xy) + 0.5;\n' +
    '  vec2 p = vec2(cell.x, uCanvas.y - cell.y) * uBlock;\n' +
    '  if (uFieldOn > 0.5) {\n' +
    '    p -= texture(uField, vec2(p.x / uCss.x, 1.0 - p.y / uCss.y)).xy;\n' +
    '  }\n' +
    '  for (int i = 0; i < ' + MAX_TWIRLS + '; i++) {\n' +
    '    vec4 twirl = uTwirls[i];\n' +
    '    if (twirl.w <= 0.0) continue;\n' +
    '    vec2 rel = p - twirl.xy;\n' +
    '    float turn = twirl.z * exp(-dot(rel, rel) / (twirl.w * twirl.w));\n' +
    '    float c = cos(turn); float s = sin(turn);\n' +
    '    p = twirl.xy + vec2(c * rel.x - s * rel.y, s * rel.x + c * rel.y);\n' +
    '  }\n' +
    '  vec3 color = paint(uCss, vec2(p.x, uCss.y - p.y));\n' +
    '  float grain = (fract(52.9829189 * fract(dot(cell, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;\n' +
    '  fragColor = vec4(clamp(color + grain, 0.0, 1.0), 1.0);\n' +
    '}';

  var SCREEN = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform sampler2D uPaint;\n' +
    'uniform vec2 uCanvas;\n' +
    'uniform vec2 uSource;\n' +
    'uniform float uDevice;\n' +
    'uniform float uCrt;\n' +
    'out vec4 fragColor;\n' +
    'float smoother(float e0, float e1, float x) {\n' +
    '  float t = clamp((x - e0) / (e1 - e0), 0.0, 1.0);\n' +
    '  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);\n' +
    '}\n' +
    'void main() {\n' +
    '  vec2 device = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y);\n' +
    '  vec2 cell = floor(device / uDevice);\n' +
    '  vec4 texel = texture(uPaint, vec2((cell.x + 0.5) / uSource.x, 1.0 - (cell.y + 0.5) / uSource.y));\n' +
    '  vec3 color = texel.rgb;\n' +
    '  float glow = dot(color, vec3(0.2126, 0.7152, 0.0722));\n' +
    '  float period = max(uDevice, 3.0);\n' +
    '  float row = fract(device.y / period);\n' +
    '  float line = smoother(0.5, 0.92, row) * (1.0 - smoother(0.92, 1.0, row));\n' +
    '  color *= 1.0 - uCrt * 0.34 * line * (1.0 - 0.7 * glow);\n' +
    '  vec2 screen = gl_FragCoord.xy / uCanvas;\n' +
    '  float edge = smoother(0.0, 0.18, screen.x) * smoother(0.0, 0.18, 1.0 - screen.x);\n' +
    '  edge *= smoother(0.0, 0.24, screen.y) * smoother(0.0, 0.24, 1.0 - screen.y);\n' +
    '  color *= mix(1.0, 0.78 + 0.22 * edge, uCrt);\n' +
    '  color *= 1.0 + uCrt * 0.1;\n' +
    '  fragColor = vec4(clamp(color, 0.0, 1.0), 1.0);\n' +
    '}';

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function smoother(t) { var x = clamp(t, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); }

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

  function link(gl, fragSrc) {
    var vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    var fs = compile(gl, gl.FRAGMENT_SHADER, fragSrc);
    var prog = vs && fs ? gl.createProgram() : null;
    if (!vs || !fs || !prog) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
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

  window.V04_DEMOS.balatro = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:grab">' +
            '<canvas data-canvas aria-label="Balatro swirling paint shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Balatro · Domain Warp</span>' +
              '<span class="v7-chip" data-chip-state>Fluid · 2px</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">BALATRO SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-crt>CRT: Off</button>' +
          '<button type="button" class="v7-btn" data-pix>Pixel: 2px</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>drag across canvas to stir paint · click to inject a vortex twirl</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var crtBtn = root.querySelector('[data-crt]');
      var pixBtn = root.querySelector('[data-pix]');
      var pauseBtn = root.querySelector('[data-pause]');
      var resetBtn = root.querySelector('[data-reset]');
      var chipState = root.querySelector('[data-chip-state]');
      var emit = typeof out === 'function' ? out : function () {};

      if (!box || !canvas) return function () {};

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false });
      } catch (e) { gl = null; }
      var paintProg = gl ? link(gl, PAINT) : null;
      var screenProg = gl ? link(gl, SCREEN) : null;
      if (!gl || !paintProg || !screenProg) {
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable — Balatro native Blood component remains available via <code>serumui.components.balatro</code>.</div>';
        emit('balatro · WebGL2 fallback active');
        return function () {};
      }

      var hasFloat = Boolean(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
      var fieldProg = hasFloat ? link(gl, FIELD) : null;
      var vao = gl.createVertexArray();
      var paintTarget = { tex: gl.createTexture(), fb: gl.createFramebuffer(), w: 0, h: 0 };
      var field = { w: 0, h: 0, targets: [], energy: 0 };
      var parse = makeColorProbe();
      var theme = { c1: [0.87, 0.27, 0.23], c2: [0, 0.42, 0.71], c3: [0.09, 0.14, 0.15], light: 0, sig: '' };

      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var a = cs.getPropertyValue('--accent').trim() || '#DE443B';
        var l = cs.getPropertyValue('--link').trim() || '#006BB4';
        var b = cs.getPropertyValue('--bg').trim() || '#162325';
        var sig = a + '|' + l + '|' + b;
        if (sig === theme.sig) return;
        theme.sig = sig;
        theme.c1 = parse(a, [0.87, 0.27, 0.23]);
        theme.c2 = parse(l, [0, 0.42, 0.71]);
        theme.c3 = parse(b, [0.09, 0.14, 0.15]);
        var luma = 0.2126 * theme.c3[0] + 0.7152 * theme.c3[1] + 0.0722 * theme.c3[2];
        theme.light = luma > 0.55 ? 1 : 0;
      }

      function makeFieldTarget(w, h) {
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
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return { tex: tex, fb: fb };
      }

      function dropField() {
        field.targets.forEach(function (t) {
          gl.deleteTexture(t.tex);
          gl.deleteFramebuffer(t.fb);
        });
        field.targets = [];
        field.w = 0; field.h = 0; field.energy = 0;
      }

      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var view = { cssW: 1, cssH: 1, block: 1, device: 1, w: 1, h: 1 };
      var ptr = { x: 0, y: 0, lx: 0, ly: 0, vx: 0, inside: false, ready: false };
      var twirls = [];
      var twirlData = new Float32Array(MAX_TWIRLS * 4);
      var state = {
        flow: 14,
        spin: 0,
        steer: 0,
        crt: 0,
        pixelSize: 2,
        paused: false,
        opening: reduced ? 1 : 0,
        lost: false,
        visible: true
      };
      var pixModes = [1, 2, 4, 8];
      var pixIdx = 1;
      var raf = 0;
      var last = 0;
      var themeTimer = 0;

      function updateUI() {
        if (chipState) chipState.textContent = (state.crt > 0 ? 'CRT · ' : 'Fluid · ') + state.pixelSize + 'px';
        if (crtBtn) {
          crtBtn.textContent = 'CRT: ' + (state.crt > 0 ? 'On' : 'Off');
          crtBtn.classList.toggle('on', state.crt > 0);
        }
        if (pixBtn) pixBtn.textContent = 'Pixel: ' + state.pixelSize + 'px';
        if (pauseBtn) {
          pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', state.paused);
        }
      }

      function applyResize() {
        var cssW = Math.max(1, box.clientWidth);
        var cssH = Math.max(1, box.clientHeight);
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var budget = Math.ceil(Math.sqrt((cssW * cssH * dpr * dpr) / PIXEL_BUDGET) - 0.05);
        var device = Math.max(Math.round(state.pixelSize * dpr), budget, 1);
        var w = Math.max(1, Math.ceil((cssW * dpr) / device));
        var h = Math.max(1, Math.ceil((cssH * dpr) / device));
        var useCrt = state.crt > 0;
        var cw = useCrt ? w * device : w;
        var ch = useCrt ? h * device : h;
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw; canvas.height = ch;
        }
        canvas.style.imageRendering = !useCrt && device >= 2 ? 'pixelated' : 'auto';
        if (useCrt && (paintTarget.w !== w || paintTarget.h !== h)) {
          gl.bindTexture(gl.TEXTURE_2D, paintTarget.tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.bindFramebuffer(gl.FRAMEBUFFER, paintTarget.fb);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, paintTarget.tex, 0);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          paintTarget.w = w; paintTarget.h = h;
        }
        view.cssW = cssW; view.cssH = cssH;
        view.block = device / dpr; view.device = device;
        view.w = w; view.h = h;
        if (fieldProg) {
          var fw = clamp(Math.ceil(cssW / FIELD_SCALE), 8, 256);
          var fh = clamp(Math.ceil(cssH / FIELD_SCALE), 8, 256);
          if (fw !== field.w || fh !== field.h) {
            dropField();
            field.w = fw; field.h = fh;
            field.targets = [makeFieldTarget(fw, fh), makeFieldTarget(fw, fh)];
          }
        }
      }

      function stir(fx, fy, tx, ty, px, py, decay) {
        if (!fieldProg || !field.targets.length) return;
        var read = field.targets[0], write = field.targets[1];
        gl.bindFramebuffer(gl.FRAMEBUFFER, write.fb);
        gl.viewport(0, 0, field.w, field.h);
        gl.useProgram(fieldProg.program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, read.tex);
        var fu = fieldProg.uniforms;
        gl.uniform1i(fu.uPrev, 0);
        gl.uniform2f(fu.uSize, field.w, field.h);
        gl.uniform2f(fu.uCss, view.cssW, view.cssH);
        gl.uniform2f(fu.uFrom, fx, fy);
        gl.uniform2f(fu.uTo, tx, ty);
        gl.uniform2f(fu.uPush, px, py);
        gl.uniform1f(fu.uRadius, STIR_RADIUS);
        gl.uniform1f(fu.uDecay, decay);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        field.targets = [write, read];
      }

      function draw(dt) {
        if (state.lost) return;
        readTheme();
        var motion = state.paused || reduced ? 0 : 1;
        state.flow += dt * 7.0 * motion;
        if (state.opening < 1) state.opening = Math.min(1, state.opening + dt / 1.4);

        var steerTarget = ptr.inside ? (ptr.x / Math.max(1, view.cssW) - 0.5) * 0.42 : 0;
        state.steer += (steerTarget - state.steer) * (1 - Math.exp(-dt / 0.65));

        gl.bindVertexArray(vao);
        if (fieldProg && field.targets.length) {
          var dx = ptr.x - ptr.lx;
          var dy = ptr.y - ptr.ly;
          var moved = ptr.inside && ptr.ready && (dx !== 0 || dy !== 0);
          var decay = Math.exp(-dt / 1.5);
          if (moved || field.energy > 0.05) {
            var amount = 0.9;
            var travel = moved ? Math.hypot(dx, dy) * amount : 0;
            var steps = Math.max(1, Math.min(8, Math.ceil(travel / (STIR_RADIUS * 0.3))));
            for (var s = 0; s < steps; s++) {
              var a = s / steps, b = (s + 1) / steps;
              stir(
                ptr.lx + dx * a, ptr.ly + dy * a,
                ptr.lx + dx * b, ptr.ly + dy * b,
                moved ? dx * (b - a) * amount : 0,
                moved ? dy * (b - a) * amount : 0,
                s === steps - 1 ? decay : 1
              );
            }
            field.energy = field.energy * decay + travel;
            if (field.energy <= 0.05) {
              field.targets.forEach(function (t) {
                gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
                gl.clearColor(0, 0, 0, 0);
                gl.clear(gl.COLOR_BUFFER_BIT);
              });
            }
          }
        }
        ptr.lx = ptr.x; ptr.ly = ptr.y;

        for (var i = twirls.length - 1; i >= 0; i--) {
          twirls[i].age += dt;
          if (twirls[i].age >= 3.0) twirls.splice(i, 1);
        }
        twirlData.fill(0);
        for (var j = 0; j < twirls.length; j++) {
          var tw = twirls[j];
          var rise = smoother(tw.age / 0.22);
          var fall = 1 - smoother((tw.age - 0.22) / 2.78);
          twirlData[j * 4] = tw.x;
          twirlData[j * 4 + 1] = tw.y;
          twirlData[j * 4 + 2] = tw.dir * 2.1 * rise * fall;
          twirlData[j * 4 + 3] = 140 * (1 + 0.55 * smoother(tw.age / 3.0));
        }

        var eased = 1 - Math.pow(1 - state.opening, 3);
        var unwind = 1 - eased;
        var useCrt = state.crt > 0;
        gl.bindFramebuffer(gl.FRAMEBUFFER, useCrt ? paintTarget.fb : null);
        gl.viewport(0, 0, view.w, view.h);
        gl.useProgram(paintProg.program);
        var u = paintProg.uniforms;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, field.targets.length ? field.targets[0].tex : null);
        gl.uniform1i(u.uField, 0);
        gl.uniform1f(u.uFieldOn, field.targets.length && field.energy > 0.05 ? 1 : 0);
        gl.uniform2f(u.uCss, view.cssW, view.cssH);
        gl.uniform2f(u.uCanvas, view.w, view.h);
        gl.uniform1f(u.uBlock, view.block);
        gl.uniform1f(u.uFlow, state.flow);
        gl.uniform1f(u.uSpin, -0.4 + state.spin + state.steer + 2.4 * unwind * unwind);
        gl.uniform2f(u.uOffset, 0, 0);
        gl.uniform3f(u.uColor1, theme.c1[0], theme.c1[1], theme.c1[2]);
        gl.uniform3f(u.uColor2, theme.c2[0], theme.c2[1], theme.c2[2]);
        gl.uniform3f(u.uColor3, theme.c3[0], theme.c3[1], theme.c3[2]);
        gl.uniform1f(u.uContrast, 3.4);
        gl.uniform1f(u.uLighting, 0.42);
        gl.uniform1f(u.uSwirl, Math.min(1, 0.28 + 0.55 * unwind));
        gl.uniform1f(u.uScale, 1.0);
        gl.uniform1i(u.uDetail, 5);
        gl.uniform4fv(u.uTwirls, twirlData);
        gl.uniform1f(u.uReveal, smoother(state.opening / 0.45));
        gl.uniform1f(u.uLight, theme.light);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        if (useCrt) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.useProgram(screenProg.program);
          var v = screenProg.uniforms;
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, paintTarget.tex);
          gl.uniform1i(v.uPaint, 0);
          gl.uniform2f(v.uCanvas, canvas.width, canvas.height);
          gl.uniform2f(v.uSource, view.w, view.h);
          gl.uniform1f(v.uDevice, view.device);
          gl.uniform1f(v.uCrt, state.crt);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
      }

      function frame(now) {
        raf = 0;
        if (state.lost || !state.visible || document.hidden) return;
        var dt = last ? clamp((now - last) / 1000, 0.0005, 0.05) : 1 / 60;
        last = now;
        draw(dt);
        if (!state.paused || field.energy > 0.05 || twirls.length > 0 || state.opening < 1) {
          raf = requestAnimationFrame(frame);
        }
      }

      function wake() {
        if (!raf && !state.lost && state.visible && !document.hidden) raf = requestAnimationFrame(frame);
      }

      function resize() { applyResize(); draw(0); wake(); }

      function onMove(e) {
        var r = box.getBoundingClientRect();
        var x = e.clientX - r.left;
        var y = e.clientY - r.top;
        if (!ptr.ready || !ptr.inside) { ptr.lx = x; ptr.ly = y; }
        ptr.vx = x - ptr.x;
        ptr.x = x; ptr.y = y;
        ptr.inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height;
        ptr.ready = true;
        wake();
      }
      function onDown(e) {
        onMove(e);
        if (!ptr.inside || reduced) return;
        twirls.push({ x: ptr.x, y: ptr.y, age: 0, dir: ptr.vx < 0 ? 1 : -1 });
        if (twirls.length > MAX_TWIRLS) twirls.shift();
        emit('balatro · twirl injected (' + twirls.length + ' active)');
        wake();
      }
      function onLeave() { ptr.inside = false; }
      function onVisibility() { last = 0; wake(); }
      function onLost(e) { e.preventDefault(); state.lost = true; cancelAnimationFrame(raf); raf = 0; emit('balatro · WebGL context lost'); }
      function onCrt() {
        state.crt = state.crt > 0 ? 0 : 0.85;
        applyResize(); updateUI(); draw(0);
        emit('balatro · CRT ' + (state.crt > 0 ? 'enabled' : 'off'));
      }
      function onPix() {
        pixIdx = (pixIdx + 1) % pixModes.length;
        state.pixelSize = pixModes[pixIdx];
        applyResize(); updateUI(); draw(0);
        emit('balatro · pixel step ' + state.pixelSize + 'px');
      }
      function onPause() {
        state.paused = !state.paused;
        updateUI();
        emit('balatro · ' + (state.paused ? 'paused' : 'running'));
        if (!state.paused) { last = 0; wake(); }
      }
      function onReset() {
        state.flow = 14; state.spin = 0; state.steer = 0;
        state.crt = 0; pixIdx = 1; state.pixelSize = pixModes[pixIdx];
        state.paused = false; state.opening = reduced ? 1 : 0;
        twirls.length = 0;
        if (field.targets.length) {
          field.targets.forEach(function (t) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
          });
          field.energy = 0;
        }
        applyResize(); updateUI(); draw(0); wake();
        emit('balatro · reset');
      }

      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
      if (ro) ro.observe(box); else window.addEventListener('resize', resize);
      var io = typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(function (entries) {
            state.visible = entries.some(function (en) { return en.isIntersecting; });
            if (state.visible) { last = 0; wake(); }
          })
        : null;
      if (io) io.observe(box);
      var mo = typeof MutationObserver === 'function'
        ? new MutationObserver(function () { readTheme(); draw(0); })
        : null;
      if (mo) {
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'class', 'style'] });
        if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'class', 'style'] });
      }
      themeTimer = setInterval(function () {
        var prev = theme.sig;
        readTheme();
        if (theme.sig !== prev) draw(0);
      }, 600);

      box.addEventListener('pointermove', onMove, { passive: true });
      box.addEventListener('pointerdown', onDown, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);
      document.addEventListener('visibilitychange', onVisibility);
      if (crtBtn) crtBtn.addEventListener('click', onCrt);
      if (pixBtn) pixBtn.addEventListener('click', onPix);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      updateUI();
      resize();
      emit('balatro · ready · drag to stir' + (fieldProg ? '' : ' (twirls only)') + ', click for twirl');

      return function cleanup() {
        cancelAnimationFrame(raf);
        clearInterval(themeTimer);
        if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
        if (io) io.disconnect();
        if (mo) mo.disconnect();
        box.removeEventListener('pointermove', onMove);
        box.removeEventListener('pointerdown', onDown);
        box.removeEventListener('pointerleave', onLeave);
        canvas.removeEventListener('webglcontextlost', onLost);
        document.removeEventListener('visibilitychange', onVisibility);
        if (crtBtn) crtBtn.removeEventListener('click', onCrt);
        if (pixBtn) pixBtn.removeEventListener('click', onPix);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          dropField();
          gl.deleteTexture(paintTarget.tex);
          gl.deleteFramebuffer(paintTarget.fb);
          gl.deleteVertexArray(vao);
          gl.deleteProgram(paintProg.program);
          gl.deleteProgram(screenProg.program);
          if (fieldProg) gl.deleteProgram(fieldProg.program);
        }
      };
    }
  };
})();

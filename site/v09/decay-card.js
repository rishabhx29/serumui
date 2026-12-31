/* SerumUI — Round 09 demo: Decay Card
 * Ported from React Bits (DecayCard) via reactbits.dev (MIT).
 * A poster card rendered through a WebGL2 turbulence shader: fast pointer
 * movement tears the edges and warps the image, then it heals. The artwork
 * is generated procedurally on a canvas (theme-aware) instead of a photo. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var BLEED = 1.24;
  var VERTEX = '#version 300 es\nin vec2 position;\nout vec2 vUv;\nvoid main() {\n  vUv = vec2(position.x * 0.5 + 0.5, 0.5 - position.y * 0.5);\n  gl_Position = vec4(position, 0.0, 1.0);\n}';
  var FRAGMENT = [
    '#version 300 es',
    'precision highp float;',
    'uniform sampler2D uImage; uniform vec2 uSize; uniform vec2 uImageSize; uniform float uUnit;',
    'uniform float uScale; uniform float uIdle; uniform float uFrequency; uniform int uOctaves;',
    'uniform float uSeed; uniform float uRadius; uniform float uTime; uniform float uFlow;',
    'uniform float uChroma; uniform float uGray; uniform float uReady;',
    'in vec2 vUv; out vec4 fragColor;',
    'vec4 permute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }',
    'vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }',
    'float snoise(vec3 v) {',
    '  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);',
    '  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);',
    '  vec3 i = floor(v + dot(v, C.yyy));',
    '  vec3 x0 = v - i + dot(i, C.xxx);',
    '  vec3 g = step(x0.yzx, x0.xyz);',
    '  vec3 l = 1.0 - g;',
    '  vec3 i1 = min(g.xyz, l.zxy);',
    '  vec3 i2 = max(g.xyz, l.zxy);',
    '  vec3 x1 = x0 - i1 + C.xxx;',
    '  vec3 x2 = x0 - i2 + C.yyy;',
    '  vec3 x3 = x0 - D.yyy;',
    '  i = mod(i, 289.0);',
    '  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));',
    '  float n = 1.0 / 7.0;',
    '  vec3 ns = n * D.wyz - D.xzx;',
    '  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);',
    '  vec4 x_ = floor(j * ns.z);',
    '  vec4 y_ = floor(j - 7.0 * x_);',
    '  vec4 x = x_ * ns.x + ns.yyyy;',
    '  vec4 y = y_ * ns.x + ns.yyyy;',
    '  vec4 h = 1.0 - abs(x) - abs(y);',
    '  vec4 b0 = vec4(x.xy, y.xy);',
    '  vec4 b1 = vec4(x.zw, y.zw);',
    '  vec4 s0 = floor(b0) * 2.0 + 1.0;',
    '  vec4 s1 = floor(b1) * 2.0 + 1.0;',
    '  vec4 sh = -step(h, vec4(0.0));',
    '  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;',
    '  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;',
    '  vec3 p0 = vec3(a0.xy, h.x);',
    '  vec3 p1 = vec3(a0.zw, h.y);',
    '  vec3 p2 = vec3(a1.xy, h.z);',
    '  vec3 p3 = vec3(a1.zw, h.w);',
    '  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));',
    '  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;',
    '  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);',
    '  m = m * m;',
    '  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));',
    '}',
    'float turbulence(vec2 p, float z) {',
    '  float sum = 0.0; float amp = 1.0;',
    '  for (int i = 0; i < 8; i++) {',
    '    if (i >= uOctaves) break;',
    '    sum += abs(snoise(vec3(p, z))) * amp;',
    '    p = p * 2.0 + 19.19; amp *= 0.5;',
    '  }',
    '  return clamp(sum * 0.45 + 0.231, 0.0, 1.0);',
    '}',
    'float roundedBox(vec2 p, vec2 extent, float r) {',
    '  vec2 q = abs(p) - extent + r;',
    '  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;',
    '}',
    'vec3 sampleImage(vec2 view) {',
    '  vec2 uv = view / vec2(600.0, 750.0);',
    '  float card = 600.0 / 750.0;',
    '  float image = uImageSize.x / max(1.0, uImageSize.y);',
    '  vec2 scale = card > image ? vec2(1.0, image / card) : vec2(card / image, 1.0);',
    '  return texture(uImage, (uv - 0.5) * scale + 0.5).rgb;',
    '}',
    'void main() {',
    '  vec2 view = vec2(300.0, 375.0) + (vUv * uSize - uSize * 0.5) / uUnit;',
    '  float inside = min(min(view.x, 600.0 - view.x), min(view.y, 750.0 - view.y));',
    '  float rim = 1.0 - smoothstep(0.0, 160.0, inside);',
    '  float drift = snoise(vec3(view * 0.004 + uSeed * 0.37, uTime * 0.12)) * 0.5 + 0.5;',
    '  float idle = uIdle * mix(smoothstep(0.55, 0.95, drift) * 0.5, 0.25 + 0.75 * smoothstep(0.3, 0.8, drift), rim);',
    '  float scale = uScale * mix(0.2, 1.0, rim) + idle * 120.0;',
    '  vec2 offset = vec2(0.0);',
    '  if (scale > 0.01) {',
    '    vec2 p = view * uFrequency + vec2(uSeed * 17.31, uSeed * 9.17);',
    '    float z = uTime * (uFlow * 0.35 + uIdle * 0.5) + uSeed * 3.1;',
    '    float red = turbulence(p, z);',
    '    float blue = turbulence(p + vec2(31.7, 47.3), z + 5.3);',
    '    offset = scale * (vec2(red, blue) - 0.5);',
    '  }',
    '  vec2 source = view + offset;',
    '  float edge = roundedBox(source - vec2(300.0, 375.0), vec2(300.0, 375.0), uRadius);',
    '  float alpha = (1.0 - smoothstep(-0.75 / uUnit, 0.75 / uUnit, edge)) * uReady;',
    '  vec3 color = sampleImage(source);',
    '  if (uChroma > 0.0) {',
    '    vec2 split = offset * uChroma * 0.08 + vec2(uChroma * min(scale, 200.0) * 0.012, 0.0);',
    '    color.r = sampleImage(source + split).r;',
    '    color.b = sampleImage(source - split).b;',
    '  }',
    '  color = mix(color, vec3(dot(color, vec3(0.2126, 0.7152, 0.0722))), uGray);',
    '  fragColor = vec4(color * alpha, alpha);',
    '}'
  ].join('\n');

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function soften(value, bound) {
    if (value > bound) return bound + (value - bound) * 0.2;
    if (value < -bound) return -bound + (value + bound) * 0.2;
    return value;
  }
  function compile(gl, type, source) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, source); gl.compileShader(sh);
    if (gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return sh;
    gl.deleteShader(sh); return null;
  }

  // Procedural editorial poster: gradient sky, sun, layered ridges, type, grain.
  function makeArtwork(theme) {
    var V = window.V09;
    var c = document.createElement('canvas');
    c.width = 600; c.height = 750;
    var g = c.getContext('2d');
    var bg = theme.bg, acc = theme.accent, link = theme.link, text = theme.text, warn = theme.warn;

    var sky = g.createLinearGradient(0, 0, 120, 750);
    sky.addColorStop(0, V.css(V.mixRgb(bg, link, 0.34)));
    sky.addColorStop(0.45, V.css(V.mixRgb(bg, acc, 0.24)));
    sky.addColorStop(1, V.css(V.mixRgb(bg, [0, 0, 0], 0.15)));
    g.fillStyle = sky; g.fillRect(0, 0, 600, 750);

    // sun disc with halo
    var sx = 385, sy = 262, sr = 142;
    var halo = g.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 2.1);
    halo.addColorStop(0, V.css(acc, 0.34)); halo.addColorStop(1, V.css(acc, 0));
    g.fillStyle = halo; g.fillRect(0, 0, 600, 750);
    var disc = g.createLinearGradient(sx - sr, sy - sr, sx + sr, sy + sr);
    disc.addColorStop(0, V.css(V.mixRgb(acc, [255, 240, 220], 0.62)));
    disc.addColorStop(0.55, V.css(V.mixRgb(acc, warn, 0.35)));
    disc.addColorStop(1, V.css(acc));
    g.fillStyle = disc;
    g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
    g.strokeStyle = V.css(text, 0.4); g.lineWidth = 1.5;
    g.beginPath(); g.arc(sx, sy, sr + 22, 0, Math.PI * 2); g.stroke();
    g.setLineDash([2, 8]);
    g.beginPath(); g.arc(sx, sy, sr + 48, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
    // horizontal scan lines across the sun
    g.save(); g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.clip();
    g.fillStyle = V.css(bg, 0.28);
    for (var slit = 0; slit < 6; slit++) g.fillRect(sx - sr, sy + sr * 0.25 + slit * 13, sr * 2, 5 - slit * 0.5);
    g.restore();

    // layered ridges
    function ridge(baseY, amp, freq, phase, color, alpha) {
      g.beginPath();
      g.moveTo(0, 750);
      for (var x = 0; x <= 600; x += 12) {
        var y = baseY + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.7 + phase * 1.7) * amp * 0.32;
        g.lineTo(x, y);
      }
      g.lineTo(600, 750); g.closePath();
      g.fillStyle = V.css(color, alpha); g.fill();
    }
    ridge(452, 30, 0.012, 1.1, V.mixRgb(bg, link, 0.32), 0.9);
    ridge(500, 40, 0.009, 2.6, V.mixRgb(bg, acc, 0.24), 0.95);
    ridge(566, 26, 0.016, 4.2, bg, 1);
    ridge(628, 18, 0.02, 0.6, V.mixRgb(bg, [0, 0, 0], 0.35), 1);

    // rim line on the main ridge
    g.strokeStyle = V.css(text, 0.35); g.lineWidth = 1.4;
    g.beginPath();
    for (var rx = 0; rx <= 600; rx += 10) {
      var ry = 500 + Math.sin(rx * 0.009 + 2.6) * 40 + Math.sin(rx * 0.009 * 2.7 + 2.6 * 1.7) * 40 * 0.32;
      if (rx === 0) g.moveTo(rx, ry); else g.lineTo(rx, ry);
    }
    g.stroke();

    // typography
    g.fillStyle = V.css(text, 0.94);
    g.font = '600 112px Georgia, "Times New Roman", serif';
    g.textBaseline = 'alphabetic';
    g.fillText('Serum', 34, 708);
    g.font = '600 15px ui-monospace, Menlo, Consolas, monospace';
    g.fillStyle = V.css(text, 0.72);
    if (g.letterSpacing !== undefined) g.letterSpacing = '4px';
    g.fillText('ISSUE 09 / DECAY', 40, 52);
    g.textAlign = 'right';
    g.fillText('600 × 750', 560, 52);
    g.textAlign = 'left';
    if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
    // small crosshair + rule
    g.strokeStyle = V.css(text, 0.4); g.lineWidth = 1;
    g.beginPath(); g.moveTo(40, 74); g.lineTo(560, 74); g.stroke();
    g.beginPath(); g.arc(520, 638, 17, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(520, 613); g.lineTo(520, 663); g.moveTo(495, 638); g.lineTo(545, 638); g.stroke();

    // grain
    var img = g.getImageData(0, 0, 600, 750);
    var d = img.data;
    var seed = 1337;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (var i = 0; i < d.length; i += 4) {
      var n = (rnd() - 0.5) * 22;
      d[i] = clamp(d[i] + n, 0, 255);
      d[i + 1] = clamp(d[i + 1] + n, 0, 255);
      d[i + 2] = clamp(d[i + 2] + n, 0, 255);
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  window.V04_DEMOS.decay_card = {
    html: function () {
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-dc" data-dc>' +
            '<canvas class="v9-dc-canvas" aria-hidden="true"></canvas>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Decay card controls">' +
            '<span class="v9-dock-label">Decay</span>' +
            '<button type="button" data-act="scope">Scope: Window</button>' +
            '<button type="button" data-act="melt">Turbulence: Calm</button>' +
            '<button type="button" data-act="reset">Reset</button>' +
          '</div>' +
          '<p class="v9-hint">Move the cursor quickly anywhere on the page (or inside the card in Card scope) — the edge tears with turbulence and chroma, then heals.</p>' +
          '<p class="v9-readout" data-out>decay_card · ready</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var host = root.querySelector('[data-dc]');
      var canvas = host.querySelector('canvas');
      var scopeBtn = root.querySelector('[data-act="scope"]');
      var meltBtn = root.querySelector('[data-act="melt"]');
      var resetBtn = root.querySelector('[data-act="reset"]');
      var reduce = V.reduced();
      var settings = {
        intensity: 0.5, sensitivity: 0.5, hoverDecay: 0.05, recovery: 0.6, frequency: 0.003 + 0.25 * 0.047,
        octaves: 5, seed: 4, idle: 0.35, flow: 0, chroma: 0, travel: 50, tilt: 10, scope: 'window',
        radius: 0, grayscale: false
      };
      var calmSettings = { intensity: 0.5, flow: 0, chroma: 0 };
      var meltOn = false;

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
      } catch (e) { gl = null; }
      var program = null, texture = null, buffer = null;
      var uniforms = {};
      if (gl) {
        var vsh = compile(gl, gl.VERTEX_SHADER, VERTEX);
        var fsh = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
        if (vsh && fsh) {
          program = gl.createProgram();
          gl.attachShader(program, vsh); gl.attachShader(program, fsh);
          gl.bindAttribLocation(program, 0, 'position');
          gl.linkProgram(program);
          gl.deleteShader(vsh); gl.deleteShader(fsh);
          if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl.deleteProgram(program); program = null; }
        }
        if (program) {
          buffer = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
          gl.enableVertexAttribArray(0);
          gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
          texture = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          ['uImage', 'uSize', 'uImageSize', 'uUnit', 'uScale', 'uIdle', 'uFrequency', 'uOctaves', 'uSeed', 'uRadius', 'uTime', 'uFlow', 'uChroma', 'uGray', 'uReady'].forEach(function (n) {
            uniforms[n] = gl.getUniformLocation(program, n);
          });
        }
      }
      var useGl = !!(gl && program);
      var fallback = null;

      var state = {
        x: 0, y: 0, rotate: 0, level: 0, time: 0,
        cursorX: window.innerWidth / 2, cursorY: window.innerHeight / 2,
        lastX: window.innerWidth / 2, lastY: window.innerHeight / 2,
        seen: false, hovered: false, visible: true, ready: false,
        imageWidth: 600, imageHeight: 750
      };
      var raf = 0, last = performance.now(), alive = true, calm = 0, tick = 0;

      function uploadArt() {
        var art = makeArtwork(V.theme());
        state.imageWidth = art.width; state.imageHeight = art.height;
        if (useGl) {
          try {
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
            gl.generateMipmap(gl.TEXTURE_2D);
            state.ready = true;
          } catch (e) { state.ready = false; }
        } else {
          if (!fallback) {
            fallback = document.createElement('canvas');
            fallback.className = 'v9-dc-fallback';
            host.appendChild(fallback);
            canvas.style.display = 'none';
          }
          fallback.width = 600; fallback.height = 750;
          fallback.getContext('2d').drawImage(art, 0, 0);
          state.ready = true;
        }
      }

      function draw() {
        if (!useGl || !state.ready) return;
        var w = canvas.width, h = canvas.height;
        if (!w || !h) return;
        var unit = Math.max(w / 720, h / 900) / BLEED;
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(uniforms.uImage, 0);
        gl.uniform2f(uniforms.uSize, w, h);
        gl.uniform2f(uniforms.uImageSize, state.imageWidth, state.imageHeight);
        gl.uniform1f(uniforms.uUnit, unit);
        gl.uniform1f(uniforms.uScale, state.level * settings.intensity * 440);
        gl.uniform1f(uniforms.uIdle, settings.idle);
        gl.uniform1f(uniforms.uFrequency, settings.frequency);
        gl.uniform1i(uniforms.uOctaves, settings.octaves);
        gl.uniform1f(uniforms.uSeed, settings.seed);
        gl.uniform1f(uniforms.uRadius, Math.min(300, (settings.radius * (w / Math.max(1, canvas.clientWidth))) / unit));
        gl.uniform1f(uniforms.uTime, state.time);
        gl.uniform1f(uniforms.uFlow, reduce ? 0 : settings.flow);
        gl.uniform1f(uniforms.uChroma, settings.chroma);
        gl.uniform1f(uniforms.uGray, settings.grayscale ? 1 : 0);
        gl.uniform1f(uniforms.uReady, 1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        canvas.style.transform = 'translate3d(' + state.x.toFixed(2) + 'px,' + state.y.toFixed(2) + 'px,0) rotate(' + state.rotate.toFixed(3) + 'deg)';
      }

      function frame(now) {
        raf = 0;
        if (!alive) return;
        var dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
        last = now;
        state.time += dt;
        var speed = Math.hypot(state.cursorX - state.lastX, state.cursorY - state.lastY) / dt;
        state.lastX = state.cursorX; state.lastY = state.cursorY;

        var nx = 0, ny = 0;
        if (settings.scope === 'card') {
          if (state.hovered) {
            var rect = host.getBoundingClientRect();
            nx = clamp(((state.cursorX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -1, 1);
            ny = clamp(((state.cursorY - rect.top) / Math.max(1, rect.height)) * 2 - 1, -1, 1);
          }
        } else if (state.seen) {
          nx = clamp((state.cursorX / Math.max(1, window.innerWidth)) * 2 - 1, -1, 1);
          ny = clamp((state.cursorY / Math.max(1, window.innerHeight)) * 2 - 1, -1, 1);
        }
        var follow = 1 - Math.exp(-dt / 0.16);
        var targetX = reduce ? 0 : soften(nx * 120, settings.travel);
        var targetY = reduce ? 0 : soften(ny * 120, settings.travel);
        var targetRotate = reduce ? 0 : nx * settings.tilt;
        state.x += (targetX - state.x) * follow;
        state.y += (targetY - state.y) * follow;
        state.rotate += (targetRotate - state.rotate) * follow;

        var active = settings.scope === 'window' || state.hovered;
        var wanted = active ? Math.pow(clamp(speed / (2400 - 2100 * settings.sensitivity), 0, 1), 2) : 0;
        if (state.hovered) wanted = Math.max(wanted, settings.hoverDecay);
        var tau = wanted > state.level ? 0.08 : settings.recovery;
        state.level += (wanted - state.level) * (1 - Math.exp(-dt / tau));

        var rootT = 'translate3d(' + state.x.toFixed(2) + 'px, ' + state.y.toFixed(2) + 'px, 0) rotate(' + state.rotate.toFixed(3) + 'deg)';
        host.style.transform = rootT;
        if (!useGl) { /* fallback only tilts */ }

        var settling = Math.abs(targetX - state.x) + Math.abs(targetY - state.y) + Math.abs(targetRotate - state.rotate) > 0.05 ||
          Math.abs(wanted - state.level) > 0.002 || (state.level > 0.002 && settings.flow > 0 && !reduce) || speed > 1;
        var animating = settings.idle > 0 && !reduce && useGl;
        tick = (tick + 1) % 2;
        if (useGl && (settling || !animating || tick === 0)) draw();
        calm = settling ? 0 : calm + dt;
        if (state.visible && (calm < 0.25 || animating)) raf = requestAnimationFrame(frame);
      }
      function wake() {
        if (raf || !alive || !state.visible) return;
        calm = 0;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
      function resize() {
        if (!useGl) return;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var w = Math.max(1, Math.round(canvas.clientWidth * dpr));
        var h = Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        draw();
      }
      function onMove(e) {
        state.cursorX = e.clientX; state.cursorY = e.clientY;
        if (!state.seen) { state.seen = true; state.lastX = e.clientX; state.lastY = e.clientY; }
        wake();
      }
      function onEnter() { state.hovered = true; wake(); }
      function onLeave() { state.hovered = false; wake(); }
      function onScope() {
        settings.scope = settings.scope === 'window' ? 'card' : 'window';
        scopeBtn.textContent = 'Scope: ' + (settings.scope === 'window' ? 'Window' : 'Card');
        scopeBtn.classList.toggle('on', settings.scope === 'card');
        wake();
        if (out) out('decay_card → scope ' + settings.scope);
      }
      function onMelt() {
        meltOn = !meltOn;
        if (meltOn) { settings.intensity = 1.25; settings.flow = 0.6; settings.chroma = 0.55; }
        else { settings.intensity = calmSettings.intensity; settings.flow = calmSettings.flow; settings.chroma = calmSettings.chroma; }
        settings.frequency = 0.003 + (meltOn ? 0.42 : 0.25) * 0.047;
        meltBtn.textContent = 'Turbulence: ' + (meltOn ? 'Melt' : 'Calm');
        meltBtn.classList.toggle('on', meltOn);
        wake();
        if (out) out('decay_card → turbulence ' + (meltOn ? 'melt' : 'calm'));
      }
      function onReset() {
        state.x = 0; state.y = 0; state.rotate = 0; state.level = 0;
        host.style.transform = '';
        wake();
        if (out) out('decay_card → reset');
      }

      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
      if (ro) ro.observe(canvas);
      var io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(function (entries) {
        state.visible = entries.some(function (en) { return en.isIntersecting; });
        if (state.visible) wake();
      }) : null;
      if (io) io.observe(host);
      window.addEventListener('pointermove', onMove, { passive: true });
      host.addEventListener('pointerenter', onEnter);
      host.addEventListener('pointerleave', onLeave);
      scopeBtn.addEventListener('click', onScope);
      meltBtn.addEventListener('click', onMelt);
      resetBtn.addEventListener('click', onReset);
      var stopTheme = V.watchTheme(function () { uploadArt(); draw(); wake(); });

      uploadArt();
      resize();
      wake();

      return function cleanup() {
        alive = false;
        cancelAnimationFrame(raf);
        stopTheme();
        if (ro) ro.disconnect();
        if (io) io.disconnect();
        window.removeEventListener('pointermove', onMove);
        host.removeEventListener('pointerenter', onEnter);
        host.removeEventListener('pointerleave', onLeave);
        scopeBtn.removeEventListener('click', onScope);
        meltBtn.removeEventListener('click', onMelt);
        resetBtn.removeEventListener('click', onReset);
        if (gl) {
          if (texture) gl.deleteTexture(texture);
          if (buffer) gl.deleteBuffer(buffer);
          if (program) gl.deleteProgram(program);
        }
      };
    }
  };
})();

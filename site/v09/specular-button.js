/* SerumUI — Round 09 demo: Specular Button
 * Ported from React Bits (SpecularButton) via reactbits.dev (MIT).
 * Glass button whose edge catches the light with a highlight that glides
 * toward the cursor. Plain WebGL2 fragment shader, zero dependencies. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var PAD = 24;
  var TAU = Math.PI * 2;
  var VERTEX = '#version 300 es\nin vec2 aPosition;\nvoid main() { gl_Position = vec4(aPosition, 0.0, 1.0); }';
  var FRAGMENT = [
    '#version 300 es',
    'precision highp float;',
    'uniform vec2 uCenter; uniform vec2 uHalf; uniform float uRadius; uniform float uPx;',
    'uniform float uSpot; uniform vec2 uEntry; uniform vec3 uLineColor; uniform vec3 uBaseColor;',
    'uniform float uIntensity; uniform vec2 uWindow; uniform float uThickness; uniform float uGlow;',
    'out vec4 outColor;',
    'float roundedBox(vec2 p, vec2 b, float r) {',
    '  vec2 q = abs(p) - b + r;',
    '  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;',
    '}',
    'float loopPosition(vec2 p, vec2 b, float r) {',
    '  vec2 inner = b - r;',
    '  float arc = 1.5707963 * r;',
    '  float quarter = inner.x + inner.y + arc;',
    '  vec2 a = abs(p);',
    '  vec2 q = a - inner;',
    '  float s = q.x > 0.0 && q.y > 0.0',
    '    ? inner.y + atan(q.y, q.x) * r',
    '    : (q.x > q.y ? min(a.y, inner.y) : inner.y + arc + inner.x - min(a.x, inner.x));',
    '  if (p.x < 0.0) s = p.y >= 0.0 ? 2.0 * quarter - s : 2.0 * quarter + s;',
    '  else if (p.y < 0.0) s = 4.0 * quarter - s;',
    '  return s / max(4.0 * quarter, 0.0001);',
    '}',
    'float lobe(float position, float center) {',
    '  float gap = abs(fract(position - center + 0.5) - 0.5);',
    '  return 1.0 - smoothstep(uWindow.x, uWindow.x + uWindow.y, gap);',
    '}',
    'void main() {',
    '  vec2 p = gl_FragCoord.xy - uCenter;',
    '  float d = roundedBox(p, uHalf, uRadius);',
    '  float position = loopPosition(p, uHalf, uRadius);',
    '  float key = lobe(position, uSpot);',
    '  float back = lobe(position, uSpot + 0.5);',
    '  float streak = key + back * 0.45;',
    '  float width = max(uThickness * uPx * mix(1.0, max(key, back), 0.6), 0.35);',
    '  float band = smoothstep(-width - 0.6, -width + 0.6, d) * (1.0 - smoothstep(-0.6, 0.6, d));',
    '  float hair = smoothstep(-uPx - 0.6, -uPx + 0.6, d) * (1.0 - smoothstep(-0.6, 0.6, d));',
    '  float inside = 1.0 - smoothstep(-0.6, 0.6, d);',
    '  vec2 pool = (p - uEntry) / (uHalf.y * vec2(1.6, 1.1));',
    '  float glow = streak * 0.2 * exp(-abs(d + width * 0.5) / (5.0 * uPx)) + inside * 0.08 * exp(-dot(pool, pool));',
    '  float light = clamp((band * streak + glow * uGlow) * uIntensity, 0.0, 1.0);',
    '  vec4 base = vec4(uBaseColor, 1.0) * hair * 0.6;',
    '  outColor = vec4(uLineColor, 1.0) * light + base * (1.0 - light);',
    '}'
  ].join('\n');
  var UNIFORMS = ['uCenter', 'uHalf', 'uRadius', 'uPx', 'uSpot', 'uEntry', 'uLineColor', 'uBaseColor', 'uIntensity', 'uWindow', 'uThickness', 'uGlow'];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrap(v) { return v - Math.floor(v); }

  function loopPosition(x, y, halfX, halfY, r) {
    var innerX = halfX - r, innerY = halfY - r, arc = (Math.PI / 2) * r;
    var quarter = innerX + innerY + arc;
    var ax = Math.abs(x), ay = Math.abs(y);
    var qx = ax - innerX, qy = ay - innerY, s;
    if (qx > 0 && qy > 0) s = innerY + Math.atan2(qy, qx) * r;
    else if (qx > qy) s = Math.min(ay, innerY);
    else s = innerY + arc + innerX - Math.min(ax, innerX);
    if (x < 0) s = y >= 0 ? 2 * quarter - s : 2 * quarter + s;
    else if (y < 0) s = 4 * quarter - s;
    return wrap(s / Math.max(4 * quarter, 0.0001));
  }
  function rimPoint(position, halfX, halfY, r) {
    var innerX = halfX - r, innerY = halfY - r, arc = (Math.PI / 2) * r;
    var quarter = innerX + innerY + arc, s = wrap(position) * 4 * quarter;
    var signX = 1, signY = 1;
    if (s > 3 * quarter) { s = 4 * quarter - s; signY = -1; }
    else if (s > 2 * quarter) { s -= 2 * quarter; signX = -1; signY = -1; }
    else if (s > quarter) { s = 2 * quarter - s; signX = -1; }
    var x = innerX - (s - innerY - arc), y = halfY;
    if (s <= innerY) { x = halfX; y = s; }
    else if (s <= innerY + arc) {
      var angle = (s - innerY) / Math.max(r, 0.0001);
      x = innerX + Math.cos(angle) * r; y = innerY + Math.sin(angle) * r;
    }
    return [x * signX, y * signY];
  }
  function compile(gl, type, source) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, source); gl.compileShader(sh);
    if (gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return sh;
    gl.deleteShader(sh); return null;
  }
  function link(gl) {
    var v = compile(gl, gl.VERTEX_SHADER, VERTEX);
    var f = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    var p = gl.createProgram();
    if (!v || !f || !p) return null;
    gl.attachShader(p, v); gl.attachShader(p, f);
    gl.bindAttribLocation(p, 0, 'aPosition'); gl.linkProgram(p);
    gl.deleteShader(v); gl.deleteShader(f);
    if (gl.getProgramParameter(p, gl.LINK_STATUS)) return p;
    gl.deleteProgram(p); return null;
  }

  var probe = null;
  function toRgb(value) {
    if (!probe) probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    if (!probe) return [1, 1, 1];
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = '#000000'; probe.fillStyle = value; probe.fillRect(0, 0, 1, 1);
    var d = probe.getImageData(0, 0, 1, 1).data;
    return [d[0] / 255, d[1] / 255, d[2] / 255];
  }

  // Sets up one glass button with its live WebGL edge. Returns { destroy, setGlow, setAuto }.
  function setupButton(btn, canvas, cfg) {
    var gl = null;
    try {
      gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    } catch (e) { gl = null; }
    if (!gl) return null;
    var program = link(gl);
    if (!program) return null;
    var uni = {};
    for (var i = 0; i < UNIFORMS.length; i++) uni[UNIFORMS[i]] = gl.getUniformLocation(program, UNIFORMS[i]);
    var buffer = gl.createBuffer(), vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    var reduce = window.V09 && window.V09.reduced ? window.V09.reduced() : false;
    var view = { width: 1, height: 1, ratio: 1 };
    var pointer = { x: 0, y: 0, known: false };
    var state = { spot: 0, level: 0, press: 0, ready: false };
    var raf = 0, last = 0, visible = true, destroyed = false;
    var settings = {
      radius: cfg.radius == null ? 18 : cfg.radius,
      lineColor: cfg.lineColor, baseColor: cfg.baseColor,
      intensity: cfg.intensity == null ? 1 : cfg.intensity,
      idleIntensity: cfg.idleIntensity == null ? 0.35 : cfg.idleIntensity,
      shineSize: 10, shineFade: 34, thickness: 1.2,
      glow: cfg.glow == null ? 1 : cfg.glow,
      speed: 0.35, followMouse: true, proximity: 250,
      autoAnimate: !!cfg.autoAnimate
    };
    var colorCache = {};
    function rgbCached(v) { if (!colorCache[v]) colorCache[v] = toRgb(v); return colorCache[v]; }
    function cornerRadius() { return Math.min(settings.radius, view.width / 2, view.height / 2); }
    function restSpot() {
      var r = cornerRadius(), inset = r * (1 - Math.SQRT1_2);
      return loopPosition(inset - view.width / 2, view.height / 2 - inset, view.width / 2, view.height / 2, r);
    }
    function aim() {
      if (!settings.followMouse || !pointer.known) return null;
      var rect = btn.getBoundingClientRect();
      var scale = rect.width / view.width || 1;
      var halfX = view.width / 2, halfY = view.height / 2;
      var x = (pointer.x - rect.left - rect.width / 2) / scale;
      var y = (rect.top + rect.height / 2 - pointer.y) / scale;
      var distance = Math.hypot(Math.max(Math.abs(x) - halfX, 0), Math.max(Math.abs(y) - halfY, 0));
      var t = clamp(1 - distance / settings.proximity, 0, 1);
      var near = t * t * (3 - 2 * t);
      var nearest = loopPosition(x, y, halfX, halfY, cornerRadius());
      if (distance > 0) return { spot: nearest, near: near };
      var depth = clamp(Math.min(halfX - Math.abs(x), halfY - Math.abs(y)) / (halfY * 0.8), 0, 1);
      var sway = restSpot() - (x / halfX) * 0.06 - (y / halfY) * 0.02;
      var offset = sway - nearest - Math.round(sway - nearest);
      return { spot: wrap(nearest + offset * depth * depth * (3 - 2 * depth)), near: near };
    }
    function draw() {
      var w = view.width, h = view.height;
      var scaleX = canvas.width / (w + PAD * 2), scaleY = canvas.height / (h + PAD * 2);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.uniform2f(uni.uCenter, (PAD + w / 2) * scaleX, (PAD + h / 2) * scaleY);
      gl.uniform2f(uni.uHalf, (w / 2) * scaleX, (h / 2) * scaleY);
      gl.uniform1f(uni.uRadius, Math.min(settings.radius, w / 2, h / 2) * scaleX);
      gl.uniform1f(uni.uPx, view.ratio);
      var r = Math.min(settings.radius, w / 2, h / 2);
      var rim = rimPoint(state.spot, w / 2, h / 2, r);
      var rimLen = Math.max(Math.hypot(rim[0], rim[1]), 0.0001);
      var pull = 1 - Math.min(0.35 * (h / 2), rimLen) / rimLen;
      gl.uniform1f(uni.uSpot, state.spot);
      gl.uniform2f(uni.uEntry, rim[0] * pull * scaleX, rim[1] * pull * scaleY);
      gl.uniform3fv(uni.uLineColor, rgbCached(settings.lineColor));
      gl.uniform3fv(uni.uBaseColor, rgbCached(settings.baseColor));
      gl.uniform1f(uni.uIntensity, settings.intensity * (state.level + state.press * 0.8));
      gl.uniform2f(uni.uWindow, settings.shineSize / 360 + state.press * 0.06, settings.shineFade / 360 + 0.0001);
      gl.uniform1f(uni.uThickness, settings.thickness);
      gl.uniform1f(uni.uGlow, settings.glow);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    }
    function frame(now) {
      raf = 0;
      if (!visible || destroyed) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      var target = aim();
      var spinning = settings.autoAnimate && !reduce;
      var steering = !!target && target.near > 0;
      if (!state.ready) {
        state.spot = restSpot();
        state.level = spinning ? 1 : settings.idleIntensity;
        state.ready = true;
      }
      var diff = 0;
      if (spinning && !steering) state.spot = wrap(state.spot + (settings.speed / TAU) * dt);
      else {
        diff = (steering ? target.spot : restSpot()) - state.spot;
        diff -= Math.round(diff);
        state.spot = wrap(state.spot + diff * (1 - Math.exp(-dt * 8)));
      }
      var level = spinning ? 1 : settings.idleIntensity + (1 - settings.idleIntensity) * (target ? target.near : 0);
      state.level += (level - state.level) * (1 - Math.exp(-dt * 7));
      state.press *= Math.exp(-dt * 5);
      draw();
      var settling = Math.abs(diff) > 0.0002 || Math.abs(level - state.level) > 0.001 || state.press > 0.002;
      if (settling || (spinning && !steering)) raf = requestAnimationFrame(frame);
      else last = 0;
    }
    function wake() { if (!raf && visible && !destroyed) raf = requestAnimationFrame(frame); }
    function measure() {
      view.width = Math.max(1, btn.offsetWidth);
      view.height = Math.max(1, btn.offsetHeight);
      view.ratio = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.max(1, Math.round((view.width + PAD * 2) * view.ratio));
      canvas.height = Math.max(1, Math.round((view.height + PAD * 2) * view.ratio));
      if (!state.ready) { state.spot = restSpot(); state.level = settings.autoAnimate && !reduce ? 1 : settings.idleIntensity; state.ready = true; }
      draw();
      wake();
    }
    function onMove(e) { pointer.x = e.clientX; pointer.y = e.clientY; pointer.known = true; wake(); }
    function onDown(e) {
      if (e.target && !btn.contains(e.target)) return;
      pointer.x = e.clientX; pointer.y = e.clientY; pointer.known = true;
      state.press = 1; wake();
    }
    function onUp(e) { if (e.pointerType === 'mouse') return; pointer.known = false; wake(); }
    function onLeave() { pointer.known = false; wake(); }
    function onLost(e) { e.preventDefault(); destroyed = true; cancelAnimationFrame(raf); raf = 0; }

    var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(btn); else window.addEventListener('resize', measure);
    var io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(function (entries) {
      visible = entries.some(function (en) { return en.isIntersecting; });
      if (visible) { last = 0; wake(); }
    }) : null;
    if (io) io.observe(btn);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('webglcontextlost', onLost);
    measure();

    return {
      wake: wake,
      refresh: function (lineColor, baseColor) {
        settings.lineColor = lineColor; settings.baseColor = baseColor; colorCache = {}; draw(); wake();
      },
      setAuto: function (on) { settings.autoAnimate = !!on; if (on) state.level = 1; wake(); },
      setGlow: function (g) { settings.glow = g; draw(); wake(); },
      destroy: function () {
        if (destroyed && !gl) return;
        destroyed = true; cancelAnimationFrame(raf); raf = 0;
        if (ro) ro.disconnect(); else window.removeEventListener('resize', measure);
        if (io) io.disconnect();
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        document.documentElement.removeEventListener('pointerleave', onLeave);
        canvas.removeEventListener('webglcontextlost', onLost);
        if (gl && !gl.isContextLost()) {
          gl.deleteBuffer(buffer); gl.deleteVertexArray(vao); gl.deleteProgram(program);
        }
      }
    };
  }

  window.V04_DEMOS.specular_button = {
    html: function () {
      return '<div class="stage-inner v9-root" id="d">' +
        '<div class="v9-stage">' +
          '<div class="v9-sb-scene">' +
            '<div class="v9-sb-aura" aria-hidden="true"></div>' +
            '<button type="button" class="v9-sb v9-sb--lg" data-sb="main" data-sb-main>' +
              '<canvas class="v9-sb-light" aria-hidden="true"></canvas>' +
              '<span class="v9-sb-label">Deploy to Blood' +
                '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' +
              '</span>' +
            '</button>' +
            '<div class="v9-row v9-sb-minis">' +
              '<button type="button" class="v9-sb v9-sb--md" data-sb="docs"><canvas class="v9-sb-light" aria-hidden="true"></canvas><span class="v9-sb-label">Read the docs</span></button>' +
              '<button type="button" class="v9-sb v9-sb--sm" data-sb="spin"><canvas class="v9-sb-light" aria-hidden="true"></canvas><span class="v9-sb-label">Star on GitHub</span></button>' +
            '</div>' +
          '</div>' +
          '<div class="v9-dock" role="group" aria-label="Specular button controls">' +
            '<span class="v9-dock-label">Specular</span>' +
            '<button type="button" data-act="spin">Auto-spin: Off</button>' +
            '<button type="button" data-act="glow">Glow: 1×</button>' +
          '</div>' +
          '<p class="v9-hint">Move the cursor near the glass edge — the highlight glides to meet your pointer. Click for press flash.</p>' +
          '<p class="v9-readout" data-out>specular_button · idle</p>' +
        '</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var V = window.V09;
      var theme = V.theme();
      var instances = [];
      var btns = Array.prototype.slice.call(root.querySelectorAll('.v9-sb'));
      btns.forEach(function (btn, idx) {
        var canvas = btn.querySelector('.v9-sb-light');
        var inst = setupButton(btn, canvas, {
          radius: idx === 0 ? 22 : idx === 1 ? 16 : 12,
          lineColor: theme.accentCss,
          baseColor: theme.mutedCss,
          intensity: idx === 0 ? 1.35 : 1,
          idleIntensity: idx === 0 ? 0.4 : 0.32,
          autoAnimate: false
        });
        if (inst) instances.push(inst);
        btn.addEventListener('click', function () {
          if (out) out('specular_button → ' + btn.querySelector('.v9-sb-label').textContent.trim() + ' clicked');
        });
      });
      var spinOn = false, glowBig = false;
      var spinBtn = root.querySelector('[data-act="spin"]');
      var glowBtn = root.querySelector('[data-act="glow"]');
      function onSpin() {
        spinOn = !spinOn;
        spinBtn.textContent = 'Auto-spin: ' + (spinOn ? 'On' : 'Off');
        spinBtn.classList.toggle('on', spinOn);
        instances.forEach(function (inst) { inst.setAuto(spinOn); });
        if (out) out('specular_button → auto-spin ' + (spinOn ? 'enabled' : 'disabled'));
      }
      function onGlow() {
        glowBig = !glowBig;
        glowBtn.textContent = 'Glow: ' + (glowBig ? '2×' : '1×');
        glowBtn.classList.toggle('on', glowBig);
        instances.forEach(function (inst) { inst.setGlow(glowBig ? 2 : 1); });
        if (out) out('specular_button → glow ' + (glowBig ? '2×' : '1×'));
      }
      spinBtn.addEventListener('click', onSpin);
      glowBtn.addEventListener('click', onGlow);
      var stopTheme = V.watchTheme(function (t) {
        theme = t;
        instances.forEach(function (inst) { inst.refresh(t.accentCss, t.mutedCss); });
        var aura = root.querySelector('.v9-sb-aura');
        if (aura) aura.style.background = 'radial-gradient(closest-side, ' + V.css(t.accent, 0.22) + ', transparent)';
      });
      var aura = root.querySelector('.v9-sb-aura');
      if (aura) aura.style.background = 'radial-gradient(closest-side, ' + V.css(theme.accent, 0.22) + ', transparent)';

      return function cleanup() {
        stopTheme();
        spinBtn.removeEventListener('click', onSpin);
        glowBtn.removeEventListener('click', onGlow);
        instances.forEach(function (inst) { inst.destroy(); });
        if (out) out('specular_button · unmounted');
      };
    }
  };
})();

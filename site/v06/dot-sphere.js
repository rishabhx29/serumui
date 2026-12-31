/* SerumUI — Dot Sphere Orb.
   Thousands of tiny dots arranged in latitudinal bands on a rotating sphere,
   with state-driven voice amplitude, band breathing and accent highlights. */
(function (global) {
  'use strict';

  var STATES = ['idle', 'listening', 'thinking', 'speaking', 'working'];
  var BANDS = [
    [-0.985, -0.86], [-0.80, -0.64], [-0.58, -0.34], [-0.27, 0.03],
    [0.09, 0.34], [0.40, 0.58], [0.64, 0.79], [0.84, 0.95]
  ];

  var VS = `#version 300 es
  in vec3 aPos;
  in float aSeed;
  uniform float uRotY;
  uniform float uRotX;
  uniform float uAmp;
  uniform float uState;
  uniform float uTime;
  uniform float uDpr;
  uniform float uRadius;
  out float vDepth;
  out float vSeed;
  out float vLat;
  void main() {
    float lat = aPos.y;
    vec3 p = aPos;
    // Speaking: radial voice ripple; listening: soft inhale; thinking: band drift.
    float ripple = sin(lat * 16.0 - uTime * 5.2 + aSeed * 2.0) * 0.5 + 0.5;
    p *= 1.0 + uAmp * (0.045 + 0.075 * ripple);
    if (uState > 1.5 && uState < 2.5) p.y += sin(uTime * 1.8 + aSeed * 6.283) * 0.018;
    float cy = cos(uRotY), sy = sin(uRotY);
    vec3 r1 = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
    float cx = cos(uRotX), sx = sin(uRotX);
    vec3 r2 = vec3(r1.x, r1.y * cx - r1.z * sx, r1.y * sx + r1.z * cx);
    float persp = 3.4 / (3.4 - r2.z * 0.55);
    gl_Position = vec4(r2.x * uRadius * persp, r2.y * uRadius * persp, r2.z * 0.2, 1.0);
    float front = clamp((r2.z + 1.0) * 0.5, 0.0, 1.0);
    gl_PointSize = clamp((1.25 + front * 1.35 + uAmp * ripple * 0.75) * uDpr, 1.0, 3.8 * uDpr);
    vDepth = front;
    vSeed = aSeed;
    vLat = lat;
  }`;

  var FS = `#version 300 es
  precision highp float;
  in float vDepth;
  in float vSeed;
  in float vLat;
  out vec4 o;
  uniform vec3 uText;
  uniform vec3 uAccent;
  uniform vec3 uLink;
  uniform float uState;
  uniform float uTime;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    float r = length(d);
    if (r > 0.5) discard;
    float alpha = (1.0 - smoothstep(0.16, 0.5, r)) * (0.22 + 0.78 * pow(vDepth, 0.95));
    float accentMix = 0.0;
    if (uState > 2.5 && uState < 3.5) accentMix = step(0.91, vSeed) * 0.55;   // speaking
    if (uState > 0.5 && uState < 1.5) accentMix = step(0.94, vSeed) * 0.45;   // listening
    if (uState > 1.5 && uState < 2.5) accentMix = step(0.88, vSeed) * 0.4;    // thinking
    if (uState > 3.5) accentMix = step(0.80, vSeed) * 0.65;                    // working
    vec3 col = mix(uText, uLink, 0.12 + 0.22 * (1.0 - abs(vLat)));
    col = mix(col, uAccent, accentMix);
    o = vec4(col, alpha);
  }`;

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function rgb(str, fb) {
    var s = String(str || '').trim();
    if (s.charAt(0) === '#') {
      var n = parseInt(s.slice(1, 7), 16);
      if (!isNaN(n)) return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
    var m = s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    if (m) return [+m[1] / 255, +m[2] / 255, +m[3] / 255];
    return fb;
  }
  function seeded(i) {
    var s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    return s - Math.floor(s);
  }
  function buildPoints() {
    var pts = [], seeds = [];
    var rowStep = 0.032;
    var idx = 0;
    BANDS.forEach(function (b) {
      var rows = Math.floor((b[1] - b[0]) / rowStep);
      for (var r = 0; r <= rows; r++) {
        var y = b[0] + r * rowStep;
        var rad = Math.sqrt(Math.max(0.0001, 1 - y * y));
        var count = Math.max(6, Math.round((2 * Math.PI * rad) / 0.036));
        var offset = seeded(idx + 7) * Math.PI * 2;
        for (var k = 0; k < count; k++) {
          var a = (k / count) * Math.PI * 2 + offset;
          pts.push(Math.cos(a) * rad, y, Math.sin(a) * rad);
          seeds.push(seeded(idx++));
        }
      }
    });
    return { pts: new Float32Array(pts), seeds: new Float32Array(seeds), count: seeds.length };
  }

  function create(host, options) {
    var opts = Object.assign({ state: 'speaking', onStatus: null }, options || {});
    var data = buildPoints();
    host.innerHTML =
      '<div class="v6-ds">' +
        '<div class="v6-ds-top"><span class="v6-ds-live"></span> VOICE AGENT · <b>LIVE</b></div>' +
        '<div class="v6-ds-stage"><canvas class="v6-ds-canvas" aria-label="Dot sphere voice orb"></canvas></div>' +
        '<div class="v6-ds-label"></div>' +
        '<div class="v6-ds-pills">' + STATES.map(function (s) {
          return '<button type="button" class="v6-ds-pill' + (s === opts.state ? ' on' : '') + '" data-state="' + s + '">' +
            '<i></i>' + s.toUpperCase() + '</button>';
        }).join('') + '</div>' +
      '</div>';

    var root = host.querySelector('.v6-ds');
    var canvas = host.querySelector('.v6-ds-canvas');
    var label = host.querySelector('.v6-ds-label');
    var pills = Array.prototype.slice.call(root.querySelectorAll('.v6-ds-pill'));
    var gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: false });
    var state = STATES.indexOf(opts.state) >= 0 ? opts.state : 'speaking';
    var rotY = 0, rotX = 0.12, amp = 0.35, targetAmp = 0.35;
    var auto = true, paused = false, disposed = false;
    var raf = 0, last = performance.now(), startMs = last;
    var u = {}, prog = null, vao = null;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    function readTheme() {
      var cs = getComputedStyle(root);
      return {
        text: rgb(cs.getPropertyValue('--text'), [0.95, 0.95, 0.93]),
        accent: rgb(cs.getPropertyValue('--accent'), [0.88, 0.14, 0.14]),
        link: rgb(cs.getPropertyValue('--link'), [0.58, 0.73, 0.93])
      };
    }
    function emit() { if (opts.onStatus) opts.onStatus(state, data.count); }
    function syncUi() {
      label.textContent = state.charAt(0).toUpperCase() + state.slice(1);
      pills.forEach(function (b) { b.classList.toggle('on', b.dataset.state === state); });
      var idx = STATES.indexOf(state);
      targetAmp = state === 'speaking' ? 0.82 : state === 'listening' ? 0.45 :
        state === 'working' ? 0.6 : state === 'thinking' ? 0.28 : 0.12;
      emit();
    }
    function syncSize() {
      var r = canvas.getBoundingClientRect();
      var w = Math.max(1, Math.floor(r.width * dpr));
      var h = Math.max(1, Math.floor(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (gl) gl.viewport(0, 0, w, h);
    }
    function initGl() {
      if (!gl) return false;
      try {
        prog = gl.createProgram();
        gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
        gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
        vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        var pb = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, pb);
        gl.bufferData(gl.ARRAY_BUFFER, data.pts, gl.STATIC_DRAW);
        var lp = gl.getAttribLocation(prog, 'aPos');
        gl.enableVertexAttribArray(lp);
        gl.vertexAttribPointer(lp, 3, gl.FLOAT, false, 0, 0);
        var sb = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, sb);
        gl.bufferData(gl.ARRAY_BUFFER, data.seeds, gl.STATIC_DRAW);
        var ls = gl.getAttribLocation(prog, 'aSeed');
        gl.enableVertexAttribArray(ls);
        gl.vertexAttribPointer(ls, 1, gl.FLOAT, false, 0, 0);
        ['uRotY','uRotX','uAmp','uState','uTime','uDpr','uRadius','uText','uAccent','uLink'].forEach(function (k) {
          u[k] = gl.getUniformLocation(prog, k);
        });
        return true;
      } catch (e) {
        console.warn('dot sphere GL unavailable:', e.message);
        prog = null;
        return false;
      }
    }
    function drawFallback() {
      var c = canvas.getContext('2d');
      if (!c) return;
      var w = canvas.width, h = canvas.height, cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.36;
      c.clearRect(0, 0, w, h);
      var cs = getComputedStyle(root);
      var col = cs.getPropertyValue('--text').trim() || '#f3f1ed';
      for (var i = 0; i < data.seeds.length; i++) {
        var x = data.pts[i * 3], y = data.pts[i * 3 + 1], z = data.pts[i * 3 + 2];
        var cy1 = Math.cos(rotY), sy1 = Math.sin(rotY);
        var rx = x * cy1 + z * sy1, rz = -x * sy1 + z * cy1;
        if (rz < -0.1) continue;
        c.fillStyle = col;
        c.globalAlpha = 0.2 + 0.8 * ((rz + 1) * 0.5);
        c.fillRect(cx + rx * R, cy - y * R, 1.4 * dpr, 1.4 * dpr);
      }
      c.globalAlpha = 1;
    }
    function draw(now) {
      syncSize();
      var t = (now - startMs) * 0.001;
      if (!prog) { drawFallback(); return; }
      var th = readTheme();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.uniform1f(u.uRotY, rotY);
      gl.uniform1f(u.uRotX, rotX);
      gl.uniform1f(u.uAmp, amp);
      gl.uniform1f(u.uState, STATES.indexOf(state));
      gl.uniform1f(u.uTime, t);
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform1f(u.uRadius, 0.74);
      gl.uniform3fv(u.uText, th.text);
      gl.uniform3fv(u.uAccent, th.accent);
      gl.uniform3fv(u.uLink, th.link);
      gl.drawArrays(gl.POINTS, 0, data.count);
    }
    function frame(now) {
      if (disposed) return;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!paused) {
        var speed = state === 'working' ? 0.85 : state === 'thinking' ? 0.45 : state === 'idle' ? 0.18 : 0.32;
        rotY += dt * speed;
        rotX = 0.12 + Math.sin(now * 0.0004) * 0.06;
        amp += (targetAmp * (state === 'speaking' ? (0.55 + 0.45 * Math.sin(now * 0.008) * Math.sin(now * 0.0031)) : 1) - amp) * (1 - Math.exp(-8 * dt));
      }
      draw(now);
      raf = requestAnimationFrame(frame);
    }

    pills.forEach(function (b) {
      b.addEventListener('click', function () { state = b.dataset.state; syncUi(); });
    });
    initGl();
    syncUi();
    raf = requestAnimationFrame(frame);
    return {
      setState: function (s) { if (STATES.indexOf(s) >= 0) { state = s; syncUi(); } },
      setPaused: function (v) { paused = !!v; },
      refreshTheme: function () { draw(performance.now()); },
      dispose: function () { disposed = true; cancelAnimationFrame(raf); }
    };
  }

  global.SerumDotSphere = { create: create, STATES: STATES };
})(window);

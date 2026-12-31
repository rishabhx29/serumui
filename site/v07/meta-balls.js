/* SerumUI — Meta Balls (Round 07, WebGL2).
   Adapted from React Bits (MetaBalls) via awesomebits.vercel.app (MIT).
   Real anisotropic implicit-field metaball GLSL shader with spring physics,
   velocity stretching, wobble, solid/outline/contour modes and click burst. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var MAX_BALLS = 24;
  var SLOTS = MAX_BALLS + 1;
  var VARIANTS = [
    { id: 'solid', label: 'Solid', code: 0 },
    { id: 'outline', label: 'Outline', code: 1 },
    { id: 'contour', label: 'Contour', code: 2 }
  ];
  var MOTIONS = [
    { id: 'orbit', label: 'Orbit' },
    { id: 'lava', label: 'Lava' },
    { id: 'drift', label: 'Drift' }
  ];
  var VISIBLE = 0.877;

  var VERTEX = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

  var FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform float uScale;
uniform vec4 uBalls[${SLOTS}];
uniform vec4 uShapes[${SLOTS}];
uniform int uCount;
uniform float uGamma;
uniform float uThreshold;
uniform vec3 uColor;
uniform vec3 uCursorColor;
uniform int uVariant;
uniform float uLine;
uniform float uSpacing;
uniform float uRings;

out vec4 outColor;

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uResolution) * uScale;
  float field = 0.0;
  float tint = 0.0;
  float mass = 0.0;
  vec2 grad = vec2(0.0);
  bool classic = abs(uGamma - 1.0) < 0.001;
  for (int i = 0; i < ${SLOTS}; i++) {
    if (i >= uCount) break;
    vec4 ball = uBalls[i];
    vec4 shape = uShapes[i];
    vec2 d = p - ball.xy;
    vec2 q = vec2(shape.x * d.x + shape.y * d.y, shape.y * d.x + shape.z * d.y);
    float qq = max(dot(q, q), ball.z * 1e-4 + 1e-12);
    float v = ball.z / qq;
    float w = classic ? v : pow(v, uGamma);
    field += w;
    float weight = w / (1.0 + w / uThreshold);
    mass += weight;
    tint += weight * ball.w;
    grad -= 2.0 * uGamma * w / qq * vec2(shape.x * q.x + shape.y * q.y, shape.y * q.x + shape.z * q.y);
  }
  float slope = max(length(grad) * uScale, 1e-8);
  vec3 color = mix(uColor, uCursorColor, mass > 0.0 ? clamp(tint / mass, 0.0, 1.0) : 0.0);
  float alpha;
  if (uVariant == 0) {
    alpha = field > 3.0 * uThreshold ? 1.0 : clamp((field - uThreshold) / slope + 0.5, 0.0, 1.0);
  } else if (uVariant == 1) {
    alpha = field > 3.0 * uThreshold ? 0.0 : clamp(0.5 * uLine + 0.5 - abs((field - uThreshold) / slope), 0.0, 1.0);
  } else {
    float rho = pow(max(field / uThreshold, 1e-6), -0.5 / uGamma);
    float rate = rho * slope / (2.0 * uGamma * max(field, 1e-8));
    float u = (rho - 1.0) / uSpacing;
    float ring = floor(u + 0.5);
    float gap = (u - ring) * uSpacing / max(rate, 1e-8);
    alpha = clamp(0.5 * uLine + 0.5 - abs(gap), 0.0, 1.0);
    alpha *= ring < -0.5 || ring > uRings + 0.5 ? 0.0 : 1.0 - ring / (uRings + 1.0);
    if (ring > 0.5) alpha *= smoothstep(uLine * 6.0, uLine * 12.0, uSpacing / max(rate, 1e-8));
  }
  outColor = vec4(color * alpha, alpha);
}
`;

  function fract(x) { return x - Math.floor(x); }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function smoothstep(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function easeOut(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }
  function easeInOut(t) {
    var x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function hash31(p) {
    var r = [p * 0.1031, p * 0.103, p * 0.0973].map(fract);
    var dot = r[0] * (r[1] + 33.33) + r[1] * (r[2] + 33.33) + r[2] * (r[0] + 33.33);
    return r.map(function (v) { return fract(v + dot); });
  }
  function hash33(v) {
    var p = [v[0] * 0.1031, v[1] * 0.103, v[2] * 0.0973].map(fract);
    var dot = p[0] * (p[1] + 33.33) + p[1] * (p[0] + 33.33) + p[2] * (p[2] + 33.33);
    var q = p.map(function (val) { return fract(val + dot); });
    return [fract((q[0] + q[1]) * q[2]), fract((q[0] + q[0]) * q[1]), fract((q[1] + q[0]) * q[0])];
  }

  function createBall(index) {
    var h1 = hash31(index + 1);
    var h2 = hash33(h1);
    return {
      start: h1[0] * Math.PI * 2,
      rate: 0.1 * Math.PI + h1[1] * 0.3 * Math.PI,
      reach: 5 + h1[1] * 5,
      toggle: Math.floor(h2[0] * 2),
      radius: 0.55 + h2[2] * 1.45,
      lane: h2[1] * 2 - 1,
      rise: 0.55 + h1[2] * 0.7,
      sway: h2[0] * Math.PI * 2,
      delay: 0.08 + fract(h1[2] * 7.31 + h2[1] * 3.17) * 0.5,
      x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 0,
      ax: 0, ay: 0, avx: 0, avy: 0,
      a: 0, b: 0, va: 0, vb: 0
    };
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

  function makeColorProbe() {
    var c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    var ctx = c.getContext('2d', { willReadFrequently: true });
    var cache = {};
    return function parse(value, fallback) {
      var key = String(value || '').trim();
      if (!key) return fallback;
      if (cache[key]) return cache[key];
      var out = fallback;
      if (ctx) {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = 'rgba(0,0,0,0)';
        ctx.fillStyle = key;
        ctx.fillRect(0, 0, 1, 1);
        var d = ctx.getImageData(0, 0, 1, 1).data;
        if (d[3] > 0) out = [d[0] / 255, d[1] / 255, d[2] / 255];
      }
      cache[key] = out;
      return out;
    };
  }

  function readTheme(parse) {
    var cs = getComputedStyle(document.documentElement);
    return {
      color: parse(cs.getPropertyValue('--accent'), [0.91, 0.38, 0.36]),
      cursorColor: parse(cs.getPropertyValue('--link'), [0.58, 0.73, 0.93])
    };
  }

  window.V04_DEMOS.meta_balls = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" id="v7MbBox" style="cursor:crosshair">' +
            '<canvas id="v7MbCanvas" aria-label="WebGL2 metaballs field"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">META BALLS · WEBGL2</span>' +
              '<span class="v7-chip" id="v7MbChip">SOLID · ORBIT</span>' +
            '</div>' +
          '</div>' +
          '<div class="v7-note">Move pointer to steer &amp; pull the fluid field · click to burst balls outward</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">IMPLICIT FIELD</span>' +
          '<span class="v7-grow"></span>' +
          '<button class="v7-btn on" id="v7MbVariant">View: Solid</button>' +
          '<button class="v7-btn" id="v7MbMotion">Motion: Orbit</button>' +
          '<button class="v7-btn" id="v7MbGoo">Goo: 0.65</button>' +
          '<button class="v7-btn" id="v7MbPause">Pause</button>' +
        '</div>' +
        '<div class="v7-out" data-out>solid field · 15 balls + cursor body · click to burst</div>' +
      '</div>';
    },

    mount: function (root, out) {
      var box = root.querySelector('#v7MbBox');
      var canvas = root.querySelector('#v7MbCanvas');
      var chip = root.querySelector('#v7MbChip');
      var btnVariant = root.querySelector('#v7MbVariant');
      var btnMotion = root.querySelector('#v7MbMotion');
      var btnGoo = root.querySelector('#v7MbGoo');
      var btnPause = root.querySelector('#v7MbPause');
      if (!box || !canvas) return null;

      var gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true });
      if (!gl) {
        box.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;font:12px/1.5 var(--mono);color:var(--faint);padding:20px;text-align:center">WebGL2 unavailable — native Blood canvas component renders gooey bridge discs.</div>';
        if (out) out('webgl2 unavailable (fallback shown)');
        return null;
      }

      var vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
      var fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
      var program = vs && fs ? gl.createProgram() : null;
      if (!vs || !fs || !program) {
        if (vs) gl.deleteShader(vs);
        if (fs) gl.deleteShader(fs);
        if (out) out('metaballs shader compile failed');
        return null;
      }
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.bindAttribLocation(program, 0, 'position');
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        if (out) out('metaballs shader link failed');
        return null;
      }
      gl.useProgram(program);

      var vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      var buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      function uniform(name) { return gl.getUniformLocation(program, name); }
      var loc = {
        resolution: uniform('uResolution'),
        scale: uniform('uScale'),
        balls: uniform('uBalls'),
        shapes: uniform('uShapes'),
        count: uniform('uCount'),
        gamma: uniform('uGamma'),
        threshold: uniform('uThreshold'),
        color: uniform('uColor'),
        cursorColor: uniform('uCursorColor'),
        variant: uniform('uVariant'),
        line: uniform('uLine'),
        spacing: uniform('uSpacing'),
        rings: uniform('uRings')
      };

      var parse = makeColorProbe();
      var theme = readTheme(parse);
      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var ballData = new Float32Array(SLOTS * 4);
      var shapeData = new Float32Array(SLOTS * 4);
      var balls = [];
      for (var bi = 0; bi < MAX_BALLS; bi++) balls.push(createBall(bi));
      var idle = createBall(MAX_BALLS + 7);
      var cursor = { x: 0, y: 0, vx: 0, vy: 0, a: 0, b: 0, va: 0, vb: 0, pulse: 0, pulseVelocity: 0, ready: false };
      var pointer = { x: 0, y: 0, inside: false };
      var view = { width: 1, height: 1, ratio: 1 };

      var gooes = [0.25, 0.65, 0.95];
      var s = {
        variantIdx: 0,
        motionIdx: 0,
        gooIdx: 1,
        speed: 0.38,
        ballCount: 15,
        animationSize: 30,
        clumpFactor: 1.0,
        cursorBallSize: 3.0,
        hoverSmoothness: 0.12,
        stickiness: 0.55,
        stretch: 0.55,
        wobble: 0.55,
        lineWidth: 1.6,
        rings: 4,
        paused: false
      };

      var phase = 0;
      var clock = 0;
      var introAt = reduced ? -1 : 0;
      var visible = true;
      var pageVisible = document.visibilityState !== 'hidden';
      var lost = false;
      var raf = 0;
      var last = 0;
      var resizePending = true;

      function syncLabel() {
        var vr = VARIANTS[s.variantIdx];
        var mo = MOTIONS[s.motionIdx];
        btnVariant.textContent = 'View: ' + vr.label;
        btnMotion.textContent = 'Motion: ' + mo.label;
        btnGoo.textContent = 'Goo: ' + gooes[s.gooIdx].toFixed(2);
        btnPause.textContent = s.paused ? 'Resume' : 'Pause';
        btnPause.classList.toggle('on', s.paused);
        if (chip) chip.textContent = vr.label.toUpperCase() + ' · ' + mo.label.toUpperCase();
      }

      function applyResize() {
        var rect = box.getBoundingClientRect();
        var ratio = Math.max(0.5, Math.min(window.devicePixelRatio || 1, 2));
        view.width = Math.max(1, rect.width);
        view.height = Math.max(1, rect.height);
        view.ratio = ratio;
        canvas.width = Math.max(1, Math.round(view.width * ratio));
        canvas.height = Math.max(1, Math.round(view.height * ratio));
        gl.viewport(0, 0, canvas.width, canvas.height);
      }

      function toWorld(clientX, clientY) {
        var rect = box.getBoundingClientRect();
        var sc = s.animationSize / Math.max(1, rect.height);
        return {
          x: (clientX - rect.left - rect.width / 2) * sc,
          y: (rect.top + rect.height / 2 - clientY) * sc,
          inside: clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom
        };
      }

      function presence() {
        if (introAt < 0) return { size: 1, time: Infinity };
        var t = clock - introAt;
        return { size: easeOut(t / 0.5), time: t };
      }
      function release(ball, look) {
        return look.time === Infinity ? 1 : easeInOut((look.time - ball.delay) / 1.0);
      }

      function anchor(ball, spread) {
        var motion = MOTIONS[s.motionIdx].id;
        var halfW = (s.animationSize * view.width) / view.height / 2;
        var halfH = s.animationSize / 2;
        var clump = Math.min(1.25, s.clumpFactor);
        if (motion === 'lava') {
          var cycle = Math.sin(phase * ball.rise * 1.6 + ball.start);
          var lx = ball.lane * halfW * 0.8 * clump + Math.sin(phase * 0.5 * ball.rise + ball.sway) * halfW * 0.06;
          var ly = Math.sign(cycle) * Math.pow(Math.abs(cycle), 0.55) * halfH * 0.9;
          return [lx * spread, ly * spread];
        }
        if (motion === 'drift') {
          return [
            Math.sin(phase * ball.rise * 0.9 + ball.start) * halfW * 0.84 * clump * spread,
            Math.sin(phase * ball.rate * 1.3 + ball.sway) * halfH * 0.78 * clump * spread
          ];
        }
        var t = phase * ball.rate;
        var angle = ball.start + t;
        return [
          Math.cos(angle) * ball.reach * s.clumpFactor * spread,
          Math.sin(angle + t * ball.toggle) * ball.reach * s.clumpFactor * spread
        ];
      }

      function deform(body, h) {
        var speed = Math.hypot(body.vx, body.vy);
        var amount = 0.6 * s.stretch * Math.tanh(speed / 14);
        var ta = 0;
        var tb = 0;
        if (speed > 1e-4) {
          ta = (amount * (body.vx * body.vx - body.vy * body.vy)) / (speed * speed);
          tb = (amount * 2 * body.vx * body.vy) / (speed * speed);
        }
        var omega = 13;
        var zeta = 0.85 - 0.68 * clamp(s.wobble, 0, 1);
        body.va += (omega * omega * (ta - body.a) - 2 * zeta * omega * body.va) * h;
        body.vb += (omega * omega * (tb - body.b) - 2 * zeta * omega * body.vb) * h;
        body.a += body.va * h;
        body.b += body.vb * h;
      }

      function bridge() {
        var goo = clamp(gooes[s.gooIdx], 0, 1);
        var gamma = goo < 0.5 ? 1 + (0.5 - goo) * 1.2 : 1 - (goo - 0.5) * 0.5;
        return { gamma: gamma, threshold: Math.pow(1.3, gamma), reach: Math.pow(2, 0.5 / gamma) };
      }

      function step(h, count, look) {
        var br = bridge();
        var pull = 36 * clamp(s.stickiness, 0, 1);
        var cursorR = s.cursorBallSize * VISIBLE * look.size * (1 + cursor.pulse);
        phase += h * s.speed;

        for (var i = 0; i < count; i++) {
          var ball = balls[i];
          var pt = anchor(ball, release(ball, look));
          ball.avx = clamp((pt[0] - ball.ax) / h, -40, 40);
          ball.avy = clamp((pt[1] - ball.ay) / h, -40, 40);
          ball.ax = pt[0];
          ball.ay = pt[1];
          ball.fx = 20 * (pt[0] - ball.x) - 5.4 * (ball.vx - ball.avx);
          ball.fy = 20 * (pt[1] - ball.y) - 5.4 * (ball.vy - ball.avy);
        }

        for (var a = 0; a < count; a++) {
          var p = balls[a];
          var rp = p.radius * VISIBLE * look.size;
          for (var b = a + 1; b < count; b++) {
            var q = balls[b];
            var rq = q.radius * VISIBLE * look.size;
            var dx = q.x - p.x;
            var dy = q.y - p.y;
            var dist = Math.hypot(dx, dy) || 1e-4;
            var far = (rp + rq) * br.reach;
            if (dist >= far) continue;
            var core = (rp + rq) * 0.62;
            var force;
            if (dist < core) force = -60 * (core - dist);
            else {
              var u = (dist - core) / (far - core);
              force = pull * Math.min(rp, rq) * smoothstep(0, 0.6, u) * (1 - smoothstep(0.82, 1, u));
            }
            var nx = dx / dist;
            var ny = dy / dist;
            var mp = rp * rp + 0.05;
            var mq = rq * rq + 0.05;
            p.fx += (nx * force) / mp;
            p.fy += (ny * force) / mp;
            q.fx -= (nx * force) / mq;
            q.fy -= (ny * force) / mq;
          }
          var cdx = cursor.x - p.x;
          var cdy = cursor.y - p.y;
          var cdist = Math.hypot(cdx, cdy) || 1e-4;
          var cfar = (rp + cursorR) * br.reach;
          if (cdist < cfar) {
            var ccore = (rp + cursorR) * 0.62;
            var cf;
            if (cdist < ccore) cf = -140 * (ccore - cdist);
            else {
              var cu = (cdist - ccore) / (cfar - ccore);
              cf = pull * 0.6 * rp * smoothstep(0, 0.6, cu) * (1 - smoothstep(0.82, 1, cu));
            }
            p.fx += ((cdx / cdist) * cf) / (rp * rp + 0.05);
            p.fy += ((cdy / cdist) * cf) / (rp * rp + 0.05);
          }
        }

        for (var k = 0; k < count; k++) {
          var bl = balls[k];
          bl.vx += bl.fx * h;
          bl.vy += bl.fy * h;
          bl.x += bl.vx * h;
          bl.y += bl.vy * h;
          deform(bl, h);
          if (!Number.isFinite(bl.x + bl.y + bl.vx + bl.vy + bl.a + bl.b + bl.va + bl.vb)) {
            bl.x = bl.ax; bl.y = bl.ay; bl.vx = 0; bl.vy = 0;
            bl.a = 0; bl.b = 0; bl.va = 0; bl.vb = 0;
          }
        }
      }

      function moveCursor(dt, look) {
        var motion = MOTIONS[s.motionIdx].id;
        var tx, ty;
        if (pointer.inside) {
          tx = pointer.x;
          ty = pointer.y;
        } else {
          var outF = look.time === Infinity ? 1 : easeInOut((look.time - 0.75) / 1.3);
          if (motion === 'lava' || motion === 'drift') {
            var ap = anchor(idle, outF);
            tx = ap[0]; ty = ap[1];
          } else {
            var halfW = (s.animationSize * view.width) / view.height / 2;
            var halfH = s.animationSize / 2;
            tx = Math.cos(clock * s.speed * 1.4) * halfW * 0.3 * outF;
            ty = Math.sin(clock * s.speed * 1.4) * halfH * 0.3 * outF;
          }
        }
        if (!cursor.ready) { cursor.x = tx; cursor.y = ty; cursor.ready = true; }
        var follow = 1 - Math.pow(1 - clamp(s.hoverSmoothness, 0.001, 1), dt * 60);
        var nx = cursor.x + (tx - cursor.x) * follow;
        var ny = cursor.y + (ty - cursor.y) * follow;
        var blend = 1 - Math.exp(-dt / 0.05);
        cursor.vx += ((nx - cursor.x) / Math.max(dt, 1e-4) - cursor.vx) * blend;
        cursor.vy += ((ny - cursor.y) / Math.max(dt, 1e-4) - cursor.vy) * blend;
        cursor.x = nx;
        cursor.y = ny;
      }

      function burst(x, y) {
        var radius = s.animationSize * 0.45;
        for (var i = 0; i < s.ballCount; i++) {
          var ball = balls[i];
          var dx = ball.x - x;
          var dy = ball.y - y;
          var dist = Math.hypot(dx, dy) || 1e-4;
          if (dist > radius) continue;
          var falloff = Math.pow(1 - dist / radius, 1.2);
          var kick = 72 * falloff;
          ball.vx += (dx / dist) * kick - (dy / dist) * kick * 0.3;
          ball.vy += (dy / dist) * kick + (dx / dist) * kick * 0.3;
        }
        cursor.pulseVelocity += 9;
      }

      function shapeOf(body, arr, offset) {
        var m = Math.hypot(body.a, body.b);
        var c = Math.cosh(m);
        var k = m > 1e-6 ? Math.sinh(m) / m : 1;
        arr[offset] = c - k * body.a;
        arr[offset + 1] = -k * body.b;
        arr[offset + 2] = c + k * body.a;
        arr[offset + 3] = 0;
      }

      function draw() {
        var look = presence();
        var br = bridge();
        for (var i = 0; i < s.ballCount; i++) {
          var ball = balls[i];
          var r = ball.radius * look.size;
          ballData[i * 4] = ball.x;
          ballData[i * 4 + 1] = ball.y;
          ballData[i * 4 + 2] = r * r;
          ballData[i * 4 + 3] = 0;
          shapeOf(ball, shapeData, i * 4);
        }
        var cr = s.cursorBallSize * look.size * (1 + cursor.pulse);
        ballData[s.ballCount * 4] = cursor.x;
        ballData[s.ballCount * 4 + 1] = cursor.y;
        ballData[s.ballCount * 4 + 2] = cr * cr;
        ballData[s.ballCount * 4 + 3] = 1;
        shapeOf(cursor, shapeData, s.ballCount * 4);

        gl.useProgram(program);
        gl.bindVertexArray(vao);
        gl.uniform2f(loc.resolution, canvas.width, canvas.height);
        gl.uniform1f(loc.scale, s.animationSize / canvas.height);
        gl.uniform4fv(loc.balls, ballData);
        gl.uniform4fv(loc.shapes, shapeData);
        gl.uniform1i(loc.count, s.ballCount + 1);
        gl.uniform1f(loc.gamma, br.gamma);
        gl.uniform1f(loc.threshold, br.threshold);
        gl.uniform3fv(loc.color, theme.color);
        gl.uniform3fv(loc.cursorColor, theme.cursorColor);
        gl.uniform1i(loc.variant, VARIANTS[s.variantIdx].code);
        gl.uniform1f(loc.line, Math.max(0.25, s.lineWidth) * view.ratio);
        gl.uniform1f(loc.spacing, 0.28);
        gl.uniform1f(loc.rings, s.rings);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function frame(now) {
        raf = 0;
        if (lost || !visible || !pageVisible) return;
        if (resizePending) { resizePending = false; applyResize(); }
        var dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
        last = now;
        if (!s.paused && dt > 1e-4) {
          clock += dt;
          var look = presence();
          moveCursor(dt, look);
          var steps = Math.max(1, Math.ceil(dt / (1 / 240)));
          for (var i = 0; i < steps; i++) step(dt / steps, s.ballCount, look);
          deform(cursor, dt);
          cursor.pulseVelocity += (-170 * cursor.pulse - 2 * 0.42 * 13 * cursor.pulseVelocity) * dt;
          cursor.pulse = Math.max(-0.4, cursor.pulse + cursor.pulseVelocity * dt);
        }
        draw();
        if (!s.paused) raf = requestAnimationFrame(frame);
        else last = 0;
      }

      function wake() {
        if (raf || lost || !visible || !pageVisible) return;
        last = 0;
        raf = requestAnimationFrame(frame);
      }

      function onMove(event) {
        var pt = toWorld(event.clientX, event.clientY);
        pointer.x = pt.x; pointer.y = pt.y; pointer.inside = pt.inside;
      }
      function onDown(event) {
        if (event.button !== 0 || s.paused) return;
        var pt = toWorld(event.clientX, event.clientY);
        if (!pt.inside) return;
        burst(pt.x, pt.y);
        if (out) out('burst impulse at (' + pt.x.toFixed(1) + ', ' + pt.y.toFixed(1) + ')');
        wake();
      }
      function onLeave() { pointer.inside = false; }
      function onVisibility() { pageVisible = document.visibilityState !== 'hidden'; wake(); }
      function onLost(event) { event.preventDefault(); lost = true; cancelAnimationFrame(raf); raf = 0; }

      function onVariant() {
        s.variantIdx = (s.variantIdx + 1) % VARIANTS.length;
        syncLabel();
        if (out) out('variant: ' + VARIANTS[s.variantIdx].id);
        if (!raf && !lost) draw();
        wake();
      }
      function onMotion() {
        s.motionIdx = (s.motionIdx + 1) % MOTIONS.length;
        syncLabel();
        if (out) out('motion: ' + MOTIONS[s.motionIdx].id);
        wake();
      }
      function onGoo() {
        s.gooIdx = (s.gooIdx + 1) % gooes.length;
        syncLabel();
        if (out) out('gooeyness: ' + gooes[s.gooIdx].toFixed(2));
        if (!raf && !lost) draw();
        wake();
      }
      function onPause() {
        s.paused = !s.paused;
        syncLabel();
        if (out) out(s.paused ? 'simulation paused' : 'simulation running');
        wake();
      }

      btnVariant.addEventListener('click', onVariant);
      btnMotion.addEventListener('click', onMotion);
      btnGoo.addEventListener('click', onGoo);
      btnPause.addEventListener('click', onPause);
      box.addEventListener('pointerdown', onDown, { passive: true });
      window.addEventListener('pointermove', onMove, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave);
      document.addEventListener('visibilitychange', onVisibility);
      canvas.addEventListener('webglcontextlost', onLost);

      var resizeObs = new ResizeObserver(function () { resizePending = true; if (!raf && !lost) { applyResize(); draw(); } wake(); });
      resizeObs.observe(box);
      var interObs = new IntersectionObserver(function (entries) {
        visible = entries.some(function (e) { return e.isIntersecting; });
        wake();
      });
      interObs.observe(box);
      var themeObs = new MutationObserver(function () {
        theme = readTheme(parse);
        if (!raf && !lost) draw();
        wake();
      });
      themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class', 'data-pack', 'data-theme'] });

      syncLabel();
      applyResize();
      wake();

      return function cleanup() {
        cancelAnimationFrame(raf);
        resizeObs.disconnect();
        interObs.disconnect();
        themeObs.disconnect();
        btnVariant.removeEventListener('click', onVariant);
        btnMotion.removeEventListener('click', onMotion);
        btnGoo.removeEventListener('click', onGoo);
        btnPause.removeEventListener('click', onPause);
        box.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        document.documentElement.removeEventListener('pointerleave', onLeave);
        document.removeEventListener('visibilitychange', onVisibility);
        canvas.removeEventListener('webglcontextlost', onLost);
        if (!gl.isContextLost()) {
          gl.deleteBuffer(buffer);
          gl.deleteVertexArray(vao);
          gl.deleteProgram(program);
        }
      };
    }
  };
})();

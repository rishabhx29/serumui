/* SerumUI — Fluted Glass.
   WebGL2 reeded-glass pane: vertical cylindrical flutes refract the media
   beneath into magnified vertical slices with lenticular echoes, specular
   rib crests and dark seams. The pane's leading edge follows the pointer. */
(function (global) {
  'use strict';

  var VS = `#version 300 es
  in vec2 aPos;
  out vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }`;

  var FS = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 o;
  uniform sampler2D uTex;
  uniform vec2 uRes;
  uniform vec2 uImg;
  uniform float uEdge;
  uniform float uRibs;
  uniform float uStrength;
  uniform float uTime;
  uniform vec3 uAccent;

  vec2 coverUv(vec2 uv) {
    float ra = uRes.x / max(1.0, uRes.y);
    float ia = uImg.x / max(1.0, uImg.y);
    vec2 s = vec2(1.0);
    if (ra > ia) s.y = ia / ra;
    else s.x = ra / ia;
    return (uv - 0.5) * s + 0.5;
  }

  void main() {
    vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
    vec3 base = texture(uTex, coverUv(uv)).rgb;

    float pane = (uv.x - uEdge) / max(0.001, 1.0 - uEdge);
    if (uv.x < uEdge || pane > 1.0) {
      o = vec4(base, 1.0);
      return;
    }

    float ribs = uRibs;
    float phase = fract(pane * ribs);
    float x = phase * 2.0 - 1.0;

    // Lenticular echo + cylindrical lens magnification inside each rib.
    float echo = fract(pane * 3.2 + 0.04 * sin(uTime * 0.35)) * 0.56 + 0.14;
    float sx = mix(uv.x, echo + x * 0.052, uStrength);
    vec2 suv = coverUv(vec2(clamp(sx, 0.002, 0.998), uv.y));
    vec3 refr = texture(uTex, suv).rgb;

    // Vertical glass rib shading: bright crest, soft caustic highlight, dark seam.
    float crest = pow(max(0.0, 1.0 - abs(x - 0.42) * 1.55), 7.0);
    float seam = smoothstep(0.86, 1.0, abs(x));
    float micro = pow(max(0.0, 1.0 - abs(x + 0.34) * 2.2), 14.0);
    float rim = (1.0 - smoothstep(0.0, 0.055, uv.x - uEdge)) * 0.75;

    vec3 col = refr * (1.0 - seam * 0.28);
    col += vec3(0.95, 0.97, 1.0) * crest * 0.34;
    col += mix(vec3(1.0), uAccent, 0.35) * micro * 0.24;
    col += uAccent * seam * 0.10;
    col += vec3(1.0) * rim;
    // Slight frosted veil + edge falloff on the right.
    col = mix(col, mix(col, uAccent, 0.10), 0.16);
    col *= 1.0 - smoothstep(0.985, 1.0, uv.x) * 0.22;

    o = vec4(col, 1.0);
  }`;

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  function create(host, options) {
    var opts = Object.assign({
      src: 'assets/cyber.webp',
      ribs: 24,
      cover: 0.7,
      strength: 0.88,
      onStatus: null
    }, options || {});

    host.innerHTML =
      '<div class="v6-fg">' +
        '<canvas class="v6-fg-canvas" aria-label="Fluted glass refraction"></canvas>' +
        '<div class="v6-fg-tags"><span class="v6-fg-k">REEDED PANE · WEBGL</span>' +
          '<span class="v6-fg-k" id="v6FgMeta">RIBS 24 · COVER 70%</span></div>' +
        '<div class="v6-fg-title">Fluted<br><em>glass</em></div>' +
        '<div class="v6-fg-edge"></div>' +
      '</div>';

    var root = host.querySelector('.v6-fg');
    var canvas = host.querySelector('.v6-fg-canvas');
    var edgeEl = host.querySelector('.v6-fg-edge');
    var meta = host.querySelector('#v6FgMeta');
    var gl = canvas.getContext('webgl2', { alpha: false, antialias: true, preserveDrawingBuffer: true });

    var ribs = opts.ribs;
    var cover = opts.cover;
    var strength = opts.strength;
    var edgeTarget = 1 - cover;
    var edge = edgeTarget;
    var auto = true;
    var paused = false;
    var disposed = false;
    var raf = 0;
    var startMs = performance.now();
    var img = new Image();
    var prog = null, u = {}, tex = null, vao = null;

    function accent() {
      var cs = getComputedStyle(root);
      var s = cs.getPropertyValue('--accent').trim();
      if (s.charAt(0) === '#') {
        var n = parseInt(s.slice(1, 7), 16);
        if (!isNaN(n)) return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
      }
      var m = s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
      if (m) return [+m[1] / 255, +m[2] / 255, +m[3] / 255];
      return [0.88, 0.14, 0.14];
    }
    function emit() {
      if (opts.onStatus) opts.onStatus({ ribs: ribs, cover: Math.round(cover * 100), edge: edge });
      if (meta) meta.textContent = 'RIBS ' + ribs + ' · COVER ' + Math.round(cover * 100) + '%';
    }

    function syncSize() {
      var r = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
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
        var buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        var loc = gl.getAttribLocation(prog, 'aPos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        ['uTex','uRes','uImg','uEdge','uRibs','uStrength','uTime','uAccent'].forEach(function (k) {
          u[k] = gl.getUniformLocation(prog, k);
        });
        tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        return true;
      } catch (e) {
        console.warn('fluted glass GL unavailable:', e.message);
        prog = null;
        return false;
      }
    }

    function drawFallback() {
      var c = canvas.getContext('2d');
      if (!c) return;
      var w = canvas.width, h = canvas.height;
      c.clearRect(0, 0, w, h);
      if (img.complete && img.naturalWidth) {
        var s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        var iw = img.naturalWidth * s, ih = img.naturalHeight * s;
        c.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
      }
      var x0 = edge * w;
      var ribW = (w - x0) / ribs;
      for (var i = 0; i < ribs; i++) {
        var x = x0 + i * ribW;
        var g = c.createLinearGradient(x, 0, x + ribW, 0);
        g.addColorStop(0, 'rgba(0,0,0,.3)');
        g.addColorStop(0.42, 'rgba(255,255,255,.26)');
        g.addColorStop(0.75, 'rgba(255,255,255,.04)');
        g.addColorStop(1, 'rgba(0,0,0,.22)');
        c.fillStyle = g;
        c.fillRect(x, 0, ribW + 1, h);
      }
      c.fillStyle = 'rgba(255,255,255,.8)';
      c.fillRect(x0 - 1, 0, 2, h);
    }

    function draw(now) {
      syncSize();
      var t = (now - startMs) * 0.001;
      if (!prog) { drawFallback(); return; }
      var a = accent();
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (img.complete && img.naturalWidth) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      }
      gl.uniform1i(u.uTex, 0);
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform2f(u.uImg, img.naturalWidth || 1, img.naturalHeight || 1);
      gl.uniform1f(u.uEdge, edge);
      gl.uniform1f(u.uRibs, ribs);
      gl.uniform1f(u.uStrength, strength);
      gl.uniform1f(u.uTime, t);
      gl.uniform3f(u.uAccent, a[0], a[1], a[2]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function frame(now) {
      if (disposed) return;
      if (auto && !paused && !document.hidden) {
        edgeTarget = 0.12 + 0.34 * (0.5 + 0.5 * Math.sin((now - startMs) * 0.00055));
        cover = 1 - edgeTarget;
      }
      edge += (edgeTarget - edge) * 0.09;
      edgeEl.style.transform = 'translateX(' + (edge * 100).toFixed(2) + '%)';
      draw(now);
      emit();
      raf = requestAnimationFrame(frame);
    }

    root.addEventListener('pointermove', function (e) {
      var r = root.getBoundingClientRect();
      edgeTarget = Math.max(0.05, Math.min(0.75, (e.clientX - r.left) / r.width));
      cover = 1 - edgeTarget;
      auto = false;
    });

    initGl();
    img.src = opts.src;
    img.onload = function () { draw(performance.now()); };
    raf = requestAnimationFrame(frame);
    return {
      setRibs: function (n) { ribs = Math.max(6, Math.min(48, Math.round(n))); emit(); },
      setAuto: function (v) { auto = !!v; },
      setPaused: function (v) { paused = !!v; },
      refreshTheme: function () { draw(performance.now()); },
      dispose: function () { disposed = true; cancelAnimationFrame(raf); }
    };
  }

  global.SerumFlutedGlass = { create: create };
})(window);

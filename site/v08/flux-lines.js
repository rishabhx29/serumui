/* SerumUI — Round 08 WebGL2 demo: Flux Lines
 * Adapted from React Bits (FluxLines) via awesomebits.vercel.app (MIT).
 * Plain WebGL2, zero dependencies. Reads active Serum theme tokens. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var MAX_COLORS = 8;
  var FLOW_CYCLE = [
    { name: 'Down', v: [0, -1] },
    { name: 'Right', v: [1, 0] },
    { name: 'Up', v: [0, 1] },
    { name: 'Left', v: [-1, 0] }
  ];
  var SCALES = [1.2, 1.6, 2.1];

  var VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

  var FIELD = `
float hash(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float smin(float a, float b, float k) {
  float r = exp2(-a / k) + exp2(-b / k);
  return -k * log2(r);
}

float sinlerp(float a, float b, float w) {
  return mix(a, b, (sin(w * 3.14159265 - 3.14159265 / 2.0) + 1.0) / 2.0);
}

float vn(vec2 p, float s, float seed) {
  vec2 cellp = floor(p / s);
  vec2 relp = mod(p, s);
  float g1 = hash(vec3(cellp, seed));
  float g2 = hash(vec3(cellp.x + 1.0, cellp.y, seed));
  float g3 = hash(vec3(cellp.x + 1.0, cellp.y + 1.0, seed));
  float g4 = hash(vec3(cellp.x, cellp.y + 1.0, seed));
  float bx = sinlerp(g1, g2, relp.x / s);
  float tx = sinlerp(g4, g3, relp.x / s);
  return sinlerp(bx, tx, relp.y / s);
}

float dbn(vec2 p, float s, float seed) {
  float o = s / 2.0;
  float n0 = vn(p, s, seed);
  float n1 = vn(p + vec2(o, o), s, seed + 0.1);
  float n2 = vn(p + vec2(-o, o), s, seed + 0.2);
  float n3 = vn(p + vec2(o, -o), s, seed + 0.3);
  float n4 = vn(p + vec2(-o, -o), s, seed + 0.4);
  return (2.0 * n0 + 1.5 * n1 + 1.25 * n2 + 1.125 * n3 + n4) / 7.0;
}
`;

  var FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uFlow;
uniform float uSpeed;
uniform float uScale;
uniform float uTurbulence;
uniform float uFluidity;
uniform float uRimWidth;
uniform float uSharpness;
uniform float uShimmer;
uniform float uGlow;
uniform float uLine;
uniform float uMaxHalf;
uniform vec3 uColors[` + MAX_COLORS + `];
uniform int uColorCount;
uniform vec4 uMagnet;
uniform vec4 uSwirl;
uniform float uReveal;
uniform float uLight;
uniform float uOpaque;
uniform vec3 uBackground;
uniform float uOpacity;
out vec4 outColor;
${FIELD}

vec3 palette(float h) {
  float x = clamp(h, 0.0, 1.0) * float(uColorCount - 1);
  int i = int(floor(x));
  int j = min(i + 1, uColorCount - 1);
  return mix(uColors[i], uColors[j], smoothstep(0.0, 1.0, x - float(i)));
}

void main() {
  float ref = 700.0 / max(uScale, 0.05);
  vec2 frag = gl_FragCoord.xy;
  vec2 toMagnet = (frag - uMagnet.xy) / uResolution.y;
  float pull = uMagnet.z * exp(-dot(toMagnet, toMagnet) / (uMagnet.w * uMagnet.w));
  if (pull > 0.001) {
    float angle = pull * 0.55;
    float c = cos(angle);
    float s = sin(angle);
    frag = uMagnet.xy + mat2(c, s, -s, c) * (frag - uMagnet.xy);
  }
  if (uSwirl.w > 0.0) {
    vec2 d = frag - uSwirl.xy;
    float reach = uSwirl.z;
    float angle = uSwirl.w * exp(-dot(d, d) / (reach * reach));
    float c = cos(angle);
    float s = sin(angle);
    frag = uSwirl.xy + mat2(c, s, -s, c) * d;
  }
  vec2 p = frag / uResolution.y * ref;

  float spd = 200.0 * uSpeed;
  float t = uTime;
  vec2 dir = uFlow;
  vec2 perp = vec2(-dir.y, dir.x);
  float distort1 = vn(p + perp * (t * spd), 60.0, 10.0) * 50.0 * uTurbulence;
  float distort2 = vn(p - perp * (t * spd), 120.0, 15.0) * 100.0 * uTurbulence;
  float peaks = dbn(p + distort1 + dir * (t * spd * 0.5), 40.0, 1.0);
  float peaks2 = dbn(p + distort2 - dir * (t * spd * 0.5), 40.0, 0.0);
  float field = smin(peaks, peaks2, max(uFluidity, 0.001));

  float slope = length(vec2(dFdx(field), dFdy(field)));
  float gap = abs(field - 0.4);
  float pixels = gap / max(slope, 1e-6);
  float halfBand = max(uRimWidth, 0.001) * 0.5;
  float across = max(gap / halfBand, pixels / uMaxHalf);
  float band = 5.0 * uRimWidth * (1.0 - across);
  float reveal = smoothstep(0.2, 0.85, pull);
  float shimmer = vn(p + dir * (t * spd * 0.5), 60.0, 12.0) * uShimmer * (1.0 - reveal * 0.75);
  float lit = clamp(band - shimmer, 0.0, 1.0);
  float glow = pow(lit, uSharpness) * uGlow * (1.0 + reveal * 0.25);
  float core = uLine > 0.0 ? smoothstep(uLine + 0.75, uLine - 0.75, pixels) * max(smoothstep(0.08, 0.6, glow), reveal) : 0.0;
  float shine = clamp(glow, 0.0, 1.0);
  float energy = max(shine * shine, core * 0.85) * uReveal;

  float h = clamp(0.5 + (peaks - peaks2) * 0.8, 0.0, 1.0);
  vec3 tint = palette(h);

  if (uLight > 0.5) {
    float chroma = max(tint.r, max(tint.g, tint.b)) - min(tint.r, min(tint.g, tint.b));
    vec3 ink = mix(vec3(0.07, 0.07, 0.08), tint * 0.55, clamp(chroma * 1.6, 0.0, 1.0));
    float cover = energy * uOpacity;
    outColor = uOpaque > 0.5 ? vec4(mix(uBackground, ink, cover), 1.0) : vec4(ink * cover, cover);
    return;
  }

  vec3 light = tint * energy * uOpacity;
  outColor = uOpaque > 0.5 ? vec4(uBackground + light, 1.0) : vec4(light, max(light.r, max(light.g, light.b)));
}`;

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function compile(gl, type, source) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return sh;
    if (window.console && console.warn) console.warn('[flux-lines] shader compile failed:', gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }

  function link(gl) {
    var vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    var fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    var prog = gl.createProgram();
    if (!vs || !fs || !prog) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, 'aPosition');
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      if (window.console && console.warn) console.warn('[flux-lines] link failed:', gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return null;
    }
    var uniforms = {};
    var count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < count; i++) {
      var info = gl.getActiveUniform(prog, i);
      if (info) uniforms[info.name.replace('[0]', '')] = gl.getUniformLocation(prog, info.name);
    }
    return { program: prog, uniforms: uniforms };
  }

  function makeColorProbe() {
    var c = document.createElement('canvas');
    c.width = 1; c.height = 1;
    var ctx = c.getContext('2d', { willReadFrequently: true });
    var cache = {};
    return function (val, fallback) {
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

  function mix3(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  window.V04_DEMOS.flux_lines = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Flux lines WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Flux lines · Magnetic field contours</span>' +
              '<span class="v7-chip" data-chip-state>flow down · scale 1.6</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">FLUX LINES SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-flow>Flow: Down</button>' +
          '<button type="button" class="v7-btn" data-scale>Scale: 1.6</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>hover to bend the field lines with a magnet, click to swirl them · adapts to active Serum pack</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var flowBtn = root.querySelector('[data-flow]');
      var scaleBtn = root.querySelector('[data-scale]');
      var pauseBtn = root.querySelector('[data-pause]');
      var resetBtn = root.querySelector('[data-reset]');
      var chipState = root.querySelector('[data-chip-state]');
      var emit = typeof out === 'function' ? out : function () {};
      if (!box || !canvas) return function () {};

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
      } catch (e) { gl = null; }
      var linked = gl ? link(gl) : null;
      if (!gl || !linked) {
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable in this browser — Flux lines native Blood component remains available via <code>serumui.components.flux_lines</code>.</div>';
        emit('flux_lines · WebGL2 fallback active');
        return function () {};
      }
      var u = linked.uniforms;
      var buffer = gl.createBuffer();
      var vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      var parse = makeColorProbe();
      var palette = new Float32Array(MAX_COLORS * 3);
      var theme = {
        sig: '',
        light: 0,
        bg: [0.024, 0.024, 0.027],
        stops: [[0.878, 0.141, 0.141], [0.576, 0.729, 0.929]],
        count: 2
      };
      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var accent = cs.getPropertyValue('--accent').trim() || '#e02424';
        var linkC = cs.getPropertyValue('--link').trim() || '#93baed';
        var warn = cs.getPropertyValue('--warn').trim() || '#e0ae57';
        var bg = cs.getPropertyValue('--bg').trim() || '#060607';
        var sig = accent + '|' + linkC + '|' + warn + '|' + bg;
        if (sig === theme.sig) return false;
        theme.sig = sig;
        var acc = parse(accent, [0.878, 0.141, 0.141]);
        var lnk = parse(linkC, [0.576, 0.729, 0.929]);
        var wrn = parse(warn, [0.878, 0.682, 0.341]);
        var bgr = parse(bg, [0.024, 0.024, 0.027]);
        var luma = 0.2126 * bgr[0] + 0.7152 * bgr[1] + 0.0722 * bgr[2];
        theme.light = luma > 0.55 ? 1 : 0;
        theme.bg = bgr;
        theme.stops = [
          mix3(acc, [1, 1, 1], theme.light ? 0.0 : 0.04),
          mix3(acc, lnk, 0.5),
          lnk,
          wrn
        ];
        theme.count = theme.stops.length;
        palette.fill(0);
        for (var i = 0; i < theme.stops.length; i++) {
          palette[i * 3] = theme.stops[i][0];
          palette[i * 3 + 1] = theme.stops[i][1];
          palette[i * 3 + 2] = theme.stops[i][2];
        }
        return true;
      }
      readTheme();

      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var state = { paused: false, lost: false, visible: true, cleaned: false };
      var pointer = { x: 0, y: 0, inside: false };
      var magnet = { x: 0, y: 0, active: 0 };
      var swirl = { x: 0, y: 0, age: 10 };
      var settings = {
        speed: 0.5,
        scaleIdx: 1,
        scale: 1.6,
        turbulence: 1.0,
        fluidity: 0.1,
        rimWidth: 0.2,
        sharpness: 2.5,
        shimmer: 1.5,
        glow: 2.0,
        lineWidth: 1.0,
        flowIdx: 0,
        opacity: 1.0,
        mouseInteraction: true,
        mouseStrength: 1.0,
        mouseRadius: 0.35,
        mouseDampening: 0.15,
        clickSwirl: true
      };
      var time = 0;
      var raf = 0;
      var last = 0;

      function render() {
        if (state.lost || state.cleaned) return;
        readTheme();
        var ratio = canvas.width / Math.max(1, box.clientWidth);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.disable(gl.BLEND);
        gl.useProgram(linked.program);
        gl.bindVertexArray(vao);
        gl.uniform2f(u.uResolution, canvas.width, canvas.height);
        gl.uniform1f(u.uTime, time);
        gl.uniform2f(u.uFlow, FLOW_CYCLE[settings.flowIdx].v[0], FLOW_CYCLE[settings.flowIdx].v[1]);
        gl.uniform1f(u.uSpeed, settings.speed);
        gl.uniform1f(u.uScale, settings.scale);
        gl.uniform1f(u.uTurbulence, settings.turbulence);
        gl.uniform1f(u.uFluidity, settings.fluidity);
        gl.uniform1f(u.uRimWidth, settings.rimWidth);
        gl.uniform1f(u.uSharpness, settings.sharpness);
        gl.uniform1f(u.uShimmer, settings.shimmer);
        gl.uniform1f(u.uGlow, settings.glow);
        gl.uniform1f(u.uLine, settings.lineWidth * ratio * 0.5);
        gl.uniform1f(u.uMaxHalf, 28 * ratio);
        gl.uniform3fv(u.uColors, palette);
        gl.uniform1i(u.uColorCount, theme.count);
        gl.uniform4f(u.uMagnet, magnet.x, magnet.y, magnet.active * settings.mouseStrength, settings.mouseRadius);
        var age = swirl.age;
        var twist = 1.9 * Math.min(1, age / 0.23) * Math.exp(-Math.max(0, age - 0.23) * 1.1);
        gl.uniform4f(u.uSwirl, swirl.x, swirl.y, canvas.height * 0.22 * (1 + age * 0.5), age < 6 ? twist : 0);
        gl.uniform1f(u.uReveal, 1.0);
        gl.uniform1f(u.uLight, theme.light);
        gl.uniform1f(u.uOpaque, 0.0);
        gl.uniform3f(u.uBackground, theme.bg[0], theme.bg[1], theme.bg[2]);
        gl.uniform1f(u.uOpacity, settings.opacity);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function frame(now) {
        raf = 0;
        if (state.lost || state.cleaned || !state.visible || document.hidden || state.paused) return;
        var dt = last ? clamp((now - last) / 1000, 0.0005, 0.05) : 1 / 60;
        last = now;
        var motion = reduce ? 0 : 1;
        time += dt * motion;
        swirl.age += dt;

        var engaged = settings.mouseInteraction && pointer.inside;
        var follow = settings.mouseDampening > 0 ? 1 - Math.exp(-dt / settings.mouseDampening) : 1;
        if (engaged) {
          magnet.x += (pointer.x - magnet.x) * follow;
          magnet.y += (pointer.y - magnet.y) * follow;
        }
        var target = engaged ? 1 : 0;
        magnet.active += (target - magnet.active) * (1 - Math.exp(-dt / 0.3));
        if (Math.abs(target - magnet.active) < 0.001) magnet.active = target;

        render();
        var busy = motion > 0 || magnet.active !== target || (swirl.age < 6 && !reduce);
        if (busy) raf = requestAnimationFrame(frame);
        else last = 0;
      }

      function wake() {
        if (state.lost || state.cleaned || state.paused || !state.visible || document.hidden) return;
        if (!raf) raf = requestAnimationFrame(frame);
      }

      function resize() {
        if (state.lost || state.cleaned) return;
        var width = Math.max(1, box.clientWidth);
        var height = Math.max(1, box.clientHeight);
        var ratio = Math.min(window.devicePixelRatio || 1, 2);
        var pw = Math.max(1, Math.round(width * ratio));
        var ph = Math.max(1, Math.round(height * ratio));
        if (canvas.width !== pw || canvas.height !== ph) {
          canvas.width = pw;
          canvas.height = ph;
        }
        render();
        wake();
      }

      function locate(e) {
        var rect = box.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var ratio = canvas.width / Math.max(1, rect.width);
        pointer.inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
        pointer.x = x * ratio;
        pointer.y = (rect.height - y) * ratio;
        return { x: x, y: y, inside: pointer.inside };
      }

      function onMove(e) {
        var wasInside = pointer.inside;
        locate(e);
        if (pointer.inside && !wasInside && magnet.active < 0.05) {
          magnet.x = pointer.x;
          magnet.y = pointer.y;
        }
        if (state.paused) render();
        else wake();
      }
      function onDown(e) {
        var p = locate(e);
        if (state.paused) return;
        if (!p.inside) return;
        if (settings.clickSwirl && !reduce) {
          swirl.x = pointer.x;
          swirl.y = pointer.y;
          swirl.age = 0;
          emit('flux_lines · swirl at ' + Math.round(p.x) + ',' + Math.round(p.y) + ' · flow ' + FLOW_CYCLE[settings.flowIdx].name.toLowerCase());
        } else {
          emit('flux_lines · flow ' + FLOW_CYCLE[settings.flowIdx].name.toLowerCase());
        }
        wake();
      }
      function onLeave() {
        pointer.inside = false;
        wake();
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
        emit('flux_lines · WebGL context lost');
      }

      function updateChip() {
        if (chipState) chipState.textContent = 'flow ' + FLOW_CYCLE[settings.flowIdx].name.toLowerCase() + ' · scale ' + settings.scale.toFixed(1);
        if (flowBtn) flowBtn.textContent = 'Flow: ' + FLOW_CYCLE[settings.flowIdx].name;
        if (scaleBtn) scaleBtn.textContent = 'Scale: ' + settings.scale.toFixed(1);
        if (pauseBtn) {
          pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', state.paused);
        }
      }
      function onFlow() {
        settings.flowIdx = (settings.flowIdx + 1) % FLOW_CYCLE.length;
        updateChip();
        render();
        emit('flux_lines · flow ' + FLOW_CYCLE[settings.flowIdx].name.toLowerCase());
      }
      function onScale() {
        settings.scaleIdx = (settings.scaleIdx + 1) % SCALES.length;
        settings.scale = SCALES[settings.scaleIdx];
        updateChip();
        render();
        emit('flux_lines · scale ' + settings.scale.toFixed(1));
      }
      function onPause() {
        state.paused = !state.paused;
        if (state.paused) {
          cancelAnimationFrame(raf);
          raf = 0;
        } else {
          last = 0;
          wake();
        }
        updateChip();
        emit('flux_lines · ' + (state.paused ? 'paused' : 'running'));
      }
      function onReset() {
        settings.flowIdx = 0;
        settings.scaleIdx = 1;
        settings.scale = 1.6;
        time = 0;
        swirl.x = 0; swirl.y = 0; swirl.age = 10;
        magnet.active = 0;
        pointer.inside = false;
        state.paused = false;
        last = 0;
        readTheme();
        updateChip();
        render();
        wake();
        emit('flux_lines · reset');
      }

      var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function () { resize(); }) : null;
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
        ? new MutationObserver(function () { if (readTheme() && state.paused) render(); })
        : null;
      if (mo) {
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'class', 'style'] });
        if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'class', 'style'] });
      }
      var themeTimer = setInterval(function () {
        if (readTheme() && state.paused) render();
      }, 600);

      box.addEventListener('pointermove', onMove, { passive: true });
      box.addEventListener('pointerdown', onDown, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);
      document.addEventListener('visibilitychange', onVisibility);
      if (flowBtn) flowBtn.addEventListener('click', onFlow);
      if (scaleBtn) scaleBtn.addEventListener('click', onScale);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      updateChip();
      resize();
      emit('flux_lines · ready · hover to magnetise, click to swirl');

      return function cleanup() {
        if (state.cleaned) return;
        state.cleaned = true;
        cancelAnimationFrame(raf);
        raf = 0;
        clearInterval(themeTimer);
        if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
        if (io) io.disconnect();
        if (mo) mo.disconnect();
        box.removeEventListener('pointermove', onMove);
        box.removeEventListener('pointerdown', onDown);
        box.removeEventListener('pointerleave', onLeave);
        canvas.removeEventListener('webglcontextlost', onLost);
        document.removeEventListener('visibilitychange', onVisibility);
        if (flowBtn) flowBtn.removeEventListener('click', onFlow);
        if (scaleBtn) scaleBtn.removeEventListener('click', onScale);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          gl.deleteProgram(linked.program);
          gl.deleteBuffer(buffer);
          gl.deleteVertexArray(vao);
        }
      };
    }
  };
})();

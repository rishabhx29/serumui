/* SerumUI — Round 07 WebGL2 demo: Ferrofluid
 * Adapted from React Bits (Ferrofluid) via awesomebits.vercel.app (MIT).
 * Plain WebGL2 3-pass raymarched heightfield, zero dependencies. */
(function () {
  'use strict';
  window.V04_DEMOS = window.V04_DEMOS || {};

  var CELL = 1 / 3;
  var BOUND_CELL = 1;
  var INTRO_SECONDS = 1.8;
  var FOV = (38 * Math.PI) / 180;

  var VERTEX = '#version 300 es\n' +
    'in vec2 aPosition;\n' +
    'void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }';

  var SIM_FRAGMENT = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform sampler2D uState;\n' +
    'uniform vec2 uGridOrigin;\n' +
    'uniform float uCell;\n' +
    'uniform float uDt;\n' +
    'uniform float uTime;\n' +
    'uniform vec2 uFlow;\n' +
    'uniform float uTurbulence;\n' +
    'uniform float uMagnetism;\n' +
    'uniform float uFieldScale;\n' +
    'uniform vec2 uSeed;\n' +
    'uniform vec4 uCursor;\n' +
    'uniform vec4 uPulse;\n' +
    'uniform float uPulseSpeed;\n' +
    'uniform float uPulseWidth;\n' +
    'uniform vec3 uIntro;\n' +
    'uniform float uSpikeHeight;\n' +
    'uniform float uMound;\n' +
    'uniform float uStiffness;\n' +
    'uniform float uDamping;\n' +
    'uniform float uSettle;\n' +
    'out vec4 outState;\n' +
    'float hash(vec2 p) {\n' +
    '  vec3 p3 = fract(vec3(p.xyx) * 0.1031);\n' +
    '  p3 += dot(p3, p3.yzx + 33.33);\n' +
    '  return fract((p3.x + p3.y) * p3.z);\n' +
    '}\n' +
    'float noise(vec2 p) {\n' +
    '  vec2 i = floor(p); vec2 f = fract(p);\n' +
    '  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);\n' +
    '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),\n' +
    '             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);\n' +
    '}\n' +
    'float flowField(vec2 p) {\n' +
    '  vec2 q = p / uFieldScale + uSeed;\n' +
    '  vec2 drift = uFlow * uTime * 0.55;\n' +
    '  vec2 warp = vec2(noise(q * 0.6 + vec2(uTime * 0.07, 3.1)), noise(q * 0.6 - vec2(7.3, uTime * 0.06))) - 0.5;\n' +
    '  vec2 r = q + warp * 1.8 * uTurbulence - drift;\n' +
    '  float n = noise(r) * 0.65 + noise(r * 2.03 + 11.7 - drift * 0.5) * 0.35;\n' +
    '  return smoothstep(0.42, 0.86, n);\n' +
    '}\n' +
    'void main() {\n' +
    '  vec2 texel = floor(gl_FragCoord.xy);\n' +
    '  vec2 p = uGridOrigin + (texel + 0.5) * uCell;\n' +
    '  vec4 prev = texelFetch(uState, ivec2(texel), 0);\n' +
    '  float swell = flowField(p);\n' +
    '  float field = uMagnetism * (0.04 + swell * swell);\n' +
    '  vec2 dc = p - uCursor.xy;\n' +
    '  float falloff = dot(dc, dc) / (uCursor.w * uCursor.w);\n' +
    '  field += uCursor.z * exp(-falloff);\n' +
    '  float mound = uCursor.z * exp(-falloff / 2.2);\n' +
    '  if (uPulse.w > 0.0) {\n' +
    '    float ring = length(p - uPulse.xy) - uPulse.z * uPulseSpeed;\n' +
    '    float env = smoothstep(0.0, 0.08, uPulse.z) * exp(-uPulse.z * 1.1);\n' +
    '    field += uPulse.w * env * exp(-ring * ring / (uPulseWidth * uPulseWidth));\n' +
    '  }\n' +
    '  float front = clamp((uIntro.z - length(p - uIntro.xy)) / 3.0, 0.0, 1.0);\n' +
    '  front = front * front * (3.0 - 2.0 * front);\n' +
    '  float target = uSpikeHeight * min(pow(max(field * front - 0.04, 0.0), 1.6), 1.0);\n' +
    '  float height = prev.x;\n' +
    '  float velocity = prev.y;\n' +
    '  if (uSettle > 0.5) {\n' +
    '    height = target; velocity = 0.0;\n' +
    '  } else {\n' +
    '    float steps = ceil(uDt / 0.008);\n' +
    '    float h = uDt / steps;\n' +
    '    for (int k = 0; k < 8; k++) {\n' +
    '      if (float(k) >= steps) break;\n' +
    '      velocity += (uStiffness * (target - height) - uDamping * velocity) * h;\n' +
    '      height += velocity * h;\n' +
    '    }\n' +
    '    if (height < 0.0) { height = 0.0; velocity = max(velocity, 0.0); }\n' +
    '  }\n' +
    '  outState = vec4(height, velocity, mound * front * uMound, 1.0);\n' +
    '}';

  var BOUND_FRAGMENT = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform sampler2D uState;\n' +
    'uniform vec2 uGridOrigin;\n' +
    'uniform float uCell;\n' +
    'uniform vec2 uStateSize;\n' +
    'uniform float uBoundCell;\n' +
    'out vec4 outBound;\n' +
    'void main() {\n' +
    '  vec2 center = uGridOrigin + (floor(gl_FragCoord.xy) + 0.5) * uBoundCell;\n' +
    '  vec2 base = floor((center - uGridOrigin) / uCell);\n' +
    '  float top = 0.0; float peak = 0.0;\n' +
    '  for (int y = -4; y <= 4; y++) {\n' +
    '    for (int x = -4; x <= 4; x++) {\n' +
    '      vec2 texel = clamp(base + vec2(float(x), float(y)), vec2(0.0), uStateSize - 1.0);\n' +
    '      vec4 s = texelFetch(uState, ivec2(texel), 0);\n' +
    '      top = max(top, max(s.x, 0.0) * 1.05 + s.z);\n' +
    '      peak = max(peak, s.x);\n' +
    '    }\n' +
    '  }\n' +
    '  outBound = vec4(top, peak, 0.0, 1.0);\n' +
    '}';

  var RENDER_FRAGMENT = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform sampler2D uField;\n' +
    'uniform sampler2D uBound;\n' +
    'uniform vec2 uGridOrigin;\n' +
    'uniform vec2 uGridSpan;\n' +
    'uniform vec2 uBoundSpan;\n' +
    'uniform float uCellSize;\n' +
    'uniform vec2 uResolution;\n' +
    'uniform vec3 uCamera;\n' +
    'uniform vec3 uForward;\n' +
    'uniform vec3 uUpward;\n' +
    'uniform float uTanHalf;\n' +
    'uniform float uPixelAngle;\n' +
    'uniform float uFar;\n' +
    'uniform float uFogStart;\n' +
    'uniform float uTop;\n' +
    'uniform float uBottom;\n' +
    'uniform float uTime;\n' +
    'uniform vec4 uCursor;\n' +
    'uniform float uMound;\n' +
    'uniform float uRound;\n' +
    'uniform float uSpan;\n' +
    'uniform float uExponent;\n' +
    'uniform float uWarp;\n' +
    'uniform vec3 uKey;\n' +
    'uniform vec3 uStrip;\n' +
    'uniform vec3 uFill;\n' +
    'uniform float uExposure;\n' +
    'uniform float uLight;\n' +
    'uniform vec3 uBase;\n' +
    'out vec4 outColor;\n' +
    'const float G = 7.2551975;\n' +
    'const vec2 E1 = vec2(0.8660254, 0.5);\n' +
    'const vec2 E2 = vec2(-0.8660254, 0.5);\n' +
    'const vec2 E3 = vec2(0.0, -1.0);\n' +
    'const mat2 TURN = mat2(0.9902681, 0.1391731, -0.1391731, 0.9902681);\n' +
    'const float F0 = 0.06;\n' +
    'vec3 mound(vec2 p) {\n' +
    '  vec2 d = p - uCursor.xy;\n' +
    '  float inv = 1.0 / (uCursor.w * uCursor.w * 2.2);\n' +
    '  float e = uCursor.z * exp(-dot(d, d) * inv);\n' +
    '  return vec3(e, -2.0 * inv * e * d) * uMound;\n' +
    '}\n' +
    'vec2 lattice(vec2 p) {\n' +
    '  vec2 q = TURN * p;\n' +
    '  float t = uTime * 0.35;\n' +
    '  return q + uWarp * vec2(sin(q.y * 0.9 + t), cos(q.x * 0.8 - t * 0.8));\n' +
    '}\n' +
    'float detail(float t) {\n' +
    '  return smoothstep(3.0, 8.0, 1.0 / max(t * uPixelAngle, 1e-5)) * (1.0 - smoothstep(uFogStart, mix(uFogStart, uFar, 0.7), t));\n' +
    '}\n' +
    'float profile(float u, out float rate) {\n' +
    '  float root = sqrt(max(1.0 - u, 0.0) + uRound * uRound);\n' +
    '  rate = 0.5 / (uSpan * root);\n' +
    '  return clamp(1.0 - (root - uRound) / uSpan, 0.0, 1.0);\n' +
    '}\n' +
    'float spikes(vec2 p, float a, float rise, out float clearance) {\n' +
    '  clearance = 10.0;\n' +
    '  if (a < 0.002) return 0.0;\n' +
    '  vec2 q = lattice(p);\n' +
    '  float u = (cos(G * dot(E1, q)) + cos(G * dot(E2, q)) + cos(G * dot(E3, q)) + 1.5) / 4.5;\n' +
    '  if (a > 0.05) {\n' +
    '    float root = uRound + (1.0 - pow(clamp(rise / a, 0.0, 1.0), 1.0 / uExponent)) * uSpan;\n' +
    '    clearance = sqrt(max(1.0 - u, 0.0) / 8.77) - sqrt(max(root * root - uRound * uRound, 0.0) / 8.77);\n' +
    '  }\n' +
    '  float rate;\n' +
    '  return a * pow(profile(u, rate), uExponent);\n' +
    '}\n' +
    'vec2 spikesSlope(vec2 p, float a, vec2 aSlope) {\n' +
    '  if (a < 0.002) return vec2(0.0);\n' +
    '  vec2 q = lattice(p);\n' +
    '  float c1 = G * dot(E1, q); float c2 = G * dot(E2, q); float c3 = G * dot(E3, q);\n' +
    '  float u = (cos(c1) + cos(c2) + cos(c3) + 1.5) / 4.5;\n' +
    '  vec2 du = -(G / 4.5) * (sin(c1) * E1 + sin(c2) * E2 + sin(c3) * E3) * TURN;\n' +
    '  float rate;\n' +
    '  float s = max(profile(u, rate), 1e-4);\n' +
    '  float shape = pow(s, uExponent);\n' +
    '  return a * uExponent * shape / s * rate * du + aSlope * shape;\n' +
    '}\n' +
    'float surface(vec2 p, float z, float t, out float clearance) {\n' +
    '  vec4 f = texture(uField, (p - uGridOrigin) / uGridSpan);\n' +
    '  return f.z + spikes(p, f.x * detail(t), z - f.z, clearance);\n' +
    '}\n' +
    'vec2 bound(vec2 p) { return texture(uBound, (p - uGridOrigin) / uBoundSpan).rg; }\n' +
    'float panel(vec3 r, vec3 dir, vec3 up, vec2 extent, float soft) {\n' +
    '  vec3 side = normalize(cross(dir, up));\n' +
    '  vec3 top = cross(side, dir);\n' +
    '  float facing = dot(r, dir);\n' +
    '  if (facing <= 0.0) return 0.0;\n' +
    '  vec2 q = vec2(dot(r, side), dot(r, top)) / facing;\n' +
    '  vec2 e = smoothstep(extent + soft, extent - soft, abs(q));\n' +
    '  return e.x * e.y;\n' +
    '}\n' +
    'vec3 studio(vec3 r, vec3 rd, float soft) {\n' +
    '  vec3 z = vec3(0.0, 0.0, 1.0);\n' +
    '  vec3 col = uKey * 4.2 * panel(r, normalize(vec3(-0.3, -0.5, 0.81)), z, vec2(0.36, 0.22), 0.08 + soft);\n' +
    '  col += uStrip * 1.5 * panel(r, normalize(vec3(-0.9, -0.2, 0.38)), z, vec2(0.12, 0.7), 0.07 + soft);\n' +
    '  col += uStrip * 1.5 * panel(r, normalize(vec3(0.9, -0.1, 0.42)), z, vec2(0.12, 0.7), 0.07 + soft);\n' +
    '  float lift = asin(clamp(r.z, -1.0, 1.0)) - asin(clamp(-rd.z, -1.0, 1.0));\n' +
    '  col += uFill * 0.48 * smoothstep(0.08 - soft, 0.7 + soft, lift) * smoothstep(1.6, 1.0, lift);\n' +
    '  return col;\n' +
    '}\n' +
    'void main() {\n' +
    '  vec2 ndc = (gl_FragCoord.xy - 0.5 * uResolution) / (0.5 * uResolution.y);\n' +
    '  vec3 side = normalize(cross(uForward, uUpward));\n' +
    '  vec3 rd = normalize(uForward + (ndc.x * side + ndc.y * uUpward) * uTanHalf);\n' +
    '  if (rd.z > -0.004) { outColor = vec4(uBase, 1.0); return; }\n' +
    '  float tTop = max((uTop - uCamera.z) / rd.z, 0.0);\n' +
    '  float tEnd = min((uBottom - uCamera.z) / rd.z, uFar);\n' +
    '  if (tTop >= tEnd) { outColor = vec4(uBase, 1.0); return; }\n' +
    '  float sink = max(-rd.z, 0.2);\n' +
    '  float glide = max(length(rd.xy), 0.05);\n' +
    '  float chunk = 0.9 / glide;\n' +
    '  float t = tEnd; float tPrev = tEnd;\n' +
    '  bool found = false; bool smoothHit = false;\n' +
    '  float t0 = tTop;\n' +
    '  vec2 b0 = bound(uCamera.xy + rd.xy * t0);\n' +
    '  for (int c = 0; c < 56; c++) {\n' +
    '    if (t0 >= tEnd) break;\n' +
    '    float t1 = min(t0 + chunk, tEnd);\n' +
    '    vec2 b1 = bound(uCamera.xy + rd.xy * t1);\n' +
    '    float b = max(b0.x, b1.x) + 0.03;\n' +
    '    float z1 = uCamera.z + rd.z * t1;\n' +
    '    if (z1 > b) { t0 = t1; b0 = b1; continue; }\n' +
    '    float tt = max(t0, (b - uCamera.z) / rd.z);\n' +
    '    if (max(b0.y, b1.y) < 0.002) {\n' +
    '      for (int k = 0; k < 3; k++) {\n' +
    '        vec3 probe = uCamera + rd * tt;\n' +
    '        tt += (probe.z - mound(probe.xy).x) / sink * 0.95;\n' +
    '      }\n' +
    '      if (tt <= t1 + 0.02 || t1 >= tEnd) { t = tt; smoothHit = true; break; }\n' +
    '      t0 = t1; b0 = b1; continue;\n' +
    '    }\n' +
    '    float tp = tt;\n' +
    '    for (int k = 0; k < 44; k++) {\n' +
    '      vec3 pos = uCamera + rd * tt;\n' +
    '      float clearance;\n' +
    '      float gap = pos.z - surface(pos.xy, pos.z, tt, clearance);\n' +
    '      if (gap < 0.0) { found = true; break; }\n' +
    '      tp = tt;\n' +
    '      float pixel = tt * uPixelAngle;\n' +
    '      float limit = pos.z > bound(pos.xy).x + 0.02 ? 0.6 / glide : max(clearance * 0.9, pixel) / glide;\n' +
    '      tt += max(min(gap * 0.75 / sink, limit), pixel);\n' +
    '      if (tt > t1) break;\n' +
    '    }\n' +
    '    if (found) { t = tt; tPrev = tp; break; }\n' +
    '    t0 = t1; b0 = b1;\n' +
    '  }\n' +
    '  vec3 pos; vec2 slope;\n' +
    '  if (smoothHit || !found) {\n' +
    '    pos = uCamera + rd * t;\n' +
    '    slope = mound(pos.xy).yz;\n' +
    '  } else {\n' +
    '    float lo = tPrev; float hi = t;\n' +
    '    for (int k = 0; k < 4; k++) {\n' +
    '      float mid = 0.5 * (lo + hi);\n' +
    '      vec3 probe = uCamera + rd * mid;\n' +
    '      float clearance;\n' +
    '      if (probe.z - surface(probe.xy, probe.z, mid, clearance) < 0.0) hi = mid; else lo = mid;\n' +
    '    }\n' +
    '    t = hi; pos = uCamera + rd * t;\n' +
    '    vec2 uv = (pos.xy - uGridOrigin) / uGridSpan;\n' +
    '    vec2 step = uCellSize / uGridSpan;\n' +
    '    float fade = detail(t);\n' +
    '    float a = texture(uField, uv).x * fade;\n' +
    '    vec2 aSlope = vec2(\n' +
    '      texture(uField, uv + vec2(step.x, 0.0)).x - texture(uField, uv - vec2(step.x, 0.0)).x,\n' +
    '      texture(uField, uv + vec2(0.0, step.y)).x - texture(uField, uv - vec2(0.0, step.y)).x\n' +
    '    ) * fade / (2.0 * uCellSize);\n' +
    '    slope = mound(pos.xy).yz + spikesSlope(pos.xy, a, aSlope);\n' +
    '  }\n' +
    '  vec3 n = normalize(vec3(-slope, 1.0));\n' +
    '  vec3 r = reflect(rd, n);\n' +
    '  float soft = length(fwidth(r)) * 0.6;\n' +
    '  float facing = max(dot(n, -rd), 0.0);\n' +
    '  float fresnel = F0 + (1.0 - F0) * pow(1.0 - facing, 5.0);\n' +
    '  float rim = pow(1.0 - clamp(abs(dot(rd, n)), 0.0, 1.0), 3.0) * smoothstep(0.85, 0.4, n.z);\n' +
    '  float dist = 1.0 - smoothstep(uFogStart, uFar, t);\n' +
    '  if (uLight > 0.5) {\n' +
    '    vec3 key = normalize(vec3(-0.45, -0.55, 0.7));\n' +
    '    float lambert = clamp(dot(n, key) / key.z, 0.0, 1.0);\n' +
    '    float diffuse = mix(0.62, 1.0, lambert);\n' +
    '    float room = mix(0.3, 1.0, smoothstep(-0.25, 0.3, r.z)) - 0.3 * rim;\n' +
    '    float lum = mix(diffuse, room, fresnel);\n' +
    '    lum = 1.0 - (1.0 - lum) * clamp(uExposure / 3.0, 0.0, 1.5);\n' +
    '    vec3 shadow = mix(vec3(0.08), uStrip, 0.45);\n' +
    '    vec3 paper = mix(shadow, vec3(1.0), clamp(lum, 0.0, 1.0));\n' +
    '    outColor = vec4(mix(uBase, paper, dist), 1.0);\n' +
    '    return;\n' +
    '  }\n' +
    '  vec3 shine = 1.0 - exp(-(studio(r, rd, soft) * fresnel + uFill * rim * 0.4) * uExposure);\n' +
    '  outColor = vec4(clamp(uBase + shine * dist, 0.0, 1.0), 1.0);\n' +
    '}';

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function shapeOf(sharpness) {
    var edge = clamp((sharpness - 1) / 4, 0, 1);
    var round = 1 - edge * 0.7;
    var exponent = 1.05 + edge * 1.2;
    return { round: round, exponent: exponent, span: Math.sqrt(1 + round * round) - round };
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

  window.V04_DEMOS.ferrofluid = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" data-box style="cursor:crosshair">' +
            '<canvas data-canvas aria-label="Ferrofluid raymarched WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Ferrofluid · 3-Pass Raymarch</span>' +
              '<span class="v7-chip" data-chip-state>Balanced spikes</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">FERROFLUID SHADER</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" data-sharp>Spikes: Crisp</button>' +
          '<button type="button" class="v7-btn" data-pause>Pause</button>' +
          '<button type="button" class="v7-btn" data-reset>Reset</button>' +
        '</div>' +
        '<div class="v7-out" data-out>hover to pull magnetic mound · click to launch shockwave ring</div>' +
      '</div>';
    },
    mount: function (root, out) {
      var box = root.querySelector('[data-box]');
      var canvas = root.querySelector('[data-canvas]');
      var sharpBtn = root.querySelector('[data-sharp]');
      var pauseBtn = root.querySelector('[data-pause]');
      var resetBtn = root.querySelector('[data-reset]');
      var chipState = root.querySelector('[data-chip-state]');
      var emit = typeof out === 'function' ? out : function () {};

      if (!box || !canvas) return function () {};

      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false });
      } catch (e) { gl = null; }
      var sim = gl ? link(gl, SIM_FRAGMENT) : null;
      var bounds = gl ? link(gl, BOUND_FRAGMENT) : null;
      var rend = gl ? link(gl, RENDER_FRAGMENT) : null;
      if (!gl || !sim || !bounds || !rend) {
        box.innerHTML = '<div class="v7-note" style="padding:48px 20px">WebGL2 unavailable — Ferrofluid native Blood component remains available via <code>serumui.components.ferrofluid</code>.</div>';
        emit('ferrofluid · WebGL2 fallback active');
        return function () {};
      }

      var floatTargets = Boolean(gl.getExtension('EXT_color_buffer_float'));
      var buffer = gl.createBuffer();
      var vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      function makeTarget(w, h, filter) {
        var tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        if (floatTargets) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        var fb = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return { tex: tex, fb: fb };
      }
      function dropTarget(t) {
        if (!t) return;
        gl.deleteTexture(t.tex);
        gl.deleteFramebuffer(t.fb);
      }

      var parse = makeColorProbe();
      var theme = { key: [1, 1, 1], strip: [0.6, 0.8, 1], fill: [0.9, 0.5, 0.3], base: [0.07, 0.06, 0.09], light: 0, sig: '' };
      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var text = cs.getPropertyValue('--text').trim() || '#f4f4f8';
        var accent = cs.getPropertyValue('--accent').trim() || '#6c5ce7';
        var linkC = cs.getPropertyValue('--link').trim() || '#00d2ff';
        var bg = cs.getPropertyValue('--bg').trim() || '#0b0c10';
        var sig = text + '|' + accent + '|' + linkC + '|' + bg;
        if (sig === theme.sig) return;
        theme.sig = sig;
        var bRgb = parse(bg, [0.07, 0.06, 0.09]);
        var tRgb = parse(text, [1, 1, 1]);
        var aRgb = parse(accent, [0.55, 0.45, 1]);
        var lRgb = parse(linkC, [0.3, 0.85, 1]);
        theme.base = bRgb;
        theme.light = (0.2126 * bRgb[0] + 0.7152 * bRgb[1] + 0.0722 * bRgb[2]) > 0.55 ? 1 : 0;
        theme.key = tRgb;
        theme.strip = lRgb;
        theme.fill = aRgb;
      }

      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var tanHalf = Math.tan(FOV / 2);
      var view = { w: 1, h: 1, worldH: 10, reach: 1 };
      var camera = { x: 0, y: 0, z: 1, fwd: [0, 1, 0], up: [0, 0, 1], far: 10, dist: 4 };
      var grid = { w: 0, h: 0, ox: 0, oy: 0, bw: 0, bh: 0 };
      var states = [];
      var boundTarget = null;
      var cur = 0;
      var settle = true;
      var ptr = { x: 0, y: 0, inside: false };
      var cursor = { x: 0, y: 0, strength: 0 };
      var pulse = { x: 0, y: 0, age: 10 };
      var state = {
        wander: 0,
        presence: reduced ? 1 : 0,
        sharpness: 2.8,
        paused: false,
        lost: false,
        visible: true
      };
      var shape = shapeOf(state.sharpness);
      var raf = 0;
      var last = 0;
      var themeTimer = 0;

      function updateUI() {
        var label = state.sharpness > 3.2 ? 'Sharp' : state.sharpness > 2.0 ? 'Crisp' : 'Liquid';
        if (sharpBtn) sharpBtn.textContent = 'Spikes: ' + label;
        if (chipState) chipState.textContent = label + ' spikes';
        if (pauseBtn) {
          pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
          pauseBtn.classList.toggle('on', state.paused);
        }
      }

      function castRay(x, y) {
        var aspect = view.w / Math.max(1, view.h);
        var sx = x * aspect * tanHalf;
        var sy = y * tanHalf;
        var dx = camera.fwd[0] + sx;
        var dy = camera.fwd[1] + sy * camera.up[1];
        var dz = camera.fwd[2] + sy * camera.up[2];
        var len = Math.hypot(dx, dy, dz) || 1;
        return [dx / len, dy / len, dz / len];
      }

      function groundAt(x, y) {
        var r = castRay(x, y);
        var t = r[2] < -0.004 ? Math.min(-camera.z / r[2], camera.far) : camera.far;
        return [camera.x + r[0] * t, camera.y + r[1] * t];
      }

      function layout() {
        var w = Math.max(1, box.clientWidth);
        var h = Math.max(1, box.clientHeight);
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(1, Math.round(w * dpr));
        canvas.height = Math.max(1, Math.round(h * dpr));
        view.w = canvas.width;
        view.h = canvas.height;
        view.worldH = 22 / 1.65;
        var pitch = ((90 - 48) * Math.PI) / 180;
        var dist = view.worldH / (2 * tanHalf);
        camera.fwd = [0, Math.cos(pitch), -Math.sin(pitch)];
        camera.up = [0, Math.sin(pitch), Math.cos(pitch)];
        camera.x = 0;
        camera.y = -dist * Math.cos(pitch);
        camera.z = dist * Math.sin(pitch);
        camera.far = dist * 2.5;
        camera.dist = dist;
        var corners = [groundAt(-1, -1), groundAt(1, -1), groundAt(-1, 1), groundAt(1, 1), groundAt(0, 1)];
        var xs = corners.map(function (c) { return c[0]; });
        var ys = corners.map(function (c) { return c[1]; });
        var minX = Math.min.apply(null, xs) - 3;
        var maxX = Math.max.apply(null, xs) + 3;
        var minY = Math.min.apply(null, ys) - 3;
        var maxY = Math.max.apply(null, ys) + 3;
        view.reach = Math.max.apply(null, corners.map(function (c) { return Math.hypot(c[0], c[1]); })) + 4;
        var gw = Math.min(180, Math.ceil((maxX - minX) / CELL) + 2);
        var gh = Math.min(140, Math.ceil((maxY - minY) / CELL) + 2);
        grid.ox = minX; grid.oy = minY;
        if (gw !== grid.w || gh !== grid.h) {
          states.forEach(dropTarget);
          dropTarget(boundTarget);
          states = [makeTarget(gw, gh, gl.LINEAR), makeTarget(gw, gh, gl.LINEAR)];
          grid.w = gw; grid.h = gh;
          grid.bw = Math.ceil((gw * CELL) / BOUND_CELL);
          grid.bh = Math.ceil((gh * CELL) / BOUND_CELL);
          boundTarget = makeTarget(grid.bw, grid.bh, gl.NEAREST);
          cur = 0;
        }
        settle = true;
      }

      function draw(dt) {
        if (state.lost || !boundTarget || states.length < 2) return;
        readTheme();
        var motion = state.paused || reduced ? 0 : 1;
        state.wander += dt * 0.55 * motion;
        state.presence = reduced ? 1 : Math.min(1, state.presence + (dt * motion) / INTRO_SECONDS);
        pulse.age += dt * motion;

        var follow = 1 - Math.exp(-dt / 0.14);
        if (ptr.inside) {
          cursor.x += (ptr.x - cursor.x) * follow;
          cursor.y += (ptr.y - cursor.y) * follow;
        }
        var tgtStr = ptr.inside ? 1.45 : 0;
        cursor.strength += (tgtStr - cursor.strength) * (1 - Math.exp(-dt / 0.3));

        var radius = 0.22 * view.worldH;
        var fullH = 1.2;
        var reveal = state.presence * state.presence * (3 - 2 * state.presence);

        gl.bindVertexArray(vao);
        gl.activeTexture(gl.TEXTURE0);

        var read = states[cur];
        var write = states[1 - cur];
        gl.bindFramebuffer(gl.FRAMEBUFFER, write.fb);
        gl.viewport(0, 0, grid.w, grid.h);
        gl.useProgram(sim.program);
        var su = sim.uniforms;
        gl.bindTexture(gl.TEXTURE_2D, read.tex);
        gl.uniform1i(su.uState, 0);
        gl.uniform2f(su.uGridOrigin, grid.ox, grid.oy);
        gl.uniform1f(su.uCell, CELL);
        gl.uniform1f(su.uDt, Math.max(dt, 0.001));
        gl.uniform1f(su.uTime, state.wander);
        gl.uniform2f(su.uFlow, 0, -1);
        gl.uniform1f(su.uTurbulence, 1.0);
        gl.uniform1f(su.uMagnetism, 1.05);
        gl.uniform1f(su.uFieldScale, 5.5);
        gl.uniform2f(su.uSeed, 0, 0);
        gl.uniform4f(su.uCursor, cursor.x, cursor.y, cursor.strength, radius);
        gl.uniform4f(su.uPulse, pulse.x, pulse.y, pulse.age, pulse.age < 4 ? 1.15 : 0);
        gl.uniform1f(su.uPulseSpeed, view.worldH * 0.45);
        gl.uniform1f(su.uPulseWidth, 1.4);
        gl.uniform3f(su.uIntro, 0, 0, reveal * (view.reach + 3));
        gl.uniform1f(su.uSpikeHeight, fullH);
        gl.uniform1f(su.uMound, 0.62);
        gl.uniform1f(su.uStiffness, 150);
        gl.uniform1f(su.uDamping, 14.5);
        gl.uniform1f(su.uSettle, settle || !floatTargets || reduced ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        settle = false;
        cur = 1 - cur;

        gl.bindFramebuffer(gl.FRAMEBUFFER, boundTarget.fb);
        gl.viewport(0, 0, grid.bw, grid.bh);
        gl.useProgram(bounds.program);
        var bu = bounds.uniforms;
        gl.bindTexture(gl.TEXTURE_2D, write.tex);
        gl.uniform1i(bu.uState, 0);
        gl.uniform2f(bu.uGridOrigin, grid.ox, grid.oy);
        gl.uniform1f(bu.uCell, CELL);
        gl.uniform2f(bu.uStateSize, grid.w, grid.h);
        gl.uniform1f(bu.uBoundCell, BOUND_CELL);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, view.w, view.h);
        gl.useProgram(rend.program);
        var ru = rend.uniforms;
        gl.bindTexture(gl.TEXTURE_2D, write.tex);
        gl.uniform1i(ru.uField, 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, boundTarget.tex);
        gl.uniform1i(ru.uBound, 1);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform2f(ru.uGridOrigin, grid.ox, grid.oy);
        gl.uniform2f(ru.uGridSpan, grid.w * CELL, grid.h * CELL);
        gl.uniform2f(ru.uBoundSpan, grid.bw * BOUND_CELL, grid.bh * BOUND_CELL);
        gl.uniform1f(ru.uCellSize, CELL);
        gl.uniform2f(ru.uResolution, view.w, view.h);
        gl.uniform3f(ru.uCamera, camera.x, camera.y, camera.z);
        gl.uniform3fv(ru.uForward, camera.fwd);
        gl.uniform3fv(ru.uUpward, camera.up);
        gl.uniform1f(ru.uTanHalf, tanHalf);
        gl.uniform1f(ru.uPixelAngle, (2 * tanHalf) / view.h);
        gl.uniform1f(ru.uFar, camera.far);
        gl.uniform1f(ru.uFogStart, camera.dist * 0.95);
        gl.uniform1f(ru.uTop, fullH * 1.6 + 1.9);
        gl.uniform1f(ru.uBottom, -0.05);
        gl.uniform1f(ru.uTime, state.wander * 2.0);
        gl.uniform4f(ru.uCursor, cursor.x, cursor.y, cursor.strength, radius);
        gl.uniform1f(ru.uMound, 0.62);
        gl.uniform1f(ru.uRound, shape.round);
        gl.uniform1f(ru.uSpan, shape.span);
        gl.uniform1f(ru.uExponent, shape.exponent);
        gl.uniform1f(ru.uWarp, 0.06);
        gl.uniform3fv(ru.uKey, theme.key);
        gl.uniform3fv(ru.uStrip, theme.strip);
        gl.uniform3fv(ru.uFill, theme.fill);
        gl.uniform1f(ru.uExposure, 3.0);
        gl.uniform1f(ru.uLight, theme.light);
        gl.uniform3fv(ru.uBase, theme.base);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function frame(now) {
        raf = 0;
        if (state.lost || !state.visible || document.hidden) return;
        var dt = last ? clamp((now - last) / 1000, 0.0005, 0.05) : 1 / 60;
        last = now;
        draw(dt);
        raf = requestAnimationFrame(frame);
      }

      function wake() {
        if (!raf && !state.lost && state.visible && !document.hidden) raf = requestAnimationFrame(frame);
      }
      function resize() { layout(); draw(0); wake(); }

      function locate(e) {
        var r = box.getBoundingClientRect();
        var x = e.clientX - r.left;
        var y = e.clientY - r.top;
        ptr.inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height;
        var nx = (x / Math.max(1, r.width)) * 2 - 1;
        var ny = 1 - (y / Math.max(1, r.height)) * 2;
        var g = groundAt(nx, ny);
        ptr.x = g[0]; ptr.y = g[1];
      }

      function onMove(e) {
        var was = ptr.inside;
        locate(e);
        if (ptr.inside && !was && cursor.strength < 0.05) { cursor.x = ptr.x; cursor.y = ptr.y; }
        wake();
      }
      function onDown(e) {
        onMove(e);
        if (!ptr.inside || reduced) return;
        pulse.x = ptr.x; pulse.y = ptr.y; pulse.age = 0;
        emit('ferrofluid · magnetic pulse ring emitted');
        wake();
      }
      function onLeave() { ptr.inside = false; }
      function onVisibility() { last = 0; wake(); }
      function onLost(e) { e.preventDefault(); state.lost = true; cancelAnimationFrame(raf); raf = 0; emit('ferrofluid · WebGL context lost'); }
      var sharpModes = [1.4, 2.8, 4.5];
      var sharpIdx = 1;
      function onSharp() {
        sharpIdx = (sharpIdx + 1) % sharpModes.length;
        state.sharpness = sharpModes[sharpIdx];
        shape = shapeOf(state.sharpness);
        updateUI(); draw(0);
        emit('ferrofluid · spike sharpness ' + state.sharpness.toFixed(1));
      }
      function onPause() {
        state.paused = !state.paused;
        updateUI();
        emit('ferrofluid · ' + (state.paused ? 'paused' : 'running'));
        if (!state.paused) { last = 0; wake(); }
      }
      function onReset() {
        state.wander = 0;
        state.presence = reduced ? 1 : 0;
        sharpIdx = 1; state.sharpness = sharpModes[sharpIdx];
        shape = shapeOf(state.sharpness);
        state.paused = false;
        pulse.age = 10;
        settle = true;
        updateUI(); draw(0); wake();
        emit('ferrofluid · reset');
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
      if (sharpBtn) sharpBtn.addEventListener('click', onSharp);
      if (pauseBtn) pauseBtn.addEventListener('click', onPause);
      if (resetBtn) resetBtn.addEventListener('click', onReset);

      updateUI();
      resize();
      emit('ferrofluid · ready · hover to attract, click to pulse');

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
        if (sharpBtn) sharpBtn.removeEventListener('click', onSharp);
        if (pauseBtn) pauseBtn.removeEventListener('click', onPause);
        if (resetBtn) resetBtn.removeEventListener('click', onReset);
        if (gl && !gl.isContextLost()) {
          states.forEach(dropTarget);
          dropTarget(boundTarget);
          gl.deleteProgram(sim.program);
          gl.deleteProgram(bounds.program);
          gl.deleteProgram(rend.program);
          gl.deleteBuffer(buffer);
          gl.deleteVertexArray(vao);
        }
      };
    }
  };
})();

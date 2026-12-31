/* SerumUI — Topography (WebGL2 port of React Bits Topography).
   Instanced 3D perspective contour terrain with domain-warped FBM relief,
   major contour strokes, sun + cursor lamp lighting, optional + / dot markers,
   multi-level bloom halo, pulse waves, and interactive surface sculpting.
   Zero dependencies; themed dynamically from Serum CSS tokens. */
(function () {
  'use strict';

  window.V04_DEMOS = window.V04_DEMOS || {};

  var FOV = 0.34;
  var ORBIT = 9;
  var NEAR = 0.05;
  var FAR = 140;
  var HEIGHT = 1.7;
  var FREQUENCY = 0.45;
  var INTRO_SECONDS = 1.6;
  var MAX_PULSES = 4;
  var BLOOM_LEVELS = 4;
  var SCULPT_SIZE = 192;
  var SCULPT_SPAN = 48;
  var MAX_CELLS = 52000;
  var MARKER_SPACING = 1.35;
  var SUN = [-0.81, 0.58, -0.02];

  var COMMON =
    'precision highp float;\n' +
    'precision highp int;\n' +
    'uniform float uFrequency;\n' +
    'uniform vec2 uMorph;\n' +
    'uniform sampler2D uSculpt;\n' +
    'uniform float uSculptOn;\n' +
    'uniform vec4 uPulses[' + MAX_PULSES + '];\n' +
    'uniform vec3 uEye;\n' +
    'uniform vec3 uForward;\n' +
    'uniform vec3 uNear;\n' +
    'uint lattice(ivec2 p) {\n' +
    '  uvec2 q = uvec2(p + 1073741824);\n' +
    '  uint h = q.x * 2654435761u + q.y * 2246822519u;\n' +
    '  h = (h ^ (h >> 15u)) * 739982445u;\n' +
    '  h = (h ^ (h >> 12u)) * 695872825u;\n' +
    '  return h ^ (h >> 15u);\n' +
    '}\n' +
    'float corner(ivec2 c, vec2 f) {\n' +
    '  uint h = lattice(c);\n' +
    '  vec2 g = vec2(float(h & 65535u), float(h >> 16u)) / 32767.5 - 1.0;\n' +
    '  return dot(g, f);\n' +
    '}\n' +
    'float noise(vec2 p) {\n' +
    '  vec2 i = floor(p);\n' +
    '  vec2 f = p - i;\n' +
    '  ivec2 c = ivec2(i);\n' +
    '  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);\n' +
    '  float a = corner(c, f);\n' +
    '  float b = corner(c + ivec2(1, 0), f - vec2(1.0, 0.0));\n' +
    '  float d = corner(c + ivec2(0, 1), f - vec2(0.0, 1.0));\n' +
    '  float e = corner(c + ivec2(1, 1), f - vec2(1.0, 1.0));\n' +
    '  return mix(mix(a, b, u.x), mix(d, e, u.x), u.y);\n' +
    '}\n' +
    'vec2 octave(vec2 p, vec2 shift) {\n' +
    '  return vec2(1.6 * p.x - 1.2 * p.y, 1.2 * p.x + 1.6 * p.y) + shift;\n' +
    '}\n' +
    'float relief(vec2 t) {\n' +
    '  vec2 p = t * uFrequency;\n' +
    '  vec2 w = vec2(noise(p * 0.42 + uMorph), noise(p * 0.42 - uMorph.yx + vec2(5.2, 1.3)));\n' +
    '  p += w * 0.8;\n' +
    '  float n = noise(p) * 0.55;\n' +
    '  p = octave(p, vec2(7.1, 3.7));\n' +
    '  n += noise(p) * 0.15;\n' +
    '  p = octave(p, vec2(1.9, 8.3));\n' +
    '  n += noise(p) * 0.04;\n' +
    '  float s = log(1.0 + exp(7.0 * (3.0 * n + 0.05))) / 7.0;\n' +
    '  return s * s * 1.4 + 0.1 * n;\n' +
    '}\n' +
    'float swell(vec2 t) {\n' +
    '  float lift = 0.0;\n' +
    '  for (int i = 0; i < ' + MAX_PULSES + '; i++) {\n' +
    '    vec4 p = uPulses[i];\n' +
    '    if (p.w <= 0.0) continue;\n' +
    '    float x = (length(t - p.xy) - p.z) / (0.28 + p.z * 0.05);\n' +
    '    lift += exp(-x * x) * p.w;\n' +
    '  }\n' +
    '  return lift;\n' +
    '}\n' +
    'vec4 sculpted(vec2 t) {\n' +
    '  return uSculptOn > 0.5 ? textureLod(uSculpt, t / ' + SCULPT_SPAN + '.0, 0.0) : vec4(0.0);\n' +
    '}\n' +
    'float settle(vec2 world) {\n' +
    '  float depth = dot(vec3(world.x, 0.0, world.y) - uEye, uForward);\n' +
    '  float x = clamp((depth - uNear.x) / max(uNear.y - uNear.x, 1e-3), 0.0, 1.0);\n' +
    '  return mix(uNear.z, 1.0, x * x * x * (x * (x * 6.0 - 15.0) + 10.0));\n' +
    '}\n';

  var FULLSCREEN = '#version 300 es\n' +
    'void main() {\n' +
    '  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));\n' +
    '  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);\n' +
    '}';

  var FIELD = '#version 300 es\n' + COMMON +
    'uniform ivec2 uBase;\n' +
    'uniform float uCell;\n' +
    'uniform float uDetail;\n' +
    'layout(location = 0) out vec4 outField;\n' +
    'layout(location = 1) out vec4 outHeight;\n' +
    'void main() {\n' +
    '  vec2 t = vec2(uBase + ivec2(gl_FragCoord.xy)) * uCell;\n' +
    '  vec4 carved = sculpted(t);\n' +
    '  float ring = swell(t);\n' +
    '  float ground = relief(t) + carved.r + ring * 0.14;\n' +
    '  vec2 dp = t * uFrequency * 5.0 + vec2(13.1, 4.7);\n' +
    '  float fine = noise(dp) * 0.6 + noise(octave(dp, vec2(2.3, 6.1))) * 0.3;\n' +
    '  outField = vec4(carved.g, ring, ground, carved.r);\n' +
    '  outHeight = vec4(ground + uDetail * 0.1 * fine, 0.0, 0.0, 1.0);\n' +
    '}';

  function terrainVertex(baked) {
    return '#version 300 es\n#define BAKED ' + (baked ? 1 : 0) + '\n' + COMMON +
      'uniform sampler2D uField;\n' +
      'uniform ivec2 uOrigin;\n' +
      'uniform ivec2 uCamCell;\n' +
      'uniform vec2 uCamFrac;\n' +
      'uniform float uCell;\n' +
      'uniform int uStride;\n' +
      'uniform float uHeight;\n' +
      'uniform mat4 uViewProj;\n' +
      'out vec2 vTexel;\n' +
      'out vec2 vTerrain;\n' +
      'out float vDepth;\n' +
      'out float vLift;\n' +
      'out vec3 vNormal;\n' +
      'float ground(vec2 t) { return relief(t) + swell(t) * 0.14; }\n' +
      'void main() {\n' +
      '  ivec2 step = ivec2(gl_VertexID >> 1, gl_InstanceID + (gl_VertexID & 1)) * uStride;\n' +
      '  ivec2 local = uOrigin + step;\n' +
      '  vec2 terrain = vec2(local + uCamCell) * uCell;\n' +
      '  vec2 world = vec2(local) * uCell - uCamFrac;\n' +
      '  float k = settle(world);\n' +
      '#if BAKED\n' +
      '  ivec2 texel = step + 2;\n' +
      '  vec4 c = texelFetch(uField, texel, 0);\n' +
      '  vec4 l = texelFetch(uField, texel - ivec2(1, 0), 0);\n' +
      '  vec4 r = texelFetch(uField, texel + ivec2(1, 0), 0);\n' +
      '  vec4 d = texelFetch(uField, texel - ivec2(0, 1), 0);\n' +
      '  vec4 u = texelFetch(uField, texel + ivec2(0, 1), 0);\n' +
      '  float h = (c.b - c.a) * k + c.a;\n' +
      '  float dx = (l.b - l.a - r.b + r.a) * k + l.a - r.a;\n' +
      '  float dz = (d.b - d.a - u.b + u.a) * k + d.a - u.a;\n' +
      '  vNormal = vec3(dx * uHeight / (2.0 * uCell), 1.0, dz * uHeight / (2.0 * uCell));\n' +
      '  vTexel = vec2(texel) + 0.5;\n' +
      '#else\n' +
      '  float h = ground(terrain) * k;\n' +
      '  float hx = ground(terrain + vec2(0.04, 0.0)) * k;\n' +
      '  float hz = ground(terrain + vec2(0.0, 0.04)) * k;\n' +
      '  vNormal = vec3((h - hx) * uHeight / 0.04, 1.0, (h - hz) * uHeight / 0.04);\n' +
      '  vTexel = vec2(0.0);\n' +
      '#endif\n' +
      '  vec4 clip = uViewProj * vec4(world.x, h * uHeight, world.y, 1.0);\n' +
      '  gl_Position = clip;\n' +
      '  vTerrain = terrain;\n' +
      '  vDepth = clip.w;\n' +
      '  vLift = h * uHeight;\n' +
      '}';
  }

  function terrainFragment(baked) {
    return '#version 300 es\n#define BAKED ' + (baked ? 1 : 0) + '\n' + COMMON +
      'uniform sampler2D uField;\n' +
      'uniform highp sampler2D uHeightField;\n' +
      'uniform float uDetail;\n' +
      'uniform float uLines;\n' +
      'uniform float uLineWidth;\n' +
      'uniform float uMajor;\n' +
      'uniform vec3 uColor;\n' +
      'uniform float uBrightness;\n' +
      'uniform vec2 uFade;\n' +
      'uniform vec3 uFocus;\n' +
      'uniform vec4 uHeat;\n' +
      'uniform vec4 uLamp;\n' +
      'uniform vec4 uTrace;\n' +
      'uniform vec3 uSun;\n' +
      'uniform float uRefDepth;\n' +
      'uniform float uReveal;\n' +
      'uniform float uLightMode;\n' +
      'in vec2 vTexel;\n' +
      'in vec2 vTerrain;\n' +
      'in float vDepth;\n' +
      'in float vLift;\n' +
      'in vec3 vNormal;\n' +
      'out vec4 outColor;\n' +
      'float smoother(float x) {\n' +
      '  x = clamp(x, 0.0, 1.0);\n' +
      '  return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);\n' +
      '}\n' +
      'float stroke(float dist, float width, float soft, float density, float crowd) {\n' +
      '  float cover = max(0.0, min(min(width, soft), 0.5 * (width + soft) - dist)) / soft;\n' +
      '  return mix(cover, min(width * density, 1.0) * 0.6, crowd);\n' +
      '}\n' +
      'float sampleHeight(vec2 coord, out vec2 slope) {\n' +
      '  vec2 u = coord - 0.5;\n' +
      '  vec2 i = floor(u + 0.5);\n' +
      '  vec2 f = u - i;\n' +
      '  vec3 wx = vec3(0.5 * (0.5 - f.x) * (0.5 - f.x), 0.75 - f.x * f.x, 0.5 * (0.5 + f.x) * (0.5 + f.x));\n' +
      '  vec3 wy = vec3(0.5 * (0.5 - f.y) * (0.5 - f.y), 0.75 - f.y * f.y, 0.5 * (0.5 + f.y) * (0.5 + f.y));\n' +
      '  vec3 dx = vec3(f.x - 0.5, -2.0 * f.x, 0.5 + f.x);\n' +
      '  vec3 dy = vec3(f.y - 0.5, -2.0 * f.y, 0.5 + f.y);\n' +
      '  ivec2 base = ivec2(i) - 1;\n' +
      '  float total = 0.0;\n' +
      '  slope = vec2(0.0);\n' +
      '  for (int y = 0; y < 3; y++) {\n' +
      '    float a = texelFetch(uHeightField, base + ivec2(0, y), 0).r;\n' +
      '    float b = texelFetch(uHeightField, base + ivec2(1, y), 0).r;\n' +
      '    float c = texelFetch(uHeightField, base + ivec2(2, y), 0).r;\n' +
      '    float row = a * wx.x + b * wx.y + c * wx.z;\n' +
      '    total += row * wy[y];\n' +
      '    slope += vec2((a * dx.x + b * dx.y + c * dx.z) * wy[y], row * dy[y]);\n' +
      '  }\n' +
      '  return total;\n' +
      '}\n' +
      'void main() {\n' +
      '  vec2 spot = vTerrain;\n' +
      '#if BAKED\n' +
      '  vec2 ex = dFdx(vTexel);\n' +
      '  vec2 ey = dFdy(vTexel);\n' +
      '  vec2 slope;\n' +
      '  float h = sampleHeight(vTexel, slope);\n' +
      '  vec4 field = texture(uField, vTexel / vec2(textureSize(uField, 0)));\n' +
      '  float trail = field.r;\n' +
      '  float ring = field.g;\n' +
      '  float gx = dot(slope, ex) * uLines;\n' +
      '  float gy = dot(slope, ey) * uLines;\n' +
      '#else\n' +
      '  vec2 dp = spot * uFrequency * 5.0 + vec2(13.1, 4.7);\n' +
      '  float ring = swell(spot);\n' +
      '  float h = relief(spot) + ring * 0.14 + uDetail * 0.1 * (noise(dp) * 0.6 + noise(octave(dp, vec2(2.3, 6.1))) * 0.3);\n' +
      '  float trail = 0.0;\n' +
      '  float gx = dFdx(h) * uLines;\n' +
      '  float gy = dFdy(h) * uLines;\n' +
      '#endif\n' +
      '  float lc = h * uLines + 0.5;\n' +
      '  float density = max(sqrt(gx * gx + gy * gy), 1e-5);\n' +
      '  float dist = abs(fract(lc + 0.5) - 0.5) / density;\n' +
      '  float major = uMajor * (1.0 - step(0.5, mod(floor(lc + 0.5), 5.0)));\n' +
      '  vec2 hd = spot - uHeat.xy;\n' +
      '  float heat = exp(-dot(hd, hd) / (uHeat.z * uHeat.z)) * uHeat.w + trail * 0.6;\n' +
      '  float energy = heat + ring;\n' +
      '  float depth = max(vDepth, 0.01);\n' +
      '  float persp = clamp(sqrt(uRefDepth / depth), 0.6, 1.6);\n' +
      '  float width = uLineWidth * persp * (1.0 + 0.6 * major) * (1.0 + 0.45 * min(energy, 1.5));\n' +
      '  float soft = 1.0 + min(uFocus.y * abs(1.0 - uFocus.x / depth), uFocus.z);\n' +
      '  float crowd = smoothstep(0.3, 0.75, density * max(width, soft));\n' +
      '  float cover = stroke(dist, width, soft, density, crowd);\n' +
      '  vec3 normal = normalize(vNormal);\n' +
      '  float sun = clamp(dot(normal, uSun), 0.0, 1.0);\n' +
      '  vec3 toLamp = uLamp.xyz - vec3(vTerrain.x, vLift, vTerrain.y);\n' +
      '  float lampDist = length(toLamp);\n' +
      '  float lamp = clamp(dot(normal, toLamp / max(lampDist, 1e-3)), 0.0, 1.0) * uLamp.w / (1.0 + lampDist * lampDist * 0.9);\n' +
      '  float level = mix(0.45, 1.05, smoothstep(0.0, 1.1, h)) * mix(0.35, 1.25, sun * sun) * (1.0 + 0.6 * major);\n' +
      '  level += heat * 1.4 + ring * 3.0 + lamp * 1.2;\n' +
      '  float fade = 1.0 - smoother((depth - uFade.x) / max(uFade.y - uFade.x, 1e-3));\n' +
      '  vec3 light = vec3(cover) * level;\n' +
      '  if (uTrace.y > 0.0) {\n' +
      '    float traceW = uLineWidth * persp * 1.9;\n' +
      '    float tr = stroke(abs(h - uTrace.x) * uLines / density, traceW, soft, density, crowd);\n' +
      '    vec2 td = spot - uTrace.zw;\n' +
      '    light += tr * uTrace.y * mix(0.35, 1.0, exp(-dot(td, td) / 20.0)) * 2.8;\n' +
      '  }\n' +
      '  light *= fade * uBrightness * uReveal;\n' +
      '  if (uLightMode > 0.5) {\n' +
      '    float ink = (1.0 - exp(-max(max(light.r, light.g), light.b) * 1.8)) * 0.92;\n' +
      '    outColor = vec4(uColor * ink, ink);\n' +
      '    return;\n' +
      '  }\n' +
      '  vec3 color = 1.0 - exp(-uColor * light * 1.8);\n' +
      '  float top = max(max(color.r, color.g), color.b);\n' +
      '  float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;\n' +
      '  color = max(color + dither / 255.0 * step(0.002, top), 0.0);\n' +
      '  outColor = vec4(color, max(max(color.r, color.g), color.b));\n' +
      '}';
  }

  var MARKER_VERTEX = '#version 300 es\n' + COMMON +
    'uniform ivec2 uOrigin;\n' +
    'uniform ivec2 uCamCell;\n' +
    'uniform vec2 uCamFrac;\n' +
    'uniform float uSpacing;\n' +
    'uniform int uColumns;\n' +
    'uniform float uHeight;\n' +
    'uniform mat4 uViewProj;\n' +
    'uniform vec2 uView;\n' +
    'uniform float uSize;\n' +
    'uniform float uRefDepth;\n' +
    'uniform vec4 uHeat;\n' +
    'uniform float uTime;\n' +
    'uniform float uPixel;\n' +
    'out vec2 vCorner;\n' +
    'out float vSize;\n' +
    'out float vGlow;\n' +
    'out float vFrame;\n' +
    'out float vDepth;\n' +
    'void main() {\n' +
    '  ivec2 local = uOrigin + ivec2(gl_InstanceID % uColumns, gl_InstanceID / uColumns);\n' +
    '  ivec2 id = local + uCamCell;\n' +
    '  vec2 terrain = vec2(id) * uSpacing;\n' +
    '  vec2 world = vec2(local) * uSpacing - uCamFrac;\n' +
    '  float ring = swell(terrain);\n' +
    '  float h = (relief(terrain) + ring * 0.14) * settle(world) + sculpted(terrain).r;\n' +
    '  vec4 clip = uViewProj * vec4(world.x, h * uHeight + 0.05, world.y, 1.0);\n' +
    '  uint seed = lattice(id + ivec2(911, 377));\n' +
    '  float a = float(seed & 1023u) / 1023.0;\n' +
    '  float b = float((seed >> 10u) & 1023u) / 1023.0;\n' +
    '  vec2 hd = terrain - uHeat.xy;\n' +
    '  float heat = exp(-dot(hd, hd) / (uHeat.z * uHeat.z)) * uHeat.w;\n' +
    '  float blink = step(0.92, a) * (0.5 + 0.5 * sin(uTime * (1.4 + b * 2.2) + b * 40.0));\n' +
    '  float size = uSize * clamp(sqrt(uRefDepth / max(clip.w, 0.01)), 0.6, 1.3) * (1.0 + 0.4 * heat + 0.35 * blink);\n' +
    '  float frame = max(smoothstep(0.55, 0.95, blink), smoothstep(0.3, 0.8, heat));\n' +
    '  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;\n' +
    '  vec2 offset = corner * (size * (frame > 0.001 ? 2.6 : 1.0) + 1.5);\n' +
    '  clip.xy += offset / uView * 2.0 * clip.w;\n' +
    '  gl_Position = clip;\n' +
    '  vCorner = offset;\n' +
    '  vSize = size;\n' +
    '  vFrame = frame;\n' +
    '  vGlow = 0.5 + 0.4 * b + blink * 0.9 + heat * 1.8 + ring * 3.0;\n' +
    '  vDepth = clip.w;\n' +
    '}';

  var MARKER_FRAGMENT = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform vec3 uColor;\n' +
    'uniform vec2 uFade;\n' +
    'uniform float uReveal;\n' +
    'uniform float uBrightness;\n' +
    'uniform float uLightMode;\n' +
    'uniform float uStyle;\n' +
    'uniform float uPixel;\n' +
    'in vec2 vCorner;\n' +
    'in float vSize;\n' +
    'in float vGlow;\n' +
    'in float vFrame;\n' +
    'in float vDepth;\n' +
    'out vec4 outColor;\n' +
    'float smoother(float x) {\n' +
    '  x = clamp(x, 0.0, 1.0);\n' +
    '  return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);\n' +
    '}\n' +
    'void main() {\n' +
    '  vec2 a = abs(vCorner);\n' +
    '  float cover;\n' +
    '  if (uStyle < 0.5) {\n' +
    '    float thick = max(0.6 * uPixel, 0.5);\n' +
    '    float across = clamp(vSize - a.x + 0.5, 0.0, 1.0) * clamp(thick - a.y + 0.5, 0.0, 1.0);\n' +
    '    float down = clamp(vSize - a.y + 0.5, 0.0, 1.0) * clamp(thick - a.x + 0.5, 0.0, 1.0);\n' +
    '    cover = max(across, down);\n' +
    '  } else {\n' +
    '    cover = clamp(vSize * 0.42 - length(vCorner) + 0.5, 0.0, 1.0);\n' +
    '  }\n' +
    '  if (vFrame > 0.001) {\n' +
    '    float edge = vSize * 2.3;\n' +
    '    float reach = edge * 0.45;\n' +
    '    float line = max(0.5 * uPixel, 0.5);\n' +
    '    float sides = clamp(line - abs(a.x - edge) + 0.5, 0.0, 1.0) * clamp(a.y - edge + reach + 0.5, 0.0, 1.0) * clamp(edge + line - a.y + 0.5, 0.0, 1.0);\n' +
    '    float caps = clamp(line - abs(a.y - edge) + 0.5, 0.0, 1.0) * clamp(a.x - edge + reach + 0.5, 0.0, 1.0) * clamp(edge + line - a.x + 0.5, 0.0, 1.0);\n' +
    '    cover = max(cover, max(sides, caps) * vFrame * 0.8);\n' +
    '  }\n' +
    '  float fade = 1.0 - smoother((vDepth - uFade.x) / max(uFade.y - uFade.x, 1e-3));\n' +
    '  float light = cover * vGlow * fade * fade * uReveal * uBrightness;\n' +
    '  if (uLightMode > 0.5) {\n' +
    '    float ink = (1.0 - exp(-light * 1.8)) * 0.92;\n' +
    '    outColor = vec4(uColor * ink, ink);\n' +
    '    return;\n' +
    '  }\n' +
    '  vec3 color = 1.0 - exp(-uColor * light * 1.8);\n' +
    '  outColor = vec4(color, max(max(color.r, color.g), color.b));\n' +
    '}';

  var SCULPT = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform sampler2D uPrevious;\n' +
    'uniform vec4 uSegment;\n' +
    'uniform vec4 uBrush;\n' +
    'uniform vec4 uBurst;\n' +
    'uniform vec2 uDecay;\n' +
    'out vec4 outColor;\n' +
    'vec2 wrapped(vec2 d) { return d - ' + SCULPT_SPAN + '.0 * floor(d / ' + SCULPT_SPAN + '.0 + 0.5); }\n' +
    'void main() {\n' +
    '  vec4 previous = texelFetch(uPrevious, ivec2(gl_FragCoord.xy), 0);\n' +
    '  vec2 t = gl_FragCoord.xy / ' + SCULPT_SIZE + '.0 * ' + SCULPT_SPAN + '.0;\n' +
    '  vec2 a = wrapped(t - uSegment.xy);\n' +
    '  vec2 ab = uSegment.zw - uSegment.xy;\n' +
    '  float k = clamp(dot(a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);\n' +
    '  vec2 d = a - ab * k;\n' +
    '  float g = exp(-dot(d, d) / (uBrush.x * uBrush.x)) * uBrush.w;\n' +
    '  float height = previous.r * uDecay.x;\n' +
    '  height += (uBrush.y - height) * g * uBrush.z;\n' +
    '  float heat = previous.g * uDecay.y;\n' +
    '  heat += (1.0 - heat) * g * uBrush.z;\n' +
    '  vec2 b = wrapped(t - uBurst.xy);\n' +
    '  height += uBurst.w * exp(-dot(b, b) / (uBurst.z * uBurst.z));\n' +
    '  outColor = vec4(height, heat, 0.0, 1.0);\n' +
    '}';

  var DOWNSAMPLE = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform sampler2D uSource;\n' +
    'uniform vec2 uTarget;\n' +
    'uniform vec2 uTexel;\n' +
    'out vec4 outColor;\n' +
    'void main() {\n' +
    '  vec2 uv = gl_FragCoord.xy / uTarget;\n' +
    '  vec4 color = texture(uSource, uv - uTexel);\n' +
    '  color += texture(uSource, uv + uTexel);\n' +
    '  color += texture(uSource, uv + vec2(uTexel.x, -uTexel.y));\n' +
    '  color += texture(uSource, uv + vec2(-uTexel.x, uTexel.y));\n' +
    '  outColor = min(color * 0.25, vec4(1.0));\n' +
    '}';

  var BLUR = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform sampler2D uSource;\n' +
    'uniform vec2 uTarget;\n' +
    'uniform vec2 uStep;\n' +
    'out vec4 outColor;\n' +
    'void main() {\n' +
    '  vec2 uv = gl_FragCoord.xy / uTarget;\n' +
    '  vec4 color = texture(uSource, uv) * 0.181862;\n' +
    '  color += (texture(uSource, uv + uStep * 1.423135) + texture(uSource, uv - uStep * 1.423135)) * 0.284316;\n' +
    '  color += (texture(uSource, uv + uStep * 3.326702) + texture(uSource, uv - uStep * 3.326702)) * 0.106598;\n' +
    '  color += (texture(uSource, uv + uStep * 5.242989) + texture(uSource, uv - uStep * 5.242989)) * 0.018156;\n' +
    '  outColor = color;\n' +
    '}';

  var COMPOSITE = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform sampler2D uBloom0;\n' +
    'uniform sampler2D uBloom1;\n' +
    'uniform sampler2D uBloom2;\n' +
    'uniform sampler2D uBloom3;\n' +
    'uniform vec2 uView;\n' +
    'uniform float uGlow;\n' +
    'uniform float uLightMode;\n' +
    'out vec4 outColor;\n' +
    'void main() {\n' +
    '  vec2 uv = gl_FragCoord.xy / uView;\n' +
    '  vec4 halo = texture(uBloom0, uv) * 0.4;\n' +
    '  halo += texture(uBloom1, uv) * 0.3;\n' +
    '  halo += texture(uBloom2, uv) * 0.2;\n' +
    '  halo += texture(uBloom3, uv) * 0.1;\n' +
    '  if (uLightMode > 0.5) {\n' +
    '    outColor = halo * uGlow * 0.35;\n' +
    '    return;\n' +
    '  }\n' +
    '  vec3 color = halo.rgb * uGlow * 1.55;\n' +
    '  color = color / (1.0 + color);\n' +
    '  outColor = vec4(color, max(max(color.r, color.g), color.b));\n' +
    '}';

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function smoother(x) {
    var t = clamp(x, 0, 1);
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function lattice(x, y) {
    var h = (Math.imul(x + 1073741824, 2654435761) + Math.imul(y + 1073741824, 2246822519)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 739982445) >>> 0;
    h = Math.imul(h ^ (h >>> 12), 695872825) >>> 0;
    return (h ^ (h >>> 15)) >>> 0;
  }

  function corner(cx, cy, fx, fy) {
    var h = lattice(cx, cy);
    return ((h & 65535) / 32767.5 - 1) * fx + ((h >>> 16) / 32767.5 - 1) * fy;
  }

  function noise2(x, y) {
    var ix = Math.floor(x), iy = Math.floor(y);
    var fx = x - ix, fy = y - iy;
    var ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    var uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    var a = corner(ix, iy, fx, fy);
    var b = corner(ix + 1, iy, fx - 1, fy);
    var d = corner(ix, iy + 1, fx, fy - 1);
    var e = corner(ix + 1, iy + 1, fx - 1, fy - 1);
    var top = a + (b - a) * ux;
    return top + (d + (e - d) * ux - top) * uy;
  }

  function reliefJS(tx, tz, freq, mx, mz) {
    var px = tx * freq, pz = tz * freq;
    var wx = noise2(px * 0.42 + mx, pz * 0.42 + mz);
    var wz = noise2(px * 0.42 - mz + 5.2, pz * 0.42 - mx + 1.3);
    px += wx * 0.8; pz += wz * 0.8;
    var n = noise2(px, pz) * 0.55;
    var qx = 1.6 * px - 1.2 * pz + 7.1;
    var qz = 1.2 * px + 1.6 * pz + 3.7;
    n += noise2(qx, qz) * 0.15;
    n += noise2(1.6 * qx - 1.2 * qz + 1.9, 1.2 * qx + 1.6 * qz + 8.3) * 0.04;
    var s = Math.log(1 + Math.exp(7 * (3 * n + 0.05))) / 7;
    return s * s * 1.4 + 0.1 * n;
  }

  function fineDetailJS(tx, tz, freq) {
    var px = tx * freq * 5 + 13.1;
    var pz = tz * freq * 5 + 4.7;
    return noise2(px, pz) * 0.6 + noise2(1.6 * px - 1.2 * pz + 2.3, 1.2 * px + 1.6 * pz + 6.1) * 0.3;
  }

  function orient(yaw, pitch) {
    var cp = Math.cos(pitch);
    var f = [Math.sin(yaw) * cp, -Math.sin(pitch), Math.cos(yaw) * cp];
    var r = [Math.cos(yaw), 0, -Math.sin(yaw)];
    var u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
    return { f: f, r: r, u: u };
  }

  function lens(aspect) { return clamp(0.4877 / aspect, FOV, 0.6); }

  function viewProjection(cam, aspect, out) {
    var t = 1 / lens(aspect);
    var nf = 1 / (NEAR - FAR);
    var e = cam.eye, f = cam.f, r = cam.r, u = cam.u;
    var view = [
      r[0], u[0], -f[0], 0,
      r[1], u[1], -f[1], 0,
      r[2], u[2], -f[2], 0,
      -(r[0] * e[0] + r[1] * e[1] + r[2] * e[2]),
      -(u[0] * e[0] + u[1] * e[1] + u[2] * e[2]),
      f[0] * e[0] + f[1] * e[1] + f[2] * e[2],
      1
    ];
    var proj = [t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (FAR + NEAR) * nf, -1, 0, 0, 2 * FAR * NEAR * nf, 0];
    for (var c = 0; c < 4; c++) {
      for (var row = 0; row < 4; row++) {
        var sum = 0;
        for (var k = 0; k < 4; k++) sum += proj[k * 4 + row] * view[c * 4 + k];
        out[c * 4 + row] = sum;
      }
    }
    return out;
  }

  function makeProbe() {
    var c = document.createElement('canvas');
    c.width = 1; c.height = 1;
    return c.getContext('2d', { willReadFrequently: true });
  }

  function parseColor(probe, raw, fb) {
    if (!probe || !raw) return fb;
    try {
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = '#000000';
      probe.fillStyle = String(raw).trim();
      probe.fillRect(0, 0, 1, 1);
      var d = probe.getImageData(0, 0, 1, 1).data;
      return [d[0] / 255, d[1] / 255, d[2] / 255];
    } catch (e) { return fb; }
  }

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  function link(gl, vsSrc, fsSrc) {
    var vs = compile(gl, gl.VERTEX_SHADER, vsSrc);
    var fs = compile(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }
    var p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      gl.deleteProgram(p);
      return null;
    }
    var u = {};
    var n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) {
      var info = gl.getActiveUniform(p, i);
      if (info) u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, info.name);
    }
    return { program: p, uniforms: u };
  }

  window.V04_DEMOS.topography = {
    html: function () {
      return '<div class="stage-inner v7-root" id="d">' +
        '<div class="v7-stage">' +
          '<div class="v7-shader-box" id="v7TopoBox">' +
            '<canvas id="v7TopoCanvas" aria-label="3D topographic contour WebGL2 shader"></canvas>' +
            '<div class="v7-overlay-top">' +
              '<span class="v7-chip">Topography · WebGL2</span>' +
              '<span class="v7-chip" id="v7TopoMode">LIFT · BLOOM</span>' +
            '</div>' +
          '</div>' +
          '<div class="v7-note">Hover to sculpt or trace iso-contours · Click terrain to launch elevation pulse</div>' +
        '</div>' +
        '<div class="v7-controls">' +
          '<span class="v7-meta">3D CONTOUR TERRAIN · FBM</span>' +
          '<span class="v7-grow"></span>' +
          '<button type="button" class="v7-btn" id="v7TopoHover">Hover: Lift</button>' +
          '<button type="button" class="v7-btn" id="v7TopoMarkers">Markers: Plus</button>' +
          '<button type="button" class="v7-btn" id="v7TopoPause">Pause</button>' +
        '</div>' +
        '<div class="v7-out" data-out>drift active · hover terrain to interact · click for pulse wave</div>' +
      '</div>';
    },

    mount: function (root, out) {
      var box = root.querySelector('#v7TopoBox');
      var canvas = root.querySelector('#v7TopoCanvas');
      var modeChip = root.querySelector('#v7TopoMode');
      var hoverBtn = root.querySelector('#v7TopoHover');
      var markersBtn = root.querySelector('#v7TopoMarkers');
      var pauseBtn = root.querySelector('#v7TopoPause');
      if (!box || !canvas) return null;

      var HOVER_MODES = ['lift', 'trace'];
      var MARKERS = [{ label: 'Plus', val: 0 }, { label: 'Dots', val: 1 }, { label: 'Off', val: -1 }];
      var hoverIdx = 0;
      var markerIdx = 0;
      var paused = false;
      var disposed = false;

      var gl = canvas.getContext('webgl2', {
        alpha: true,
        premultipliedAlpha: true,
        antialias: true,
        depth: true,
        stencil: false,
        powerPreference: 'high-performance'
      });

      var floatTargets = gl ? Boolean(gl.getExtension('EXT_color_buffer_float')) : false;
      var terrain = gl ? link(gl, terrainVertex(floatTargets), terrainFragment(floatTargets)) : null;
      var downProg = gl ? link(gl, FULLSCREEN, DOWNSAMPLE) : null;
      var blurProg = gl ? link(gl, FULLSCREEN, BLUR) : null;
      var compProg = gl ? link(gl, FULLSCREEN, COMPOSITE) : null;
      var markerProg = gl ? link(gl, MARKER_VERTEX, MARKER_FRAGMENT) : null;
      if (!gl || !terrain || !downProg || !blurProg || !compProg || !markerProg) {
        return mountTopoFallback(canvas, modeChip, pauseBtn, hoverBtn, markersBtn, out);
      }

      var fieldProg = floatTargets ? link(gl, FULLSCREEN, FIELD) : null;
      var sculptProg = floatTargets ? link(gl, FULLSCREEN, SCULPT) : null;
      var vao = gl.createVertexArray();
      var rtFormat = floatTargets ? gl.RGBA16F : gl.RGBA8;

      function createTex(w, h, internal, wrap) {
        var t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texStorage2D(gl.TEXTURE_2D, 1, internal, w, h);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
        return t;
      }

      function createRT() {
        return { texture: null, framebuffer: gl.createFramebuffer(), depth: null, width: 0, height: 0 };
      }

      function allocate(rt, w, h, withDepth) {
        if (rt.texture && rt.width === w && rt.height === h) return;
        if (rt.texture) gl.deleteTexture(rt.texture);
        rt.texture = createTex(w, h, rtFormat, gl.CLAMP_TO_EDGE);
        rt.width = w; rt.height = h;
        gl.bindFramebuffer(gl.FRAMEBUFFER, rt.framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rt.texture, 0);
        if (withDepth) {
          if (!rt.depth) rt.depth = gl.createRenderbuffer();
          gl.bindRenderbuffer(gl.RENDERBUFFER, rt.depth);
          gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rt.depth);
        }
      }

      var source = createRT();
      var levels = [];
      for (var li = 0; li < BLOOM_LEVELS; li++) levels.push([createRT(), createRT()]);

      var sculpt = sculptProg ? [0, 1].map(function () {
        var tex = createTex(SCULPT_SIZE, SCULPT_SIZE, gl.RG16F, gl.REPEAT);
        var fb = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return { texture: tex, framebuffer: fb };
      }) : null;
      var sculptIdx = 0;

      var blank = createTex(1, 1, gl.RGBA8, gl.REPEAT);
      var field = { texture: null, heights: null, framebuffer: gl.createFramebuffer(), width: 0, height: 0 };

      function reserveField(w, h) {
        if (field.texture && w <= field.width && h <= field.height) return;
        if (field.texture) gl.deleteTexture(field.texture);
        if (field.heights) gl.deleteTexture(field.heights);
        field.width = Math.max(w, Math.ceil(field.width * 1.25), 64);
        field.height = Math.max(h, Math.ceil(field.height * 1.25), 64);
        field.texture = createTex(field.width, field.height, gl.RGBA16F, gl.CLAMP_TO_EDGE);
        field.heights = createTex(field.width, field.height, gl.R32F, gl.CLAMP_TO_EDGE);
        gl.bindTexture(gl.TEXTURE_2D, field.heights);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, field.framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, field.texture, 0);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, field.heights, 0);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      }

      function bind(unit, tex) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
      }

      var probe = makeProbe();
      var theme = { color: [0.31, 0.49, 1.0], light: 0 };

      function readTheme() {
        var cs = getComputedStyle(document.documentElement);
        var accent = parseColor(probe, cs.getPropertyValue('--accent'), [0.31, 0.49, 1.0]);
        var bg = parseColor(probe, cs.getPropertyValue('--bg'), [0.06, 0.06, 0.08]);
        theme.color = accent;
        theme.light = (0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2]) > 0.52 ? 1 : 0;
        if (modeChip) {
          modeChip.textContent = HOVER_MODES[hoverIdx].toUpperCase() + ' · ' + (theme.light ? 'INK' : 'BLOOM');
        }
      }

      var matrix = new Float32Array(16);
      var pulseData = new Float32Array(MAX_PULSES * 4);
      var pulses = [];
      var pointer = { x: 0, y: 0, inside: false };
      var view = { width: 1, height: 1, ratio: 1, cell: 0.08, cellKey: '' };
      var state = {
        intro: INTRO_SECONDS,
        rise: 0,
        travelX: 0,
        travelZ: 0,
        morph: 0,
        yaw: 0,
        pitch: 0,
        yawV: 0,
        pitchV: 0,
        presence: 0,
        focus: ORBIT,
        hit: null,
        brushFrom: null,
        sculptLife: 0,
        level: 0,
        trace: 0,
        clock: 0,
        tilt: 32,
        elevation: 1.05,
        scale: 1.0
      };

      var raf = 0, last = 0, visible = true, lost = false;

      function camera() {
        var pitch = Math.min((state.tilt * Math.PI) / 180 + state.pitch, Math.PI / 2 - 1e-4);
        var frame = orient(state.yaw, pitch);
        var lift = state.elevation * HEIGHT * state.rise * 0.18;
        var clearance = state.elevation * HEIGHT * state.rise * 1.3 + 0.9;
        var dist = Math.max(ORBIT, (clearance - lift) / Math.sin(pitch));
        return {
          f: frame.f, r: frame.r, u: frame.u, distance: dist,
          eye: [-frame.f[0] * dist, lift - frame.f[1] * dist, -frame.f[2] * dist]
        };
      }

      function rayDir(cam, nx, ny) {
        var aspect = view.width / view.height;
        var t = lens(aspect);
        var d = [
          cam.f[0] + cam.r[0] * nx * t * aspect + cam.u[0] * ny * t,
          cam.f[1] + cam.r[1] * nx * t * aspect + cam.u[1] * ny * t,
          cam.f[2] + cam.r[2] * nx * t * aspect + cam.u[2] * ny * t
        ];
        var len = Math.hypot(d[0], d[1], d[2]);
        return [d[0] / len, d[1] / len, d[2] / len];
      }

      function along(cam, d) { return d[0] * cam.f[0] + d[1] * cam.f[1] + d[2] * cam.f[2]; }

      function groundDepth(cam, ny) {
        var d = rayDir(cam, 0, ny);
        if (d[1] > -1e-3) return Infinity;
        return (cam.eye[1] / -d[1]) * along(cam, d);
      }

      function nearRange(cam) { return [groundDepth(cam, -1) * 0.9, cam.distance, 0.2]; }

      function settleAt(cam, near, x, z) {
        var depth = (x - cam.eye[0]) * cam.f[0] - cam.eye[1] * cam.f[1] + (z - cam.eye[2]) * cam.f[2];
        return near[2] + (1 - near[2]) * smoother((depth - near[0]) / Math.max(near[1] - near[0], 1e-3));
      }

      function pick(cam, nx, ny) {
        var d = rayDir(cam, nx, ny);
        var height = state.elevation * HEIGHT * state.rise;
        var freq = FREQUENCY / state.scale;
        var near = nearRange(cam);
        function above(dist) {
          var x = cam.eye[0] + d[0] * dist;
          var z = cam.eye[2] + d[2] * dist;
          var g = reliefJS(state.travelX + x, state.travelZ + z, freq, state.morph * 0.37, state.morph * 0.23);
          return cam.eye[1] + d[1] * dist - g * height * settleAt(cam, near, x, z);
        }
        var dist = NEAR;
        var gap = above(dist);
        for (var i = 0; i < 120 && dist < FAR * 0.45; i++) {
          var next = dist + Math.max(0.04, gap * 0.45);
          var val = above(next);
          if (val < 0) {
            var lo = dist, hi = next;
            for (var k = 0; k < 8; k++) {
              var mid = (lo + hi) * 0.5;
              if (above(mid) < 0) hi = mid; else lo = mid;
            }
            return {
              x: state.travelX + cam.eye[0] + d[0] * hi,
              y: cam.eye[1] + d[1] * hi,
              z: state.travelZ + cam.eye[2] + d[2] * hi,
              depth: hi * along(cam, d)
            };
          }
          dist = next; gap = val;
        }
        return null;
      }

      function footprint(cam, fadeEnd) {
        var ceiling = state.elevation * HEIGHT * state.rise * 1.7 + 0.8;
        var box3 = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity, near: Infinity };
        function add(d, dist) {
          var x = cam.eye[0] + d[0] * dist;
          var z = cam.eye[2] + d[2] * dist;
          box3.minX = Math.min(box3.minX, x); box3.maxX = Math.max(box3.maxX, x);
          box3.minZ = Math.min(box3.minZ, z); box3.maxZ = Math.max(box3.maxZ, z);
        }
        [-1.08, 0, 1.08].forEach(function (nx) {
          [-1.08, 1.08].forEach(function (ny) {
            var d = rayDir(cam, nx, ny);
            var fwd = Math.max(along(cam, d), 1e-3);
            var near = NEAR;
            var far = (fadeEnd * 1.05) / fwd;
            if (d[1] < -1e-4) {
              near = Math.max(NEAR, (cam.eye[1] - ceiling) / -d[1]);
              far = Math.min(far, cam.eye[1] / -d[1]);
            }
            near = Math.min(near, far);
            add(d, near); add(d, far);
            box3.near = Math.min(box3.near, near * fwd);
          });
        });
        return box3;
      }

      function makeGrid(b, cell) {
        var camX = Math.floor(state.travelX / cell);
        var camZ = Math.floor(state.travelZ / cell);
        var fracX = state.travelX - camX * cell;
        var fracZ = state.travelZ - camZ * cell;
        var k0 = Math.floor((b.minX + fracX) / cell) - 2;
        var m0 = Math.floor((b.minZ + fracZ) / cell) - 2;
        var columns = clamp(Math.ceil((b.maxX + fracX) / cell) + 2 - k0, 1, 2000);
        var rows = clamp(Math.ceil((b.maxZ + fracZ) / cell) + 2 - m0, 1, Math.max(1, Math.floor((MAX_CELLS * 1.5) / columns)));
        return { cell: cell, camX: camX, camZ: camZ, fracX: fracX, fracZ: fracZ, k0: k0, m0: m0, columns: columns, rows: rows };
      }

      function render() {
        if (lost || disposed) return;
        var cam = camera();
        viewProjection(cam, view.width / view.height, matrix);
        var bottom = groundDepth(cam, -1);
        var top = Math.min(groundDepth(cam, 1), cam.distance * 3.0);
        var horizon = Math.max(top, bottom * 1.6, cam.distance * 1.4);
        var fog = 0.36;
        var fadeEnd = horizon + (bottom * 1.8 - horizon) * fog;
        var fadeStart = fadeEnd * 0.7 + (bottom * 0.7 - fadeEnd * 0.7) * fog;
        var fbox = footprint(cam, fadeEnd);

        var cellKey = view.width + 'x' + view.height + '@' + view.ratio;
        if (cellKey !== view.cellKey) {
          view.cellKey = cellKey;
          var focal = (view.height * view.ratio * 0.5) / lens(view.width / view.height);
          var cell = clamp((15 * Math.max(fbox.near, 0.5)) / focal, 0.04, 0.4);
          var cells = ((fbox.maxX - fbox.minX) * (fbox.maxZ - fbox.minZ)) / (cell * cell);
          if (cells > MAX_CELLS) cell *= Math.sqrt(cells / MAX_CELLS);
          view.cell = cell;
        }

        var height = state.elevation * HEIGHT * state.rise;
        var layout = makeGrid(fbox, view.cell);
        var near = nearRange(cam);
        var markerStyle = MARKERS[markerIdx].val;
        var dots = markerStyle >= 0 ? makeGrid(fbox, MARKER_SPACING) : null;
        var heatStrength = (state.hit ? state.presence : 0) * 0.7;
        var focusScale = 0.35 * view.height * 0.016;
        var reveal = smoother(state.intro / 0.35);
        var hitX = state.hit ? state.hit.x : 0;
        var hitZ = state.hit ? state.hit.z : 0;

        pulseData.fill(0);
        for (var pi = 0; pi < pulses.length; pi++) {
          var p = pulses[pi];
          pulseData.set([p.x, p.z, p.age * 4.2, Math.exp(-p.age * 1.05) * smoother(p.age / 0.08)], pi * 4);
        }

        gl.bindVertexArray(vao);
        if (fieldProg) {
          var fw = layout.columns + 7, fh = layout.rows + 7;
          reserveField(fw, fh);
          gl.bindFramebuffer(gl.FRAMEBUFFER, field.framebuffer);
          gl.viewport(0, 0, fw, fh);
          gl.useProgram(fieldProg.program);
          var fu = fieldProg.uniforms;
          bind(0, sculpt ? sculpt[sculptIdx].texture : blank);
          gl.uniform1i(fu.uSculpt, 0);
          gl.uniform1f(fu.uSculptOn, sculpt ? 1 : 0);
          gl.uniform1f(fu.uFrequency, FREQUENCY / state.scale);
          gl.uniform2f(fu.uMorph, state.morph * 0.37, state.morph * 0.23);
          gl.uniform4fv(fu.uPulses, pulseData);
          gl.uniform2i(fu.uBase, layout.k0 - 2 + layout.camX, layout.m0 - 2 + layout.camZ);
          gl.uniform1f(fu.uCell, layout.cell);
          gl.uniform1f(fu.uDetail, 0.35);
          gl.disable(gl.DEPTH_TEST);
          gl.disable(gl.BLEND);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }

        function drawTerrain(pixel, tw, th, stride) {
          gl.viewport(0, 0, tw, th);
          gl.useProgram(terrain.program);
          var u = terrain.uniforms;
          bind(0, fieldProg ? field.texture : blank);
          gl.uniform1i(u.uField, 0);
          bind(1, fieldProg ? field.heights : blank);
          gl.uniform1i(u.uHeightField, 1);
          gl.uniform1f(u.uFrequency, FREQUENCY / state.scale);
          gl.uniform2f(u.uMorph, state.morph * 0.37, state.morph * 0.23);
          gl.uniform4fv(u.uPulses, pulseData);
          gl.uniform2i(u.uOrigin, layout.k0, layout.m0);
          gl.uniform2i(u.uCamCell, layout.camX, layout.camZ);
          gl.uniform2f(u.uCamFrac, layout.fracX, layout.fracZ);
          gl.uniform1f(u.uCell, layout.cell);
          gl.uniform1i(u.uStride, stride);
          gl.uniform1f(u.uHeight, height);
          gl.uniform3fv(u.uEye, cam.eye);
          gl.uniform3fv(u.uForward, cam.f);
          gl.uniform3fv(u.uNear, near);
          gl.uniform1f(u.uRefDepth, cam.distance);
          gl.uniformMatrix4fv(u.uViewProj, false, matrix);
          gl.uniform1f(u.uDetail, 0.35);
          gl.uniform1f(u.uLines, 22.0);
          gl.uniform1f(u.uLineWidth, 1.2 * pixel);
          gl.uniform1f(u.uMajor, 1.0);
          gl.uniform3fv(u.uColor, theme.color);
          gl.uniform1f(u.uBrightness, 1.05);
          gl.uniform2f(u.uFade, fadeStart, fadeEnd);
          gl.uniform3f(u.uFocus, state.focus, focusScale * pixel, view.height * 0.03 * pixel);
          gl.uniform4f(u.uHeat, hitX, hitZ, 0.95, heatStrength);
          gl.uniform4f(u.uLamp, hitX, state.hit ? state.hit.y + 1.4 : 0, hitZ, heatStrength);
          gl.uniform4f(u.uTrace, state.level, state.trace, hitX, hitZ);
          gl.uniform3fv(u.uSun, SUN);
          gl.uniform1f(u.uReveal, reveal);
          gl.uniform1f(u.uLightMode, theme.light);
          gl.enable(gl.DEPTH_TEST);
          gl.depthFunc(gl.LESS);
          gl.disable(gl.BLEND);
          gl.clearColor(0, 0, 0, 0);
          gl.clearDepth(1);
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          gl.drawArraysInstanced(
            gl.TRIANGLE_STRIP,
            0,
            2 * (Math.ceil(layout.columns / stride) + 1),
            Math.ceil(layout.rows / stride)
          );
          if (dots) {
            gl.useProgram(markerProg.program);
            var m = markerProg.uniforms;
            bind(2, sculpt ? sculpt[sculptIdx].texture : blank);
            gl.uniform1i(m.uSculpt, 2);
            gl.uniform1f(m.uSculptOn, sculpt ? 1 : 0);
            gl.uniform1f(m.uFrequency, FREQUENCY / state.scale);
            gl.uniform2f(m.uMorph, state.morph * 0.37, state.morph * 0.23);
            gl.uniform4fv(m.uPulses, pulseData);
            gl.uniform3fv(m.uEye, cam.eye);
            gl.uniform3fv(m.uForward, cam.f);
            gl.uniform3fv(m.uNear, near);
            gl.uniform2i(m.uOrigin, dots.k0, dots.m0);
            gl.uniform2i(m.uCamCell, dots.camX, dots.camZ);
            gl.uniform2f(m.uCamFrac, dots.fracX, dots.fracZ);
            gl.uniform1f(m.uSpacing, dots.cell);
            gl.uniform1i(m.uColumns, dots.columns + 1);
            gl.uniform1f(m.uHeight, height);
            gl.uniformMatrix4fv(m.uViewProj, false, matrix);
            gl.uniform2f(m.uView, tw, th);
            gl.uniform1f(m.uSize, 3.8 * pixel);
            gl.uniform1f(m.uRefDepth, cam.distance);
            gl.uniform4f(m.uHeat, hitX, hitZ, 1.25, heatStrength);
            gl.uniform1f(m.uTime, state.clock);
            gl.uniform1f(m.uPixel, pixel);
            gl.uniform3fv(m.uColor, theme.color);
            gl.uniform2f(m.uFade, fadeStart, fadeEnd);
            gl.uniform1f(m.uReveal, reveal);
            gl.uniform1f(m.uBrightness, 1.0);
            gl.uniform1f(m.uLightMode, theme.light);
            gl.uniform1f(m.uStyle, markerStyle);
            gl.depthFunc(gl.LEQUAL);
            gl.depthMask(false);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, (dots.columns + 1) * (dots.rows + 1));
            gl.disable(gl.BLEND);
            gl.depthMask(true);
          }
          gl.disable(gl.DEPTH_TEST);
        }

        // Bloom pre-pass
        var bw = Math.max(1, Math.round(view.width / 2));
        var bh = Math.max(1, Math.round(view.height / 2));
        allocate(source, bw, bh, true);
        for (var bi = 0; bi < BLOOM_LEVELS; bi++) {
          var lw = Math.max(1, Math.round(view.width / Math.pow(2, bi + 2)));
          var lh = Math.max(1, Math.round(view.height / Math.pow(2, bi + 2)));
          allocate(levels[bi][0], lw, lh, false);
          allocate(levels[bi][1], lw, lh, false);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, source.framebuffer);
        drawTerrain(0.5, bw, bh, 2);
        var from = source;
        for (var bj = 0; bj < BLOOM_LEVELS; bj++) {
          var front = levels[bj][0], back = levels[bj][1];
          gl.bindFramebuffer(gl.FRAMEBUFFER, front.framebuffer);
          gl.viewport(0, 0, front.width, front.height);
          gl.useProgram(downProg.program);
          bind(0, from.texture);
          gl.uniform1i(downProg.uniforms.uSource, 0);
          gl.uniform2f(downProg.uniforms.uTarget, front.width, front.height);
          gl.uniform2f(downProg.uniforms.uTexel, 1 / from.width, 1 / from.height);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.useProgram(blurProg.program);
          gl.uniform1i(blurProg.uniforms.uSource, 0);
          gl.uniform2f(blurProg.uniforms.uTarget, back.width, back.height);
          gl.bindFramebuffer(gl.FRAMEBUFFER, back.framebuffer);
          bind(0, front.texture);
          gl.uniform2f(blurProg.uniforms.uStep, 1 / front.width, 0);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.bindFramebuffer(gl.FRAMEBUFFER, front.framebuffer);
          bind(0, back.texture);
          gl.uniform2f(blurProg.uniforms.uStep, 0, 1 / back.height);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          from = front;
        }

        // Main pass
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        drawTerrain(view.ratio, canvas.width, canvas.height, 1);

        // Composite bloom
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(compProg.program);
        var cu = compProg.uniforms;
        for (var bk = 0; bk < BLOOM_LEVELS; bk++) {
          bind(bk, levels[bk][0].texture);
          gl.uniform1i(cu['uBloom' + bk], bk);
        }
        gl.uniform2f(cu.uView, canvas.width, canvas.height);
        gl.uniform1f(cu.uGlow, 0.58 * reveal);
        gl.uniform1f(cu.uLightMode, theme.light);
        gl.enable(gl.BLEND);
        if (theme.light) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        else gl.blendFunc(gl.ONE, gl.ONE);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.disable(gl.BLEND);
        for (var unit = BLOOM_LEVELS; unit >= 0; unit--) bind(unit, null);
      }

      function updateSculpt(dt) {
        if (!sculpt || !sculptProg) return false;
        var brush = HOVER_MODES[hoverIdx] === 'lift' && state.presence > 0.001 ? state.hit : null;
        if (!brush && state.sculptLife <= 0) return false;
        var from = state.brushFrom || brush;
        var read = sculpt[sculptIdx];
        var write = sculpt[1 - sculptIdx];
        gl.bindFramebuffer(gl.FRAMEBUFFER, write.framebuffer);
        gl.viewport(0, 0, SCULPT_SIZE, SCULPT_SIZE);
        gl.useProgram(sculptProg.program);
        var u = sculptProg.uniforms;
        bind(0, read.texture);
        gl.uniform1i(u.uPrevious, 0);
        if (brush && from) gl.uniform4f(u.uSegment, from.x, from.z, brush.x, brush.z);
        else gl.uniform4f(u.uSegment, 0, 0, 0, 0);
        gl.uniform4f(u.uBrush, 1.15, 0.72, 1 - Math.exp(-dt * 7), brush ? state.presence : 0);
        gl.uniform4f(u.uBurst, 0, 0, 1, 0);
        gl.uniform2f(u.uDecay, Math.exp(-dt / 0.9), Math.exp(-dt / 0.65));
        gl.disable(gl.BLEND);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        sculptIdx = 1 - sculptIdx;
        state.brushFrom = brush ? { x: brush.x, z: brush.z } : null;
        if (brush) state.sculptLife = 4.0;
        else state.sculptLife -= dt;
        return true;
      }

      function resize() {
        view.width = Math.max(1, box.clientWidth);
        view.height = Math.max(1, box.clientHeight);
        view.ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.round(view.width * view.ratio));
        canvas.height = Math.max(1, Math.round(view.height * view.ratio));
        render();
      }

      function frame(now) {
        raf = 0;
        if (disposed || lost || !visible || document.hidden) return;
        var dt = last ? clamp((now - last) / 1000, 0, 0.05) : 1 / 60;
        last = now;
        if (state.intro < 1) state.intro = Math.min(1, state.intro + dt / INTRO_SECONDS);
        state.rise = smoother(state.intro);
        state.clock += dt;
        if (!paused) {
          state.travelZ += 0.24 * dt;
          state.morph += 0.03 * dt;
        }
        var engaged = pointer.inside;
        state.presence += ((engaged ? 1 : 0) - state.presence) * (1 - Math.exp(-dt / (engaged ? 0.18 : 0.45)));
        var nx = (pointer.x / view.width) * 2 - 1;
        var ny = 1 - (pointer.y / view.height) * 2;
        var targetYaw = engaged ? nx * 0.055 : 0;
        var targetPitch = engaged ? -ny * 0.03 : 0;
        state.yawV += (38 * (targetYaw - state.yaw) - 11 * state.yawV) * dt;
        state.pitchV += (38 * (targetPitch - state.pitch) - 11 * state.pitchV) * dt;
        state.yaw += state.yawV * dt;
        state.pitch += state.pitchV * dt;

        var cam = camera();
        if (engaged) {
          state.hit = pick(cam, nx, ny);
          if (state.hit && state.brushFrom) {
            if (Math.hypot(state.hit.x - state.brushFrom.x, state.hit.z - state.brushFrom.z) > 3) state.brushFrom = null;
          }
        } else if (state.presence < 0.002) {
          state.hit = null; state.brushFrom = null;
        }

        var tracing = state.hit && HOVER_MODES[hoverIdx] === 'trace' ? state.presence : 0;
        if (state.hit) {
          var freq = FREQUENCY / state.scale;
          var targetLvl = reliefJS(state.hit.x, state.hit.z, freq, state.morph * 0.37, state.morph * 0.23) + 0.035 * fineDetailJS(state.hit.x, state.hit.z, freq);
          state.level = state.trace < 0.01 ? targetLvl : state.level + (targetLvl - state.level) * (1 - Math.exp(-dt / 0.09));
        }
        state.trace += (tracing - state.trace) * (1 - Math.exp(-dt / 0.2));
        var focusGoal = state.hit ? state.hit.depth : cam.distance;
        state.focus += (focusGoal - state.focus) * (1 - Math.exp(-dt / 0.35));

        for (var i = pulses.length - 1; i >= 0; i--) {
          pulses[i].age += dt;
          if (pulses[i].age > 4) pulses.splice(i, 1);
        }

        updateSculpt(dt);
        render();
        raf = requestAnimationFrame(frame);
      }

      function wake() {
        if (!raf && !disposed && !lost && visible && !document.hidden) {
          last = 0;
          raf = requestAnimationFrame(frame);
        }
      }

      function onMove(e) {
        var r = box.getBoundingClientRect();
        pointer.x = e.clientX - r.left;
        pointer.y = e.clientY - r.top;
        pointer.inside = true;
        wake();
      }
      function onLeave() { pointer.inside = false; wake(); }
      function onDown(e) {
        var r = box.getBoundingClientRect();
        var nx = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
        var ny = 1 - ((e.clientY - r.top) / Math.max(1, r.height)) * 2;
        var hit = pick(camera(), nx, ny);
        if (hit) {
          if (pulses.length >= MAX_PULSES) pulses.shift();
          pulses.push({ x: hit.x, z: hit.z, age: 0 });
          if (out) out('elevation pulse launched at (' + hit.x.toFixed(1) + ', ' + hit.z.toFixed(1) + ')');
          wake();
        }
      }

      function onHoverToggle() {
        hoverIdx = (hoverIdx + 1) % HOVER_MODES.length;
        hoverBtn.textContent = 'Hover: ' + (hoverIdx === 0 ? 'Lift' : 'Trace');
        readTheme();
        if (out) out('hover mode: ' + HOVER_MODES[hoverIdx]);
      }

      function onMarkersToggle() {
        markerIdx = (markerIdx + 1) % MARKERS.length;
        markersBtn.textContent = 'Markers: ' + MARKERS[markerIdx].label;
        render();
        if (out) out('markers: ' + MARKERS[markerIdx].label.toLowerCase());
      }

      function onPause() {
        paused = !paused;
        pauseBtn.textContent = paused ? 'Resume' : 'Pause';
        pauseBtn.classList.toggle('on', paused);
        if (out) out(paused ? 'drift paused · hover & pulses active' : 'drift active');
        wake();
      }

      function onVis() { wake(); }
      function onLost(e) { e.preventDefault(); lost = true; cancelAnimationFrame(raf); raf = 0; }

      box.addEventListener('pointermove', onMove, { passive: true });
      box.addEventListener('pointerleave', onLeave, { passive: true });
      box.addEventListener('pointerdown', onDown, { passive: true });
      hoverBtn.addEventListener('click', onHoverToggle);
      markersBtn.addEventListener('click', onMarkersToggle);
      pauseBtn.addEventListener('click', onPause);
      document.addEventListener('visibilitychange', onVis);
      canvas.addEventListener('webglcontextlost', onLost);

      var ro = new ResizeObserver(function () { resize(); wake(); });
      ro.observe(box);
      var io = new IntersectionObserver(function (entries) {
        visible = entries.some(function (en) { return en.isIntersecting; });
        wake();
      });
      io.observe(box);
      var mo = new MutationObserver(function () { readTheme(); render(); });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pack', 'data-theme', 'style', 'class'] });

      readTheme();
      resize();
      // Launch one gentle opening pulse for immediate visual drama.
      pulses.push({ x: 0, z: 5.5, age: 0 });
      render();
      wake();

      return function () {
        disposed = true;
        cancelAnimationFrame(raf);
        ro.disconnect(); io.disconnect(); mo.disconnect();
        box.removeEventListener('pointermove', onMove);
        box.removeEventListener('pointerleave', onLeave);
        box.removeEventListener('pointerdown', onDown);
        hoverBtn.removeEventListener('click', onHoverToggle);
        markersBtn.removeEventListener('click', onMarkersToggle);
        pauseBtn.removeEventListener('click', onPause);
        document.removeEventListener('visibilitychange', onVis);
        canvas.removeEventListener('webglcontextlost', onLost);
        if (!gl.isContextLost()) {
          [source].concat(levels.flat()).forEach(function (t) {
            if (t.texture) gl.deleteTexture(t.texture);
            if (t.depth) gl.deleteRenderbuffer(t.depth);
            gl.deleteFramebuffer(t.framebuffer);
          });
          if (sculpt) sculpt.forEach(function (s) { gl.deleteTexture(s.texture); gl.deleteFramebuffer(s.framebuffer); });
          gl.deleteTexture(blank);
          if (field.texture) gl.deleteTexture(field.texture);
          if (field.heights) gl.deleteTexture(field.heights);
          gl.deleteFramebuffer(field.framebuffer);
          gl.deleteVertexArray(vao);
          [terrain, fieldProg, sculptProg, downProg, blurProg, compProg, markerProg].forEach(function (p) {
            if (p) gl.deleteProgram(p.program);
          });
        }
      };
    }
  };

  function mountTopoFallback(canvas, chip, pauseBtn, hoverBtn, markersBtn, out) {
    var ctx = canvas.getContext('2d');
    if (chip) chip.textContent = 'FALLBACK · 2D';
    if (out) out('WebGL2 unavailable — rendering 2D contour fallback');
    var paused = false, raf = 0, t = 0;
    hoverBtn.disabled = true;
    markersBtn.disabled = true;
    function draw() {
      if (!ctx) return;
      var r = canvas.parentElement.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(r.width));
      canvas.height = Math.max(1, Math.floor(r.height));
      var w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      var accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#4f7cff';
      ctx.strokeStyle = accent;
      for (var i = 0; i < 14; i++) {
        var y0 = h * (0.28 + (i / 14) * 0.68);
        ctx.globalAlpha = 0.2 + (i / 14) * 0.7;
        ctx.lineWidth = i % 5 === 0 ? 1.8 : 1;
        ctx.beginPath();
        for (var x = 0; x <= w; x += 8) {
          var nx = x / w;
          var y = y0 - Math.sin(nx * 6 + t + i * 0.4) * 18 - Math.cos(nx * 11 - t * 0.7) * 8;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (!paused) t += 0.025;
      raf = requestAnimationFrame(draw);
    }
    var onPause = function () { paused = !paused; pauseBtn.textContent = paused ? 'Resume' : 'Pause'; };
    pauseBtn.addEventListener('click', onPause);
    draw();
    return function () { cancelAnimationFrame(raf); pauseBtn.removeEventListener('click', onPause); };
  }
})();

/* SerumUI — Agent Face (Two Eyes).
   Exact raymarched lacquer-pebble face shader from OrbUI, re-themed from
   active Serum tokens (--accent / --link / --text / --bg). */
(function (global) {
  'use strict';
  var VERT = "#version 300 es\nprecision highp float;\nuniform vec2 uFit;\nout vec2 v;\nvoid main(){ vec2 q = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0; v = q / uFit; gl_Position = vec4(q, 0.0, 1.0); }";
  var FRAG = "#version 300 es\nprecision highp float;\nin vec2 v;\nout vec4 o;\nprecision highp int;\n#define PI 3.14159265\n#define TAU 6.2831853\nuniform float uT, uV, uB, uLevel, uLight, uHover, uPic;\nuniform float uI, uL, uK, uC, uS, uR;\nuniform vec2 uRes, uFit, uMouse;\nuniform float uDpr;\nuniform vec4 uBox;\nuniform vec3 uSpin;\n// Last orb-press in stage coordinates and its normalized age. A completed\n// response costs no distance calculation in the strand and surface shaders.\nuniform vec3 uTap;\nfloat tapWave(vec2 point) {\n  if (uTap.z >= 1.0) return 0.0;\n  float d = length(point - uTap.xy) - 1.6 * uTap.z;\n  return exp(-64.0 * d * d) * (1.0 - smoothstep(0.32, 1.0, uTap.z));\n}\nfloat tapBeat() {\n  return smoothstep(0.0, 0.22, uTap.z) * (1.0 - smoothstep(0.22, 1.0, uTap.z));\n}\nuniform vec3 uInk, uBg, uTint, uCol[5];\nuniform sampler2D uImg;\n\nmat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }\n\n// Integer hash: a steady random number for instance i, channel k\nuint pcg(uint v) {\n  uint s = v * 747796405u + 2891336453u;\n  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;\n  return (w >> 22u) ^ w;\n}\nfloat rnd(int i, int k) { return float(pcg(uint(i) * 7u + uint(k) * 92821u + 17u)) / 4294967295.0; }\nfloat h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\nfloat h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }\nfloat noise(vec3 p) {\n  vec3 i = floor(p), f = fract(p);\n  f = f * f * (3.0 - 2.0 * f);\n  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),\n             mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z);\n}\nfloat fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }\n\n// Smooth union of two distances\nfloat smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }\n\n// The palette as one ramp: 0 is its first color, 1 its last\nvec3 ramp(float t) { t = clamp(t, 0.0, 1.0) * 3.0; return mix(mix(uCol[0], uCol[1], smoothstep(0.0, 1.0, t)), mix(uCol[2], uCol[3], smoothstep(2.0, 3.0, t)), smoothstep(1.0, 2.0, t)); }\n\n// Matte surface from 0 (shadow) to 1 (lit), tuned for both themes\nvec3 clay(float t) {\n  t = clamp(t, 0.0, 1.0);\n  return uTint * (uLight > 0.5 ? mix(vec3(0.20), vec3(1.0), t) : mix(vec3(0.035), vec3(0.97), t));\n}\n\n// Picture colour, cut to a square, y up\nvec3 pic(vec2 uv) { return texture(uImg, vec2(uv.x, 1.0 - uv.y)).rgb; }\n\n// Simple perspective: the stage is -1 to 1 on its shortest side\nvec4 cam(vec3 p) { float w = 1.0 - p.z / 4.4; return vec4(p.xy * uFit, -p.z * 0.22 * w, w); }\n\nconst vec3 SUN = vec3(-0.46, 0.70, 0.55);\n\nuniform vec3 uAccent;\nuniform vec3 uLink;\n// How far a pixel is from the marked element, in CSS pixels\n// With no box on screen, distances start 40px out, so ripples still spread from the centre but nothing is cut out\nfloat fromBox(vec2 px) { if (uBox.z <= 0.0) return length(px - uBox.xy) / uDpr + 40.0; vec2 d = abs(px - uBox.xy) - uBox.zw; return (length(max(d, 0.0)) + min(max(d.x, d.y), 0.0)) / uDpr; }\n\n// A grain too fine to see that stops soft gradients from banding\nfloat grain() { return (h21(gl_FragCoord.xy + fract(uT) * 61.0) - 0.5) / 128.0; }\nfloat gM;\nvec3 gP;\nfloat fillW(float d) { float w = max(fwidth(d), 1e-4); return 1.0 - smoothstep(-w, w, d); }\nfloat rbox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }\nfloat sdRoundBox(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }\nfloat sdEll(vec3 p, vec3 r) { float k0 = length(p / r); float k1 = length(p / (r * r)); return k0 * (k0 - 1.0) / k1; }\nfloat capsule2(vec2 p, float h, float r) { p.y -= clamp(p.y, -h, h); return length(p) - r; }\nfloat sdArc2(vec2 p, float a, float ra, float rb) { vec2 sc = vec2(sin(a), cos(a)); p.x = abs(p.x); return ((sc.y * p.x > sc.x * p.y) ? length(p - sc * ra) : abs(length(p) - ra)) - rb; }\nfloat sdSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }\nfloat sdStar5(vec2 p, float r, float rf) { const vec2 k1 = vec2(0.809016994375, -0.587785252292); const vec2 k2 = vec2(-k1.x, k1.y); p.x = abs(p.x); p -= 2.0 * max(dot(k1, p), 0.0) * k1; p -= 2.0 * max(dot(k2, p), 0.0) * k2; p.x = abs(p.x); p.y -= r; vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0); float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r); return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y); }\nfloat spark4(vec2 p, float s) { s = max(s, 1e-3); vec2 q = abs(p) / s; return (pow(q.x, 0.55) + pow(q.y, 0.55) - 0.95) * s; }\nmat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }\nmat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }\n\n// Eyes acquire a target before the head catches up. Pause at either\n// end of a search sweep so the agent appears to inspect each result.\nvec2 target(float t) {\n  vec2 drift = vec2(0.32 * sin(t * 0.52), 0.13 * sin(t * 0.73));\n  vec2 think = vec2(0.48 * tanh(2.6 * sin(t * 0.68)), 0.60);\n  vec2 scan = vec2(0.78 * tanh(2.8 * sin(t * 0.98)), 0.16 * cos(t * 1.96) - 0.08);\n  vec2 g = drift * uI + mix(think, scan, uR) * uK;\n  g += vec2(0.10, 0.08 + 0.14 * uLevel) * uL + vec2(0.0, 0.16) * uC;\n  return g * (1.0 - uHover * (1.0 - uK * 0.72))\n    + clamp(uMouse, -1.0, 1.0) * (0.78 - 0.55 * uK);\n}\nvec2 gaze() { return target(uT); }\nfloat blinkK() {\n  float bl = fract(uT * 0.19 + 0.4 + 0.05 * sin(uT * 0.52));\n  return smoothstep(0.0, 0.014, bl) - smoothstep(0.017, 0.045, bl);\n}\n// A soft beat in [0,1] with a rounded peak and time to settle.\nfloat beat(float phase) { float a = 0.5 + 0.5*cos(phase); return a*a*a; }\nfloat bandAt(float d, float width) { float x=d/width; return exp(-x*x); }\nfloat voice() { return uS * uLevel; }\nfloat sW() { return uK * uR; }\nfloat tW() { return uK * (1.0 - uR); }\nmat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }\nfloat sdCylY(vec3 p, float r, float h) { vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }\n\n// Each character sets its own framing and six poses. Blend the transforms\n// once per fragment, outside the distance and normal sampling loops.\nmat3 turn;\nvec3 offset;\nvec3 stretch;\nvoid stagePose(float size, vec4 rest, vec4 listen, vec4 think, vec4 search, vec4 create, vec4 talk) {\n  vec4 a = uI*rest + uL*listen + tW()*think + sW()*search + uC*create + uS*talk;\n  vec2 g = target(uT - 0.12);\n  turn = rotX(g.y * 0.38) * rotY(-g.x * 0.46) * rotZ(a.z);\n  offset = vec3(a.xy, 0.105 * uL);\n  float k = a.w - 0.052 * tapBeat() - 0.008 * blinkK();\n  stretch = vec3(1.0 + 0.48*k, 1.0/(1.0+k), 1.0 + 0.48*k) / size;\n}\nvec3 pose(vec3 p) { return (turn * (p - offset)) * stretch; }\n\n// The signature expression is supplied by the character, in eye space.\nfloat maker(vec2 q, float side);\nfloat eyesD(vec2 uv, float sep) {\n  uv -= gaze() * vec2(0.07, 0.05);\n  vec2 q = vec2(abs(uv.x) - sep, uv.y);\n  float idle = capsule2(q, 0.055, 0.048);\n  float lis = capsule2(q, 0.041, 0.062 + 0.009 * uLevel);\n  vec2 lid = vec2(q.x, q.y - 0.018 + 0.24 * q.x);\n  float thk = capsule2(lid.yx, 0.032, 0.026);\n  float hunt = capsule2(q, 0.027, 0.052 + 0.009 * sign(uv.x) * gaze().x);\n  float cre = maker(q, sign(uv.x));\n  float spk = sdArc2(q + vec2(0.0, 0.03), 1.18, 0.058 + 0.012 * uLevel, 0.025);\n  float d = idle * uI + lis * uL + mix(thk, hunt, uR) * uK + cre * uC + spk * uS;\n  d = mix(d, spk, tapBeat() * (uI + uL));\n  return mix(d, capsule2(q.yx, 0.034, 0.012), blinkK() * (uI + uL + sW()));\n}\nfloat mouthD(vec2 uv) {\n  vec2 m = uv - vec2(0.0, -0.15) - gaze() * vec2(0.06, 0.04);\n  float mo = 0.012 + 0.05 * uLevel;\n  return (length(m / vec2(0.05, mo)) - 1.0) * min(0.05, mo) + (1.0 - uS) * 0.4;\n}\nfloat faceD(vec2 uv, float sep) { return min(eyesD(uv, sep), mouthD(uv)); }\n// Eyes and mouth in ink, with a glossy catchlight in each eye\nvoid paintFace(inout vec3 col, vec2 uv, float sep, vec3 ink, float front) {\n  vec2 e = uv - gaze() * vec2(0.07, 0.05);\n  vec2 lens = vec2(e.x - sign(e.x) * sep, e.y);\n  float d = eyesD(uv, sep);\n  float spec = fillW(length(lens - vec2(-0.014, 0.037)) - 0.017);\n  float glint = fillW(length(lens - vec2(0.016, 0.014)) - 0.006);\n  vec3 iris = ink * (0.42 + 0.85 * smoothstep(0.0, 0.09, -lens.y));\n  iris += (1.65 * spec + 0.46 * glint) * (1.0 - tapBeat()) * (uI + uL + sW()) * (1.0 - blinkK());\n  col *= 1.0 - 0.23 * front * bandAt(d,0.016);\n  col = mix(col, iris, fillW(d) * front);\n  col = mix(col, ink, fillW(mouthD(uv)) * front);\n}\n\n// A curved cyclorama with two narrow strip boxes. Evaluate reflections\n// in world space so they slide across the model as its surface turns.\nvec3 env(vec3 r) {\n  vec3 light = vec3(0.012,0.010,0.032) + vec3(0.085,0.095,0.19)*smoothstep(0.2,0.98,r.y);\n  float top = rbox(rot(0.38)*(r.xy-vec2(-0.37,0.75)),vec2(0.34,0.067),0.042);\n  light += vec3(4.8,4.4,4.6)*(1.0-smoothstep(-0.014,0.030,top))*smoothstep(-0.13,0.16,r.z);\n  float warm = dot(r, normalize(vec3(-0.95,0.12,-0.30)));\n  float cool = dot(r, normalize(vec3(0.93,0.32,-0.26)));\n  light += uAccent * 2.6 * smoothstep(0.78,0.99,warm);\n  light += uLink * 2.4 * smoothstep(0.81,0.995,cool);\n  light += vec3(2.2,1.15,1.25)*bandAt(r.z+0.42,0.055)*smoothstep(0.56,0.86,-r.x);\n  light += vec3(1.25,1.8,2.9)*bandAt(r.z+0.30,0.075)*smoothstep(0.45,0.85,r.x);\n  light += vec3(0.54,0.25,0.43)*smoothstep(0.79,1.0,-r.y);\n  light += vec3(1.6,1.65,2.0)*smoothstep(0.92,0.99,dot(r,normalize(vec3(0.33,0.76,-0.6))));\n  return light;\n}\n// Clear coat, with a bright rolled edge and a dark band just inside.\nvec3 lacquer(vec3 n, vec3 rd, vec3 tint) {\n  float f = clamp(dot(n,-rd),0.0,1.0);\n  float side = smoothstep(-0.72,0.72,n.x+0.28*n.y);\n  vec3 rim = mix(uAccent, uLink, side);\n  return tint * rim * (1.12*bandAt(f-0.20,0.085)+0.34*bandAt(f-0.44,0.10))\n    + (0.11+0.85*pow(1.0-f,3.0))*env(reflect(rd,n));\n}\nfloat nap(vec3 q) {\n  vec3 p=q*130.0;\n  return 0.70*noise(p*vec3(1.5,0.45,0.9)) + 0.30*noise(p*2.0);\n}\nvec3 blush(vec3 col, vec2 uv, float gap, float strength) {\n  vec2 c = (vec2(abs(uv.x)-gap,uv.y+0.075))/vec2(0.106,0.068);\n  return mix(col,vec3(1.0,0.18,0.24),exp(-dot(c,c))*strength);\n}\nconst vec3 KEY = vec3(-0.50, 0.70, 0.55);\n// base colour, gloss 0 matte to 1 lacquer, sss how much light soaks through, rim a coloured edge light, occ ambient occlusion\nvec3 shade(vec3 base, vec3 n, vec3 rd, float gloss, float sss, vec3 rim, float occ) {\n  vec3 L = normalize(KEY);\n  float ndl = dot(n, L);\n  float ndv = max(dot(n, -rd), 0.0);\n  float wrap = 0.18 + 0.42 * sss;\n  float key = clamp((ndl + wrap)/(1.0 + wrap),0.0,1.0);\n  vec3 sky = mix(vec3(0.15,0.075,0.14),vec3(0.26,0.32,0.49),0.5+0.5*n.y);\n  vec3 col = base*(sky + vec3(1.0,0.92,0.86)*key*key*1.27);\n  col += base*base * sss * (0.24 + 0.2*smoothstep(0.3,1.0,-n.y));\n  col += vec3(1.0,0.49,0.22)*smoothstep(0.60,0.99,dot(n,normalize(vec3(-0.90,0.16,-0.39))))*(0.45+sss);\n  col += vec3(0.21,0.38,0.96)*smoothstep(0.65,0.98,dot(n,normalize(vec3(0.92,0.05,-0.4))))*0.85;\n  col *= occ;\n  vec3 reflected = env(reflect(rd,n));\n  col += reflected*(0.015+0.35*gloss*gloss)*occ;\n  col += gloss*lacquer(n,rd,0.5+base*0.5);\n  col += (rim+base*0.32)*pow(max(0.0,1.0-ndv),2.6)*(1.5-0.6*gloss);\n  col += vec3(1.0,0.90,0.76)*pow(max(0.0,dot(n,normalize(L-rd))),13.0+90.0*gloss)*(0.095+0.32*gloss);\n  return col;\n}\n\nfloat maker(vec2 q, float side) { return min(capsule2(q,.065,.021),capsule2(q.yx,.065,.021)); }\n\n// Horizontal and vertical travel, roll in radians, and stretch.\nvoid perform() {\n  stagePose(1.19,\n    vec4(0.0, .025*sin(uT*1.5), -0.16, 0.0), // idle\n    vec4(0.0, 0.04, 0.24, .06*uLevel), // listening\n    vec4(0.0, 0.055, -0.28, -0.065), // thinking\n    vec4(.11*gaze().x, 0.0, .1*gaze().x, -0.09), // searching\n    vec4(0.0, .095*beat(uB*3.), .26*sin(uB*3.), 0.07), // creating\n    vec4(0.0, 0.0, 0.0, -.14*uLevel) // speaking\n  );\n}\n\nfloat body(vec3 q) { q.xy *= 1.0+0.18*q.z*q.z;\n  return sdRoundBox(q, vec3(0.56, 0.45, 0.42), 0.29); }\nvec3 surf(vec3 q, vec3 n, vec3 rd, float occ) {\n  float ndv = max(dot(n, -rd), 0.0);\n  vec3 col = shade(vec3(0.03, 0.03, 0.045), n, rd, 1.0, 0.0, vec3(0.0), occ);\n  vec3 rimC = mix(uAccent, uLink, 0.5 + 0.5 * q.x / 0.6);\n  col += rimC * (tapWave(v) + uL * uLevel * 0.45) * (0.15 + 0.72 * (1.0 - ndv));\n  col += rimC * pow(1.0 - ndv, 2.5) * smoothstep(0.3, -0.6, n.y) * (1.2 + 0.6 * voice() + 0.4 * uC);\n  float front = smoothstep(0.15, 0.30, q.z);\n  vec2 eye = (q.xy - vec2(0.,0.015))/1.28 - gaze()*.06;\n  vec2 e = vec2(abs(eye.x)-.16,eye.y);\n  float d = sdArc2(e+vec2(0.,.048),1.38,.086,.026);\n  float focus = capsule2(rot(.42*sign(eye.x))*e,.055,.030);\n  float lens = abs(length(e)-(.06+.032*uLevel))-.019;\n  float line = capsule2(e.yx,.064,.019);\n  float plus = min(capsule2(e,.067,.02),line);\n  d = uI*mix(d,line,blinkK()) + uL*lens + tW()*line + sW()*focus\n    + uC*plus + uS*capsule2(e,.02+.078*uLevel,.046);\n  d = mix(d,line,tapBeat());\n  col = mix(col, mix(vec3(1.7), uAccent * 1.9, 0.20), fillW(d) * front);\n  col += mix(vec3(0.6, 0.8, 1.0), uLink, 0.5) * exp(-max(d, 0.0) * 30.0) * 0.45 * front;\n  return col;\n}\nvec4 aura(float md) { return vec4(0.0); }float map(vec3 p) { return body(pose(p)) * 0.84; }\nvec3 calcN(vec3 p) {\n  const vec2 k = vec2(1.0, -1.0); float h = 0.0015;\n  return normalize(k.xyy * map(p + k.xyy * h) + k.yyx * map(p + k.yyx * h) + k.yxy * map(p + k.yxy * h) + k.xxx * map(p + k.xxx * h));\n}\nfloat calcAO(vec3 p, vec3 n) { float o = 0.0, s = 1.0; for (int i = 1; i <= 4; i++) { float h = 0.05 * float(i); o += (h - map(p + n * h)) * s; s *= 0.6; } return clamp(1.0 - 2.2 * o, 0.0, 1.0); }\nvoid main() {\n  perform();\n  vec3 ro = vec3(0.0, 0.0, 3.0);\n  vec3 rd = normalize(vec3(v * 0.33, -1.0));\n  float t = 1.8, md = 1e3, mt = 1.8;\n  for (int i = 0; i < 90; i++) {\n    float d = map(ro + rd * t);\n    if (d < md) { md = d; mt = t; }\n    if (d < 0.0006 || t > 4.6) break;\n    t += d;\n  }\n  float pw = 1.85 / min(uRes.x, uRes.y);\n  float a = 1.0 - smoothstep(0.0, pw, md);\n  vec3 col = vec3(0.0);\n  if (a > 0.0) {\n    vec3 p = ro + rd * mt;\n    vec3 n = calcN(p);\n    float ao = calcAO(p, n);\n    vec3 q = pose(p);\n    body(q);\n    col = surf(q, n, rd, ao);\n    col = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0);\n  }\n  vec4 au = aura(md) * (1.0 - smoothstep(0.62, 0.98, length(v)));\n  o = vec4(col * a + au.rgb * (1.0 - a), a + au.a * (1.0 - a));\n}\n";

  var STATES = ['idle', 'listening', 'thinking', 'searching', 'creating', 'speaking'];
  var UNIFORMS = ['uT','uV','uB','uLevel','uLight','uHover','uPic','uI','uL','uK','uC','uS','uR',
    'uRes','uFit','uDpr','uBox','uSpin','uTap','uMouse','uInk','uBg','uTint','uAccent','uLink'];

  function hex(css, fb) {
    css = (css || '').trim();
    if (!css) return fb;
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(css);
    if (m) {
      var h = m[1]; if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
      var n = parseInt(h, 16);
      return [((n>>16)&255)/255, ((n>>8)&255)/255, (n&255)/255];
    }
    var r = /rgba?\(([^)]+)\)/.exec(css);
    if (r) { var p = r[1].split(',').map(parseFloat); return [p[0]/255, p[1]/255, p[2]/255]; }
    return fb;
  }
  function probeColor(css, fb) {
    try {
      var c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      c.clearRect(0,0,1,1); c.fillStyle = css; c.fillRect(0,0,1,1);
      var d = c.getImageData(0,0,1,1).data;
      return d[3] < 128 ? fb : [d[0]/255, d[1]/255, d[2]/255];
    } catch (e) { return fb; }
  }
  function voice(t) {
    var syl = Math.pow(0.5 + 0.5 * Math.sin(t * 9.1 + Math.sin(t * 3.3) * 1.6), 1.4);
    var phr = Math.min(1, Math.max(0, 0.62 + 0.7 * Math.sin(t * 1.15) + 0.35 * Math.sin(t * 2.7 + 1)));
    return 0.08 + 0.92 * syl * phr;
  }

  function create(host, options) {
    var opts = Object.assign({ state: 'idle', level: null, interactive: true }, options || {});
    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    host.style.position = 'relative';
    host.appendChild(canvas);
    var gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
    if (!gl) { canvas.remove(); return null; }

    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    var u = {};
    UNIFORMS.forEach(function (k) { u[k] = gl.getUniformLocation(prog, k); });
    var vao = gl.createVertexArray();

    var state = STATES.indexOf(opts.state) >= 0 ? opts.state : 'idle';
    var slot = function (s) { return ({ idle:0, listening:1, thinking:2, searching:2, creating:3, speaking:4 })[s]; };
    var weight = [0,1,2,3,4].map(function (i) { return Number(i === slot(state)); });
    var speed = [0,0,0,0,0];
    var hurry = Number(state === 'searching');
    var time = 60, voiced = 0, loud = 0, built = 0, was = state;
    var spin = [0,0,0];
    var tap = { x:0, y:0, age:1 };
    var pointer = { x:0, y:0, toX:0, toY:0, on:0, hover:0 };
    var ink = [1,1,1], tint = [1,1,1], surface = [0,0,0], light = 0;
    var accent = [0.88,0.14,0.14], link = [0.58,0.73,0.93];
    var pal = new Float32Array(15);
    var box = [0.5, 0.5, 0, 0];
    var raf = 0, last = 0, frame = 0, disposed = false, visible = true, paused = false;

    function readColors() {
      var cs = getComputedStyle(host), root = getComputedStyle(document.documentElement);
      function pick(k, fb) { return (cs.getPropertyValue(k) || root.getPropertyValue(k) || '').trim() || fb; }
      ink = probeColor(pick('--text', '#f3f1ed'), [1,1,1]);
      accent = probeColor(pick('--accent', '#e02424'), accent);
      link = probeColor(pick('--link', '#93baed'), link);
      surface = probeColor(cs.backgroundColor, [0.05,0.05,0.06]);
      light = surface[0]*0.3 + surface[1]*0.59 + surface[2]*0.11 > 0.5 ? 1 : 0;
      var most = Math.max(ink[0], ink[1], ink[2]);
      tint = most - Math.min(ink[0], ink[1], ink[2]) > 0.12 ? [ink[0]/most, ink[1]/most, ink[2]/most] : [1,1,1];
      var ramp = [surface, surface, ink, accent, link];
      for (var i = 0; i < 5; i++) pal.set(ramp[i], i*3);
    }
    function findBox() {
      var el = host.querySelector('[data-origin]');
      if (!el || !el.getClientRects().length) { box[2] = box[3] = 0; return; }
      var a = host.getBoundingClientRect(), b = el.getBoundingClientRect();
      box[0] = (b.left + b.width/2 - a.left) / a.width;
      box[1] = 1 - (b.top + b.height/2 - a.top) / a.height;
      box[2] = b.width/2 / a.width; box[3] = b.height/2 / a.height;
    }

    function draw(now) {
      if (disposed) return;
      raf = 0;
      var real = (last ? Math.min((now - last)/1000, 0.05) : 0);
      last = now;
      if (paused || !visible || document.hidden) { raf = requestAnimationFrame(draw); return; }
      if (frame++ % 20 === 0) { readColors(); findBox(); }
      var omega = 4 / 0.3;
      var decay = Math.exp(-omega * real);
      for (var i = 0; i < 5; i++) {
        var to = Number(i === slot(state));
        var off = weight[i] - to;
        var imp = (speed[i] + omega * off) * real;
        weight[i] = to + (off + imp) * decay;
        speed[i] = (speed[i] - omega * imp) * decay;
      }
      hurry += (Number(state === 'searching') - hurry) * (1 - decay);
      time += real * (0.75 + weight[1]*0.1 + weight[2]*0.55 + weight[3]*0.25 + weight[4]*0.25 + hurry*0.9);
      if (state === 'creating') built = was === 'creating' ? built + real : 0;
      spin[0] += real * weight[0]; spin[1] += real * weight[2] * (1 - hurry); spin[2] += real * weight[3];
      was = state;
      var given = typeof opts.level === 'number' ? opts.level : null;
      var amp = given !== null ? Math.max(0, Math.min(1, given)) : voice(now/1000);
      var heard = amp * (weight[4] + weight[1]*0.55);
      loud += (heard - loud) * (1 - Math.exp(-real*14));
      voiced += real * (0.6 + loud*5);
      var follow = 1 - Math.exp(-real * 15);
      tap.age = opts.interactive ? Math.min(1, tap.age + real/0.4) : 1;
      pointer.x += (pointer.toX - pointer.x) * follow;
      pointer.y += (pointer.toY - pointer.y) * follow;
      pointer.hover += (Number(pointer.on && opts.interactive) - pointer.hover) * follow;

      var w = Math.max(1, Math.round(host.clientWidth * Math.min(devicePixelRatio || 1, 1.5)));
      var h = Math.max(1, Math.round(host.clientHeight * Math.min(devicePixelRatio || 1, 1.5)));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      var least = Math.min(w, h);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.uniform1f(u.uT, time); gl.uniform1f(u.uV, voiced); gl.uniform1f(u.uB, built);
      gl.uniform3fv(u.uSpin, spin); gl.uniform3f(u.uTap, tap.x, tap.y, tap.age);
      gl.uniform1f(u.uLevel, loud); gl.uniform1f(u.uLight, light);
      gl.uniform1f(u.uHover, pointer.hover); gl.uniform1f(u.uPic, 0);
      gl.uniform1f(u.uI, weight[0]); gl.uniform1f(u.uL, weight[1]); gl.uniform1f(u.uK, weight[2]);
      gl.uniform1f(u.uC, weight[3]); gl.uniform1f(u.uS, weight[4]); gl.uniform1f(u.uR, hurry);
      gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uDpr, Math.min(devicePixelRatio || 1, 1.5));
      gl.uniform4f(u.uBox, box[0]*w, box[1]*h, box[2]*w, box[3]*h);
      gl.uniform2f(u.uFit, least/w, least/h);
      gl.uniform2f(u.uMouse, pointer.x*pointer.hover, pointer.y*pointer.hover);
      gl.uniform3fv(u.uInk, ink); gl.uniform3fv(u.uBg, surface); gl.uniform3fv(u.uTint, tint);
      gl.uniform3fv(u.uAccent, accent); gl.uniform3fv(u.uLink, link);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(draw);
    }
    function move(e) {
      var r = host.getBoundingClientRect(), half = Math.min(r.width, r.height)/2;
      if (!half) return;
      pointer.toX = (e.clientX - r.left - r.width/2)/half;
      pointer.toY = -(e.clientY - r.top - r.height/2)/half;
      pointer.on = 1;
    }
    function down(e) { move(e); tap.x = pointer.toX; tap.y = pointer.toY; tap.age = 0; }
    function leave() { pointer.on = 0; }
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerdown', down);
    host.addEventListener('pointerleave', leave);
    var io = new IntersectionObserver(function (e) { visible = !!(e[0] && e[0].isIntersecting); }, { threshold: 0.01 });
    io.observe(host);
    var mo = new MutationObserver(function () { readColors(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style','class'] });
    readColors();
    raf = requestAnimationFrame(draw);
    return {
      setState: function (s) { if (STATES.indexOf(s) >= 0) state = s; },
      getState: function () { return state; },
      refreshTheme: readColors,
      pause: function () { paused = true; },
      resume: function () { paused = false; last = 0; },
      dispose: function () { disposed = true; cancelAnimationFrame(raf); io.disconnect(); mo.disconnect();
        host.removeEventListener('pointermove', move); host.removeEventListener('pointerdown', down);
        host.removeEventListener('pointerleave', leave); canvas.remove(); }
    };
  }
  global.SerumAgentFace = { create: create, STATES: STATES };
})(window);

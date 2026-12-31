layout(std140) uniform Globals {
  vec4 view; vec4 look; vec4 cam; vec4 place; vec4 accent; vec4 light; vec4 door;
} g;

float vn3(vec3 p) {
  float k = floor(p.z);
  float f = p.z - k;
  vec2 o = vec2(37.0, 17.0);
  return mix(vn(p.xy + o * k), vn(p.xy + o * (k + 1.0)), f * f * (3.0 - 2.0 * f));
}

// A hair line on every whole number. Lines closer than a pixel settle to their average.
float lines(float x, float w, float fw) {
  float l = 1.0 - smoothstep(w * 0.5 - fw, w * 0.5 + fw, 0.5 - abs(fract(x) - 0.5));
  return mix(l, w, smoothstep(0.25, 0.7, fw));
}

// The disk after turning for `age` seconds: engraved lines, how red it is, and wet strands.
vec3 disk(vec2 q, float r, float age, float fr) {
  float theta = atan(q.y, q.x);
  float th = theta + age * (0.5 * pow(max(r, 0.087) / 0.3, -1.5) + 0.05);
  vec2 a = vec2(cos(th), sin(th));
  float lr = log(max(r, 0.0001));
  float w1 = vn3(vec3(a * 1.3 + 9.0, lr * 2.0 + 3.1));
  float w2 = vn3(vec3(a * 4.0 + 20.0, lr * 7.0 - 1.7));
  float arm = sin(2.0 * theta + 6.5 * lr);
  float rr = r * (1.0 + 0.06 * (w1 - 0.5) + 0.012 * arm) + 0.005 * (w2 - 0.5);
  float dens = g.cam.w;
  float dash1 = smoothstep(0.3, 0.62, vn3(vec3(a * 2.2 + 5.0, r * dens * 0.09)));
  float dash2 = smoothstep(0.36, 0.7, vn3(vec3(a * 4.5 + 13.0, r * dens * 0.14 + 9.0)));
  float s = lines(rr * dens, 0.17, fr * dens) * dash1;
  s += 0.6 * lines(rr * dens * 1.618 + 0.7 * w2, 0.14, fr * dens * 1.618) * dash2;
  s += 0.25 * lines(rr * dens * 0.47 + 0.3 * w1, 0.18, fr * dens * 0.47) * (0.4 + 0.6 * dash2);
  float band = vn3(vec3(a * 1.7 + 3.0, r * 6.0 + 11.0)) + 0.16 * arm;
  float flow = vn3(vec3(a * 2.6 + 31.0, lr * 8.0 + 2.0 * w1));
  float strand = 1.0 - abs(2.0 * flow - 1.0);
  return vec3(s, smoothstep(0.34, 0.5, band), strand * strand * strand * strand);
}

void main() {
  float t = g.view.w;
  float dive = g.look.w;
  float feed = g.look.z;
  float zoom = g.cam.x;
  vec2 uv = (v_uv - 0.5) * vec2(g.view.x / g.view.y, 1.0);
  vec2 c = g.place.xy;
  vec2 p = (uv - c - g.look.xy * 0.012) / zoom;
  float ca = cos(g.cam.z);
  float sa = sin(g.cam.z);
  vec2 pr = vec2(ca * p.x - sa * p.y, sa * p.x + ca * p.y);
  vec2 q = vec2(pr.x, pr.y / g.cam.y);
  float r = length(q);
  float d = max(length(p), 0.00001);
  vec2 dir = p / d;
  float px = 1.0 / (g.view.y * g.view.z * zoom);
  float fr = fwidth(r);
  float hole = 0.056 * (1.0 + 0.06 * feed);
  vec3 blood = to_light(g.accent.rgb);
  vec3 bone = to_light(g.light.rgb);

  // Walls of tissue around it, engraved like an old anatomy plate.
  vec2 far = p * (1.0 - min(hole * hole * 2.9 / (d * d), 1.6)) + c;
  vec3 n1 = gnd(far * 1.5 + vec2(3.0, t * 0.012));
  vec2 w = far + 0.2 * vec2(n1.z, -n1.y);
  float den = 0.5 + 0.5 * gnd(w * 2.4 + 5.0).x + 0.27 * gnd(w * 5.7 + 1.0).x + 0.15 * gnd(w * 12.7).x + 0.08 * gnd(w * 29.0).x;
  float mask = smoothstep(0.03, 0.36, abs(pr.y + 0.12 * pr.x) - 0.03);
  float body = den + 0.5 * (mask - 1.0) + 0.04;
  float contour = den * 42.0;
  float fc = fwidth(contour);
  float cut = max(lines(contour, 0.16, fc), 0.45 * lines(contour * 2.7 + 1.3, 0.12, fc * 2.7));
  float cover = smoothstep(0.5, 0.55, body) * (1.0 - smoothstep(0.1, 0.5, dive));
  float rim = 1.0 - smoothstep(0.0, 0.08, body - 0.5);
  float near = exp(-d * 1.9);
  vec3 col = blood * 0.012 * exp(-d * 2.0);
  col = mix(col, blood * 0.006 + mix(blood * 0.7, bone * 0.55, rim * near) * cut * (0.22 + 0.9 * rim) * (0.25 + 1.1 * near), cover);

  // Two turns of the disk take over from each other, so it never winds up into mush.
  float turn = fract(t / 60.0);
  float other = fract(t / 60.0 + 0.5);
  float part = abs(2.0 * turn - 1.0);
  vec3 k = mix(disk(q, r, 6.0 + turn * 60.0, fr), disk(q, r, 6.0 + other * 60.0, fr), part);
  float fall = smoothstep(0.12, 0.6, dive);
  float inner = hole * mix(1.55, 0.9, fall);
  float hot = exp(-max(r - inner, 0.0) / (hole * 2.2)) * (1.0 - 0.94 * fall);
  float prof = smoothstep(0.1, 0.3, r) * (1.0 - smoothstep(0.7, 1.15, r));
  float red = mix(k.y * (0.3 + 0.7 * prof), 0.75 + 0.25 * k.y, fall);
  float edge = smoothstep(inner, inner * 1.18, r) * (1.0 - smoothstep(0.75, 1.35, r));
  float bright = edge * (0.32 + 1.25 * exp(-max(r - inner, 0.0) * 1.9) + 1.6 * hot) * (1.0 - 0.38 * q.x / max(r, 0.0001));
  vec3 ink = mix(mix(bone * 0.34, blood * (1.9 + 0.5 * fall), red), bone * 1.6, clamp(hot * 1.1, 0.0, 1.0));
  vec3 gas = blood * (0.02 + 0.3 * k.z * k.z * (0.2 + red)) + bone * hot * 0.03;
  vec3 plate = (ink * k.x + gas) * bright * (1.0 + 0.7 * feed);
  float inside = 1.0 - smoothstep(hole - px, hole + px, d);
  float back = smoothstep(-0.25 * px, 1.5 * px, pr.y) * (1.0 - smoothstep(0.2, 0.6, dive));

  // The hole itself. At the end of the fall it opens onto the next page.
  vec2 sp = p / hole;
  float z = sqrt(max(0.0, 1.0 - dot(sp, sp)));
  float open = smoothstep(0.7, 0.98, dive);
  vec3 pit = blood * 0.02 + blood * pow(1.0 - z, 4.0) * 0.5 * (1.0 - open);
  col = mix(col, mix(pit, to_light(g.door.rgb) * 1.02, open), inside);
  col += plate * (1.0 - inside * max(back, fall)) * (1.0 + 0.5 * fall);

  // Light bent around the hole: a thin ring, and the far side of the disk lifted over the top.
  float up = dot(dir, vec2(sa, ca));
  float outside = 1.0 - inside;
  float ring = exp(-sq((d - hole * 1.03) / (hole * 0.035))) * (0.5 + 0.9 * smoothstep(-0.4, 1.0, up));
  float arc = exp(-sq((d - hole * 1.3) / (hole * 0.13))) * smoothstep(-0.1, 0.8, up);
  arc *= 0.35 + 0.9 * lines(d / hole * 9.0 + vn(dir * 5.0 + 9.0), 0.4, px / hole * 9.0);
  float halo = exp(-max(d - hole, 0.0) / (hole * 0.8)) * (0.35 + 0.65 * smoothstep(-0.3, 1.0, up)) * outside;
  float rays = pow(vn(dir * 6.0 + vec2(40.0, t * 0.05)), 3.0) * exp(-max(d - hole, 0.0) / (hole * 2.4)) * smoothstep(0.15, 1.0, up) * outside;
  float calm = 1.0 - 0.9 * fall;
  col += (bone * (ring * 1.5 + halo * 0.4 + rays * 1.1) + mix(blood * 1.6, bone, 0.45) * arc * 0.95) * (1.0 + 1.3 * feed) * calm;

  // Blood cells drifting out of it. The fall rushes them past.
  for (int i = 0; i < 11; i++) {
    float n = float(i);
    float a = hash1(vec2(n, 3.0));
    float b = hash1(vec2(n, 11.0));
    float e = hash1(vec2(n, 23.0));
    float life = fract(a + t * (0.012 + 0.016 * b) + dive * (0.9 + 0.8 * e));
    float reach = 0.1 * exp(life * 2.9);
    float way = 6.2832 * b + t * 0.03;
    vec2 at = c + reach * vec2(cos(way) * 1.25, sin(way) * 0.8);
    float size = 0.009 * exp(life * 2.7) * (0.7 + 0.6 * e);
    vec2 v = (uv - at) / size;
    if (dot(v, v) < 2.6) {
      float roll = 6.2832 * e + t * (0.2 + 0.3 * a);
      vec2 ax = vec2(cos(roll), sin(roll));
      float lean = 0.42 + 0.58 * abs(cos(t * (0.15 + 0.2 * b) + 6.0 * a));
      vec2 m = vec2(dot(v, ax), dot(v, vec2(-ax.y, ax.x)) / lean);
      float rr = max(length(m), 0.0001);
      float soft = 0.05 + 0.4 * smoothstep(0.6, 1.0, life);
      float seen = (1.0 - smoothstep(1.0 - soft, 1.0 + soft, rr)) * smoothstep(0.02, 0.2, life) * (1.0 - smoothstep(0.84, 1.0, life));
      // Thick at the edge and dented in the middle.
      float nr = 0.95 * smoothstep(0.62, 1.0, rr) - 0.6 * sin(min(rr / 0.7, 1.0) * 3.1416);
      vec2 flat_n = m / rr * nr;
      vec2 sn = flat_n.x * ax + flat_n.y * vec2(-ax.y, ax.x);
      vec3 nn = normalize(vec3(sn, sqrt(max(1.0 - nr * nr, 0.06))));
      vec3 l = normalize(vec3(normalize(c - at + 0.0001), 0.5));
      float lit = max(dot(nn, l), 0.0);
      vec3 cell = blood * (0.05 + 0.75 * lit) + bone * pow(max(dot(nn, normalize(l + vec3(0.0, 0.0, 1.0))), 0.0), 40.0) * 0.8;
      col = mix(col, cell * (0.35 + 0.8 * exp(-reach)), seen * (1.0 - open));
    }
  }

  col = 1.0 - exp(-col * 1.3);
  col *= mix(0.72 + 0.28 * smoothstep(0.0, 0.5, dot(col, vec3(0.4))), 1.0, open);
  float dark = mix(1.0 - smoothstep(0.25, 1.15, length((v_uv - 0.5) * vec2(1.25, 1.05))), 1.0, open);
  col = mix(col * dark, to_light(g.door.rgb), open * inside);
  vec3 o = to_screen(sat(col));
  float grain = hash1(floor(v_uv * g.view.xy * g.view.z) + floor(t * 24.0) * vec2(37.0, 91.0)) - 0.5;
  o += grain * 0.05 * (1.0 - open) * (0.3 + dot(o, vec3(0.3, 0.6, 0.1)));
  o_color = vec4(sat(o), 1.0);
}

layout(std140) uniform Globals {
  vec4 view; vec4 flow; vec4 cam; vec4 page; vec4 base; vec4 accent; vec4 light;
} g;

const float TREAD = 1.0;
const float RISER = 0.8;

// Distance to the stairs, which run down along x. Only the step below and the one behind can be nearest.
float stairs(vec2 p, float round_) {
  float i = floor(p.x / TREAD);
  vec2 a = p - vec2((i + 1.0) * TREAD, -i * RISER);
  vec2 b = p - vec2(i * TREAD, -(i - 1.0) * RISER);
  float da = length(max(a, vec2(0.0))) + min(max(a.x, a.y), 0.0);
  float db = length(max(b, vec2(0.0))) + min(max(b.x, b.y), 0.0);
  // Liquid fills the inner corners instead of creasing in them.
  float h = max(round_ - abs(da - db), 0.0) / max(round_, 0.0001);
  return min(da, db) - h * h * round_ * 0.25;
}

// How far the flood has gone past a place. `u` is the way down along the steps, `z` is across them.
float past(float u, float z) {
  float f = g.flow.x;
  return f + gnd(vec2(z * 0.55, 1.0 + f * 0.06)).x * 1.5 + gnd(vec2(z * 1.5, 5.0 + f * 0.13)).x * 0.75 + gnd(vec2(z * 3.3, 9.0 + f * 0.1)).x * 0.14 - u;
}

float depth(float u, float z) {
  float f = g.flow.x;
  if (u > f + 2.2 || u < f - g.flow.y - 2.5) { return 0.0; }
  float s = past(u, z);
  if (s < 0.0) { return 0.0; }
  float t = g.view.w;
  float skin = 0.06 * gnd(vec2(u * 0.9 - t * 1.5, z * 1.1)).x + 0.035 * gnd(vec2(u * 1.1 - t * 2.0, z * 3.1)).x;
  float rise = clamp(s / 0.42, 0.0, 1.0);
  float body = sqrt(rise * (2.0 - rise));
  float gone = 1.0 - smoothstep(g.flow.y * 0.4, g.flow.y, s + 1.9 * gnd(vec2(z * 1.7, u * 0.25)).x);
  float o = (s - 0.42) / 0.36;
  return max((0.12 + skin) * body * gone + 0.11 * exp(-o * o) * body, 0.0) * g.flow.w;
}

float field(vec3 p) {
  float d = stairs(p.xy, 0.0);
  if (d > 0.4) { return d - 0.3; }
  float deep = depth(p.x - p.y, p.z);
  return stairs(p.xy, min(deep * 3.0, 0.34)) - deep;
}

// A dark room with a long window and a lamp, which is what the blood reflects.
float room(vec3 r) {
  float window = smoothstep(0.66, 0.82, r.y) * (1.0 - smoothstep(0.86, 0.99, r.y)) * smoothstep(-0.9, -0.3, r.z);
  float lamp = smoothstep(0.9, 0.99, dot(r, normalize(vec3(0.35, 0.75, -0.62))));
  float door = smoothstep(0.75, 0.95, r.x) * smoothstep(-0.3, 0.1, r.y) * 0.35;
  return window * 1.0 + lamp * 1.8 + door + 0.02;
}

void main() {
  float t = g.view.w;
  vec2 uv = (v_uv - 0.5) * vec2(g.view.x / g.view.y, 1.0) * g.cam.y;
  float yaw = 0.7854 + g.cam.z;
  float pitch = 0.6155 + g.cam.w;
  vec3 fwd = -vec3(cos(pitch) * cos(yaw), sin(pitch), cos(pitch) * sin(yaw));
  vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
  vec3 upv = cross(right, fwd);
  float along = g.cam.x / (TREAD + RISER);
  vec3 mid = vec3(along * TREAD, -along * RISER, along * g.page.y);
  vec3 ro = mid + right * uv.x + upv * uv.y;
  // Everything lies in a thin slab under the plane through the edges of the steps.
  vec3 tilt = vec3(RISER, TREAD, 0.0) / length(vec2(RISER, TREAD));
  float top = RISER * TREAD / length(vec2(RISER, TREAD)) + 0.3;
  float down = dot(fwd, tilt);
  float s = (top - dot(ro, tilt)) / down;
  float last = (-0.02 - dot(ro, tilt)) / down;
  vec3 p = ro + fwd * s;
  for (int i = 0; i < 40; i++) {
    float d = field(p);
    if (d < 0.002 || s > last) { break; }
    s += d * 0.85;
    p = ro + fwd * s;
  }

  vec2 e = vec2(0.012, -0.012);
  vec3 n = normalize(e.xyy * field(p + e.xyy) + e.yyx * field(p + e.yyx) + e.yxy * field(p + e.yxy) + e.xxx * field(p + e.xxx));
  float u = p.x - p.y;
  float per = TREAD + RISER;
  float k = floor(u / per);
  float lu = u - k * per;
  float riser = step(TREAD, lu);
  float high = mix(TREAD, RISER, riser);
  float lv = (lu - riser * TREAD) / high;
  float line = 2.0 * k + riser;
  float rows = g.page.x;
  float thick = depth(u, p.z);
  float ran = past(u, p.z);

  // The word painted on this face.
  float x = 0.5 - (p.z - (k + 0.5 * riser) * g.page.y) / (8.0 * high);
  float in_page = step(0.0, line) * step(line, rows - 0.5) * step(0.002, x) * step(x, 0.998);
  float lod = max(log2(g.cam.y / (g.view.y * g.view.z) / (8.0 * high / 2048.0)), 0.0);
  vec2 at = vec2(x, (line + clamp(lv, 0.01, 0.99)) / rows);
  float word = textureLod(t0, at, lod).r * in_page;
  float wide = textureLod(t0, at + vec2(0.0016, 0.0), lod + 1.6).r - textureLod(t0, at - vec2(0.0016, 0.0), lod + 1.6).r;
  float tall = textureLod(t0, at + vec2(0.0, 0.012 / rows), lod + 1.6).r - textureLod(t0, at - vec2(0.0, 0.012 / rows), lod + 1.6).r;
  // Blood soaks into the stone unevenly.
  float soak = gnd(vec2(p.z * 2.6, u * 3.4)).x;
  word *= max(g.flow.z, smoothstep(0.0, 0.25, ran));
  float behind = smoothstep(0.0, 0.2, ran);
  float streak = smoothstep(0.24, 0.5, gnd(vec2(p.z * 5.5 + 0.3 * gnd(vec2(u * 2.0, p.z)).x, u * 0.2)).x);
  float left = behind * streak * (1.0 - smoothstep(g.flow.y * 0.8, g.flow.y + 6.0, ran));
  float haze = behind * (1.0 - smoothstep(g.flow.y * 0.5, g.flow.y + 3.0, ran));

  vec3 stone = to_light(g.base.rgb);
  vec3 bone = to_light(g.light.rgb);
  vec3 blood = to_light(g.accent.rgb);
  float dark = g.page.z;
  vec3 plain = mix(vec3(0.0, 1.0, 0.0), vec3(1.0, 0.0, 0.0), riser);
  float shade = mix(1.0, 0.7, riser) * (0.86 + 0.14 * smoothstep(0.0, 0.5, mix(lv, 1.0 - lv, riser)));
  shade *= 0.97 + 0.06 * vn(vec2(p.z, u) * 60.0) - 0.05 * smoothstep(0.1, 0.5, gnd(vec2(p.z * 0.8, u * 1.7)).x);
  // The edge of each step catches the light.
  float lip = 1.0 - smoothstep(0.0, 0.02, abs(lu - TREAD));
  vec3 rock = mix(stone * shade, stone + bone * (mix(0.035, 0.012, riser) * shade + 0.05 * lip), dark);
  rock *= 1.0 - 0.45 * smoothstep(-0.5, 0.0, ran) * (1.0 - smoothstep(0.0, 0.05, ran));

  vec3 lamp = normalize(vec3(0.55, 0.75, -0.35));
  // Dried blood keeps a little gloss, raised at the edge of each letter.
  float mark = clamp(max(word * (0.96 + 0.2 * soak), max(left * 0.75, haze * 0.16)), 0.0, 1.0);
  vec3 across = vec3(0.0, 0.0, -1.0);
  vec3 along_n = mix(vec3(1.0, 0.0, 0.0), vec3(0.0, -1.0, 0.0), riser);
  vec3 wn = normalize(plain - (across * wide + along_n * tall) * 0.7 + 0.05 * soak);
  vec3 shine = reflect(fwd, wn);
  float wet = 0.35 + 0.65 * haze;
  vec3 dried = blood * mix(0.62, 0.42, riser) * (0.75 + 0.35 * max(dot(wn, lamp), 0.0)) + bone * room(shine) * 0.07 * wet;
  vec3 col = mix(rock, dried, mark);

  // The flood: dark where it is deep, clear and bright where it is thin.
  float face = clamp(dot(n, -fwd), 0.0, 1.0);
  float fres = 0.04 + 0.96 * pow(1.0 - face, 5.0);
  vec3 body = blood * mix(0.72, 0.1, smoothstep(0.05, 0.21, thick)) * (0.25 + 0.95 * max(dot(n, lamp), 0.0));
  vec3 gloss = bone * room(reflect(fwd, n)) * (0.13 + 1.1 * fres);
  float glint = pow(max(dot(n, normalize(lamp - fwd)), 0.0), 180.0);
  float foam = smoothstep(0.34, 0.5, gnd(vec2(u * 3.0 - t * 2.6, p.z * 5.0)).x) * smoothstep(0.0, 0.3, ran) * (1.0 - smoothstep(0.3, 1.1, ran));
  body += blood * foam * 0.25;
  col = mix(col, body + gloss + bone * glint * 1.4, smoothstep(0.003, 0.03, thick));

  vec3 o = to_screen(sat(col));
  o_color = vec4(sat(o + (ign(v_uv * g.view.xy * g.view.z) - 0.5) / 255.0), 1.0);
}

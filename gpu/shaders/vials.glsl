layout(std140) uniform Globals {
  vec4 view; vec4 box; vec4 side; vec4 hand; vec4 accent; vec4 light; vec4 tubes[12]; vec4 marks[12];
} g;

// A tube with a round foot and an open top.
float tube(vec2 q, float r) {
  float foot = length(vec2(q.x, max(q.y - g.box.y + r, 0.0))) - r;
  return max(foot, g.box.x - q.y);
}

void main() {
  vec2 p = vec2(v_uv.x, 1.0 - v_uv.y) * g.view.xy;
  float t = g.view.w;
  float px = 1.0 / g.view.z;
  vec3 blood = to_light(g.accent.rgb);
  vec3 bone = to_light(g.light.rgb);
  // Lines on the glass are dark on a light page.
  vec3 ink = mix(bone, blood * 0.16, g.side.z);
  float r = g.box.z;
  float gap = (g.view.x - g.side.x - g.side.y) / g.box.w;
  float slot = clamp(floor((p.x - g.side.x) / gap), 0.0, g.box.w - 1.0);
  int i = int(slot);
  vec4 k = g.tubes[i];
  vec4 m = g.marks[i];
  vec2 q = vec2(p.x - g.side.x - (slot + 0.5) * gap, p.y);
  float seed = slot * 1.7;

  float d = tube(q, r);
  float inside = 1.0 - smoothstep(-px, px, d);
  // The blood stands a little inside the wall.
  float bore = r - 3.0;
  float wall = tube(q, bore);
  float foot = max(q.y - g.box.y + r, 0.0);
  float half_ = sqrt(max(r * r - foot * foot, 1.0));
  float nx = clamp(q.x / half_, -1.0, 1.0);
  float curve = sqrt(max(1.0 - nx * nx, 0.0));
  float tall = g.box.y - g.box.x - r * 0.9;
  float dip = r * 0.2;

  float level = g.box.y - 3.0 - tall * k.y;
  float wave = k.z * nx * r + k.w * sin(nx * 4.0 + t * 7.0 + seed) * r * 0.16 + sin(nx * 3.0 + t * 1.4 + seed) * 0.7;
  float front = level + wave + dip * curve;
  float back = level + wave - dip * curve;
  float some = smoothstep(0.004, 0.02, k.y);
  float within = (1.0 - smoothstep(-px, px, wall)) * some;
  float body = smoothstep(-px, px, q.y - front) * within;
  float face = smoothstep(-px, px, q.y - back) * within * (1.0 - body);

  float deep = clamp((q.y - front) / tall, 0.0, 1.0);
  vec3 c = gnd(vec2(q.x / r * 0.6 + seed, q.y / r * 0.45 - t * 0.12));
  float swirl = gnd(vec2(q.x / r * 1.1 + c.y * 0.5 + seed, q.y / r * 0.8 + t * 0.07)).x;
  float hot = m.y;
  vec3 fluid = blood * mix(0.82, 0.2, deep) * (1.0 + 1.1 * swirl) * mix(0.12, 1.0, curve * curve);
  fluid += blood * 0.5 * exp(-(q.y - front) / (r * 0.25));
  fluid += blood * 0.55 * smoothstep(0.5, 1.0, foot / r) * curve;
  fluid *= 1.0 + 0.45 * hot;
  vec3 top = blood * (1.15 + 0.5 * nx) + bone * 0.05;

  vec3 col = fluid * body + top * face;
  float alpha = max(body, face) * 0.97;

  // A thin stream while it is being filled.
  float thin = m.z * (2.4 + 0.7 * sin(q.y * 0.07 - t * 16.0));
  float run = (1.0 - smoothstep(thin - 1.0, thin + 0.5, abs(q.x + sin(q.y * 0.03 - t * 5.0) * 0.9))) * step(0.02, m.z);
  run *= (1.0 - smoothstep(-1.0, 1.0, q.y - level - wave)) * step(4.0, q.y);
  col = mix(col, blood * (0.8 + 0.5 * nx) + bone * 0.05, run);
  alpha = max(alpha, run);

  for (int n = 0; n < 4; n++) {
    float a = hash1(vec2(float(n) + seed, 5.0));
    float rise = fract(a + t * (0.05 + 0.05 * hash1(vec2(float(n), 9.0 + seed))));
    vec2 at = vec2((a * 1.4 - 0.7) * bore, mix(g.box.y - r * 0.4, front, rise));
    float o = length(q - at) - r * (0.04 + 0.05 * a);
    col += bone * (1.0 - smoothstep(0.0, 1.1, abs(o))) * 0.12 * body;
  }

  // The glass itself.
  float empty = inside * (1.0 - alpha);
  col += bone * 0.035 * empty;
  alpha += 0.06 * empty;
  float edge = 1.0 - curve;
  float shine = smoothstep(-0.72, -0.62, nx) * (1.0 - smoothstep(-0.5, -0.36, nx)) * 0.42;
  shine += smoothstep(0.62, 0.7, nx) * (1.0 - smoothstep(0.74, 0.8, nx)) * 0.14;
  shine *= smoothstep(g.box.x + r * 0.5, g.box.x + r * 1.1, q.y) * (1.0 - smoothstep(g.box.y - r * 1.5, g.box.y - r * 0.7, q.y));
  float hand = exp(-dot(p - g.hand.xy, p - g.hand.xy) / (r * r * 3.0)) * g.hand.z;
  float gleam = (shine * (0.8 + 0.5 * hot) + edge * edge * edge * 0.24 + hand * 0.08) * inside;
  float outline = 1.0 - smoothstep(0.0, 1.1, abs(d + 0.7));
  float wire = outline * step(g.box.x + 1.0, q.y) * 0.34;
  // The lip, seen a little from above.
  vec2 lip = vec2(q.x / (r + 3.0), (q.y - g.box.x) / (dip + 1.5));
  float ring = abs(length(lip) - 1.0) * (dip + 1.5) / max(length(vec2(lip.x * (dip + 1.5) / (r + 3.0), lip.y)), 0.12);
  wire = max(wire, (1.0 - smoothstep(0.4, 1.6, ring)) * (0.4 + 0.25 * step(0.0, lip.y)));
  // The mark it should not fall below, etched around the front.
  float at_mark = q.y - (g.box.y - 3.0 - tall * m.x) - dip * curve;
  float etched = (1.0 - smoothstep(0.5, 1.3, abs(at_mark))) * inside * step(0.001, m.x) * step(0.12, curve);
  // On the blood the mark stays light, above it takes the colour of the lines.
  gleam = max(gleam, etched * 0.85 * body);
  wire = max(wire, etched * 0.8 * (1.0 - body));
  col += bone * gleam;
  alpha = clamp(alpha + gleam * (1.0 - alpha), 0.0, 1.0);
  col = mix(col, ink, wire);
  alpha = alpha + wire * (1.0 - alpha);

  vec3 o = to_screen(sat(col / max(alpha, 0.001)));
  o_color = vec4(o * alpha, alpha);
}

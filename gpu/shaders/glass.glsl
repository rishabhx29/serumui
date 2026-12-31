layout(std140) uniform Globals {
  vec4 view; vec4 pill; vec4 tank; vec4 hand; vec4 accent; vec4 light; vec4 drips[12];
} g;

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float capsule(vec2 p) {
  vec2 q = abs(p) - g.pill.zw + g.pill.w;
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - g.pill.w;
}

// Every drip at once: a thread that thins upwards, with a heavy drop on its end.
float drops(vec2 p) {
  float d = 1000.0;
  for (int i = 0; i < 12; i++) {
    vec4 k = g.drips[i];
    if (k.z > 0.05) {
      float span = max(k.y - k.w, 0.001);
      float h = clamp((p.y - k.w) / span, 0.0, 1.0);
      float wave = sin(p.y * 0.045 + k.x) * min(span * 0.012, 1.4);
      float thin = k.z * mix(0.2, 0.55, h * h);
      float thread = length(vec2(p.x - k.x - wave, p.y - k.w - h * span)) - thin;
      // Longer above than below, as a hanging drop is.
      vec2 o = vec2(p.x - k.x - wave, p.y - k.y);
      o.y *= mix(1.0, 0.62, step(o.y, 0.0));
      d = smin(d, smin(thread, length(o) - k.z, k.z * 1.1), 5.0);
    }
  }
  return d;
}

float runoff(vec2 p) {
  // A swollen seam along the lower edge that the drips hang from.
  float shell = abs(capsule(p) + 0.6) - g.tank.w;
  float low = smoothstep(0.35, 1.0, p.y / g.pill.w);
  float seam = mix(30.0, shell, low);
  return smin(seam, drops(p), 9.0);
}

float room(vec2 n) {
  return smoothstep(0.35, 0.75, -n.y - 0.25 * n.x) + 0.35 * smoothstep(0.55, 0.9, n.y + 0.4 * n.x);
}

void main() {
  vec2 p = vec2(v_uv.x, 1.0 - v_uv.y) * g.view.xy - g.pill.xy;
  float t = g.view.w;
  float px = 1.0 / g.view.z;
  vec3 blood = to_light(g.accent.rgb);
  vec3 bone = to_light(g.light.rgb);
  float r = g.pill.w;
  float d = capsule(p);
  float inside = 1.0 - smoothstep(-px, px, d);
  vec2 e = vec2(0.7, 0.0);
  vec2 slope = vec2(capsule(p + e.xy) - capsule(p - e.xy), capsule(p + e.yx) - capsule(p - e.yx)) / 1.4;
  // Round like a lens: steep at the rim, flat in the middle.
  float bend = pow(clamp(1.0 + d / (r * 0.75), 0.0, 1.0), 2.2);
  vec2 n = slope * bend;

  // What is seen inside is shifted by the glass.
  vec2 q = p - n * r * 0.55;
  float x = q.x / g.pill.z;
  float wave = g.tank.y * x * r + g.tank.z * sin(x * 5.0 + t * 2.3) * r * 0.12 + sin(x * 9.0 - t * 1.7) * r * 0.022 + sin(x * 3.1 + t * 0.9) * r * 0.03;
  float level = r - 2.0 * r * g.tank.x + wave;
  float under = q.y - level;
  float full = smoothstep(-px, px, under);
  float deep = clamp(under / (1.6 * r), 0.0, 1.0);
  vec2 s = q / r;
  vec3 c = gnd(s * 0.9 + vec2(t * 0.06, -t * 0.1));
  float swirl = gnd(s * 1.7 + 0.5 * vec2(c.z, -c.y) + vec2(-t * 0.05, 3.0)).x;
  vec3 fluid = blood * mix(0.95, 0.16, deep) * (0.8 + 1.5 * swirl * (1.0 - 0.4 * deep));
  // Light that comes through the glass gathers near the floor.
  fluid += blood * 1.2 * smoothstep(0.55, 1.0, bend) * smoothstep(0.1, 0.9, n.y);
  float skin = 1.0 - smoothstep(0.0, r * 0.07, abs(under));
  fluid += blood * skin * 0.8 + bone * skin * 0.08;
  for (int i = 0; i < 5; i++) {
    float k = float(i);
    float a = hash1(vec2(k, 5.0));
    float rise = fract(a + t * (0.06 + 0.05 * hash1(vec2(k, 9.0))));
    vec2 at = vec2((a * 1.7 - 0.85) * (g.pill.z - r * 0.4), mix(r * 0.95, level + 2.0, rise));
    float o = length(q - at) - r * (0.03 + 0.04 * hash1(vec2(k, 13.0)));
    fluid += bone * (1.0 - smoothstep(0.0, 1.1, abs(o))) * 0.16 * full;
  }

  float rim = smoothstep(0.55, 1.0, bend);
  float fres = 0.05 + 0.75 * rim * rim;
  float lamp = room(n);
  float streak = smoothstep(0.32, 0.42, bend) * (1.0 - smoothstep(0.62, 0.78, bend)) * smoothstep(0.55, 0.95, -slope.y) * (0.6 + 0.4 * (1.0 - smoothstep(0.1, 1.0, abs(p.x / g.pill.z))));
  float hand = exp(-dot(p - g.hand.xy, p - g.hand.xy) / (r * r * 0.9)) * g.hand.z;
  vec3 col = fluid * full;
  float alpha = full * 0.95;
  // Empty glass stays clear, tinted by the film the blood left on it.
  col += blood * 0.05 * (1.0 - full);
  alpha += 0.16 * (1.0 - full);
  vec3 light = bone * (streak * 0.6 + lamp * fres * 0.85 + rim * rim * 0.1 + hand * 0.07) + blood * hand * 0.5 * full;
  col += light;
  alpha = clamp(alpha + dot(light, vec3(0.33)), 0.0, 1.0);
  float line = 1.0 - smoothstep(0.0, 1.0, abs(d + 0.8));
  col += bone * line * (0.12 + 0.6 * smoothstep(0.2, 1.0, -slope.y - 0.3 * slope.x));
  alpha = max(alpha, line * 0.5);
  col *= inside;
  alpha *= inside;

  // Blood outside the glass.
  float w = runoff(p);
  float wet = 1.0 - smoothstep(-px, px, w);
  if (w < 2.0) {
    vec2 ws = vec2(runoff(p + e.xy) - runoff(p - e.xy), runoff(p + e.yx) - runoff(p - e.yx)) / 1.4;
    float round_ = clamp(1.0 + w / 7.0, 0.0, 1.0);
    vec2 wn = ws * round_;
    float nz = sqrt(max(1.0 - dot(wn, wn), 0.02));
    vec3 l = normalize(vec3(-0.45, -0.65, 0.6));
    float spec = pow(max(dot(vec3(wn, nz), normalize(l + vec3(0.0, 0.0, 1.0))), 0.0), 34.0);
    vec3 liquid = blood * (0.16 + 0.6 * max(dot(vec3(wn, nz), l), 0.0)) + blood * 0.5 * smoothstep(0.4, 1.0, wn.y) + bone * spec * 0.9;
    col = mix(col, liquid, wet);
    alpha = mix(alpha, 1.0, wet);
  }
  vec3 o = to_screen(sat(col / max(alpha, 0.001)));
  o_color = vec4(o * alpha, alpha);
}

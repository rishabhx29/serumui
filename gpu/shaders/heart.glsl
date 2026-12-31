layout(std140) uniform Globals { vec4 view; vec4 beat; vec4 base; vec4 accent; vec4 light; vec4 organs[8]; vec4 over; } g;

float chance(float n) {
  return fract(sin(n * 91.345) * 47453.5453);
}

// Distance to a heart one unit tall that stands on the origin.
float heart(vec2 q) {
  vec2 p = vec2(abs(q.x), q.y);
  if (p.y + p.x > 1.0) {
    return length(p - vec2(0.25, 0.75)) - 0.35355;
  }
  vec2 a = p - vec2(0.0, 1.0);
  vec2 b = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
}

// `view` is the stage, the clock and the size of the heart. `beat` is how far through a beat, its push, places on the left and all.
void main() {
  vec2 px = (v_uv - 0.5) * g.view.xy;
  vec3 c = g.base.rgb;
  float size = g.view.w * (1.0 + 0.07 * g.beat.y);
  float glow = exp(-length(px) / (g.view.w * 1.1));
  c = mix(c, g.accent.rgb, glow * (0.16 + 0.2 * g.beat.y));
  for (int i = 0; i < 8; i++) {
    float n = float(i);
    vec4 o = g.organs[i];
    if (n < g.beat.w && px.x * o.x > 0.0 && abs(px.y) < abs(o.y) + 30.0 && abs(px.x) < abs(o.x) + 20.0) {
      // From the heart, level at first, then bending to the place.
      vec2 mid = vec2(o.x * 0.55, o.y * 0.08);
      vec2 end = o.xy;
      float t = 0.0;
      float best = 1e9;
      for (int k = 0; k < 11; k++) {
        float s = float(k) / 10.0;
        vec2 at = 2.0 * s * (1.0 - s) * mid + s * s * end - px;
        float far = dot(at, at);
        if (far < best) {
          best = far;
          t = s;
        }
      }
      vec2 bend = 2.0 * (end - 2.0 * mid);
      for (int k = 0; k < 3; k++) {
        vec2 at = 2.0 * t * (1.0 - t) * mid + t * t * end - px;
        vec2 slope = 2.0 * mid + bend * t;
        t = clamp(t - dot(at, slope) / max(dot(slope, slope) + dot(at, bend), 1.0), 0.0, 1.0);
      }
      vec2 at = 2.0 * t * (1.0 - t) * mid + t * t * end;
      vec2 slope = normalize(2.0 * mid + bend * t);
      vec2 off = px - at;
      float side = off.x * slope.y - off.y * slope.x;
      float inward = 1.0 - step(g.beat.z, n);
      float flow = o.z;
      float mine = g.over.y * (1.0 - step(0.5, abs(n - g.over.x)));
      // The push runs out along the arteries. The veins only stir.
      float push = exp(-sq((t - g.beat.x * 1.5) * 6.0)) * (1.0 - 0.7 * inward) * flow;
      float half_ = 4.2 + 2.6 * push + 1.8 * mine - 1.3 * (1.0 - flow);
      // Cut, it is pinched off in the middle.
      half_ *= 1.0 - (1.0 - flow) * exp(-sq((t - 0.5) * 16.0));
      float away = length(off) - half_;
      float body = 1.0 - smoothstep(-0.7, 0.7, away);
      vec3 fresh = mix(g.accent.rgb, g.accent.rgb * vec3(0.5, 0.36, 0.5), inward);
      c = mix(c, fresh, exp(-max(away, 0.0) / 7.0) * (0.1 + 0.3 * push) * flow);
      if (body > 0.0) {
        float across = clamp(side / max(half_, 0.5), -1.0, 1.0);
        float way = mix(-1.0, 1.0, inward);
        float s = t * length(end) / 13.0 + way * o.w * (1.0 - 0.25 * across * across);
        float id = floor(s);
        vec2 q = vec2((fract(s) - 0.5) * 13.0, (across - (chance(id + n * 17.0) - 0.5) * 0.7) * half_);
        float cell = 1.0 - smoothstep(0.75, 1.15, length(q / vec2(4.3, 2.9)));
        vec3 pale = mix(g.base.rgb, vec3(0.55, 0.5, 0.5), 0.45);
        vec3 tube = mix(pale, fresh * (0.62 + cell * 0.6), flow);
        tube += g.light.rgb * exp(-sq((across + 0.45) * 4.0)) * 0.22;
        tube *= 1.0 - 0.35 * across * across;
        c = mix(c, tube, body);
      }
    }
  }
  vec2 q = px / size + vec2(0.0, 0.53);
  float d = heart(q);
  float edge = 1.0 - smoothstep(-0.8 / size, 0.8 / size, d);
  c *= 1.0 - (0.45 - 0.3 * g.base.g) * (1.0 - smoothstep(0.0, 0.12, d)) * (1.0 - edge);
  if (edge > 0.0) {
    float e = 0.012;
    vec2 lean = vec2(heart(q + vec2(e, 0.0)) - heart(q - vec2(e, 0.0)), heart(q + vec2(0.0, e)) - heart(q - vec2(0.0, e))) / (2.0 * e);
    float rise = 1.0 - smoothstep(0.0, 0.3, -d);
    vec3 n = normalize(vec3(lean * rise * 1.5, 1.0));
    // Small vessels run over it.
    float ripple = sin(q.x * 17.0 + sin(q.y * 9.0) * 2.2) * sin(q.y * 13.0 + sin(q.x * 8.0) * 1.7);
    float lines = exp(-sq(ripple * 7.0)) * 0.1;
    vec3 m = g.accent.rgb * (0.42 + 0.55 * max(dot(n, normalize(vec3(-0.45, 0.65, 0.6))), 0.0) + 0.22 * g.beat.y);
    m = m * (1.0 - lines) - rise * rise * g.accent.rgb * 0.16;
    m += g.light.rgb * pow(max(dot(n, normalize(vec3(-0.4, 0.55, 0.74))), 0.0), 42.0) * 0.55;
    m += g.accent.rgb * pow(max(dot(n, normalize(vec3(0.6, -0.6, 0.4))), 0.0), 3.0) * 0.4;
    c = mix(c, m, edge);
  }
  o_color = vec4(c + (ign(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}

layout(std140) uniform Globals { vec4 view; vec4 hub; vec4 dial; vec4 base; vec4 accent; vec4 light; } g;

float chance(vec3 p) {
  vec3 q = fract(p * vec3(0.1031, 0.1130, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(chance(i), chance(i + vec3(1.0, 0.0, 0.0)), f.x);
  float b = mix(chance(i + vec3(0.0, 1.0, 0.0)), chance(i + vec3(1.0, 1.0, 0.0)), f.x);
  float c = mix(chance(i + vec3(0.0, 0.0, 1.0)), chance(i + vec3(1.0, 0.0, 1.0)), f.x);
  float d = mix(chance(i + vec3(0.0, 1.0, 1.0)), chance(i + vec3(1.0, 1.0, 1.0)), f.x);
  return mix(mix(a, b, f.y), mix(c, d, f.y), f.z);
}

float rough(vec3 p) {
  return noise(p) * 0.5 + noise(p * 2.03 + 7.1) * 0.25 + noise(p * 4.1 + 3.7) * 0.125 + noise(p * 8.3 + 1.9) * 0.0625;
}

// Craters: one bowl in each cell of a grid, with a raised rim.
float craters(vec3 p) {
  // Craters keep near the middle of their cell, so the eight nearest are all that can reach here.
  vec3 i = floor(p - 0.5);
  float h = 0.0;
  for (int z = 0; z < 2; z++) {
    for (int y = 0; y < 2; y++) {
      for (int x = 0; x < 2; x++) {
        vec3 c = i + vec3(float(x), float(y), float(z));
        float size = chance(c + 11.0);
        vec3 at = c + 0.3 + 0.4 * vec3(chance(c), chance(c + 5.0), chance(c + 9.0));
        float r = length(p - at) / (0.16 + 0.34 * size * size);
        h += (exp(-sq((r - 1.0) * 3.6)) * 0.5 - (1.0 - smoothstep(0.55, 1.0, r)) * 0.75) * size;
      }
    }
  }
  return h;
}

// `hub` is the middle of the moon, the angle of the sun and how far the shadow covers it. `dial` is how far the ring has turned.
void main() {
  vec2 px = (v_uv - 0.5) * g.view.xy - g.hub.xy;
  float r = length(px) / g.view.z;
  float angle = atan(px.y, px.x);
  float shadow = g.hub.w;
  float full = 0.5 + 0.5 * cos(g.hub.z);
  vec3 c = g.base.rgb;
  // The glow round it breathes, and in an eclipse it breaks into rays.
  float out_ = max(r - 1.0, 0.0);
  float rays = noise(vec3(cos(angle) * 4.0, sin(angle) * 4.0, g.view.w * 0.25 + out_ * 2.0)) * 0.5 + noise(vec3(cos(angle) * 13.0, sin(angle) * 13.0, g.view.w * 0.4 + out_ * 3.0)) * 0.3 + noise(vec3(cos(angle) * 41.0, sin(angle) * 41.0, g.view.w * 0.3)) * 0.2;
  float halo = exp(-out_ * 4.2) * (0.2 + 0.2 * full + 0.03 * sin(g.view.w * 0.9));
  float corona = exp(-out_ * (9.0 - 6.0 * rays)) * rays * 1.5 * shadow;
  float veil = clamp(halo + corona, 0.0, 1.0);
  c = mix(c, g.accent.rgb, veil * 0.8) + g.light.rgb * corona * exp(-out_ * 22.0) * 0.55;
  // Marks along the rim, one longer for every picture.
  float turned = (angle + g.dial.x) / g.dial.y;
  float fine = turned * 5.0;
  float near = abs(fract(turned + 0.5) - 0.5) * g.dial.y * r * g.view.z;
  float close = abs(fract(fine + 0.5) - 0.5) * g.dial.y / 5.0 * r * g.view.z;
  float long_ = (1.0 - smoothstep(0.5, 1.3, near)) * step(1.045, r) * (1.0 - step(1.115, r));
  float short_ = (1.0 - smoothstep(0.4, 1.1, close)) * step(1.045, r) * (1.0 - step(1.075, r));
  c = mix(c, g.accent.rgb, max(long_, short_ * 0.5) * 0.85);
  float edge = 1.0 - smoothstep(1.0 - 1.4 / g.view.z, 1.0 + 0.4 / g.view.z, r);
  if (edge > 0.0) {
    vec2 q = px / g.view.z;
    vec3 n = vec3(q, sqrt(max(1.0 - dot(q, q), 0.0)));
    // It turns with the ring, only more slowly.
    float spin = g.dial.x * 0.35 + g.view.w * 0.012;
    vec3 p = vec3(n.x * cos(spin) + n.y * sin(spin), n.y * cos(spin) - n.x * sin(spin), n.z);
    float seas = smoothstep(0.4, 0.58, rough(p * 1.7 + 2.0));
    float fineness = rough(p * 9.0);
    float h = craters(p * 3.1) + craters(p * 7.3 + 4.0) * 0.4;
    vec3 sun = normalize(vec3(sin(g.hub.z) * 0.96, 0.24, cos(g.hub.z)));
    // The slope of the ground toward the sun, from the height a small step on.
    vec3 s = sun * 0.03;
    vec3 ps = p + vec3(s.x * cos(spin) + s.y * sin(spin), s.y * cos(spin) - s.x * sin(spin), s.z);
    float rise = h - craters(ps * 3.1) - craters(ps * 7.3 + 4.0) * 0.4;
    float day = dot(n, sun) + rise * 0.35;
    float lit = smoothstep(-0.05, 0.5, day);
    vec3 ground = mix(g.accent.rgb * vec3(0.5, 0.42, 0.42), mix(g.accent.rgb, g.light.rgb, 0.3) * 0.86, seas) * (0.5 + 0.8 * fineness) * (1.0 + 0.2 * h);
    vec3 m = ground * (lit * 1.15 + 0.045);
    m += g.accent.rgb * pow(1.0 - n.z, 3.0) * 0.28;
    // The shadow slides across from the right.
    float cover = 1.0 - smoothstep(0.96, 1.03, length(q - vec2(2.1 * (1.0 - shadow), 0.0)));
    m = mix(m, g.accent.rgb * 0.07 + g.accent.rgb * pow(1.0 - n.z, 5.0) * 0.5, cover * smoothstep(0.0, 0.05, shadow));
    c = mix(c, m, edge);
  }
  o_color = vec4(c, 1.0);
}

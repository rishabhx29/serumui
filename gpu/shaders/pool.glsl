layout(std140) uniform Globals { vec4 view; vec4 eye; vec4 pool; vec4 body; vec4 light; vec4 ring0; vec4 ring1; vec4 ring2; vec4 ring3; } g;

// The slope a ring gives the surface at `p`. A ring is its place, its age and its strength.
vec2 slope(vec2 p, vec4 ring) {
  vec2 d = p - ring.xy;
  float r = length(d) + 1e-4;
  float wide = g.pool.y * 0.05 + ring.z * g.pool.y * 0.05;
  float at = (r - ring.z * g.pool.y * 0.62) / wide;
  float wave = exp(-sq(at)) * cos(at * 3.0) * exp(-ring.z * 1.5) * ring.w;
  return d / r * wave;
}

// `view` is the stage in CSS pixels, the height of the surface and the clock. `eye` is the point it is seen from.
// `pool` is the middle of the pool in depth, then half its width and half its depth.
void main() {
  vec2 px = (v_uv - 0.5) * g.view.xy;
  float drop = g.eye.y - px.y;
  if (drop < 1.0) {
    discard;
  }
  float t = (g.eye.y - g.view.z) / drop;
  vec2 at = vec2(g.eye.x + t * (px.x - g.eye.x), g.eye.z * (1.0 - t));
  vec2 q = (at - vec2(0.0, g.pool.x)) / g.pool.yz;
  float angle = atan(q.y, q.x);
  float lap = sin(angle * 3.0 + 0.6) * 0.035 + sin(angle * 5.0 - 1.1) * 0.022 + sin(angle * 2.0 + g.view.w * 0.5) * 0.008;
  float edge = length(q) + lap;
  float blur = 1.5 / g.pool.y * t;
  float inside = 1.0 - smoothstep(1.0 - blur, 1.0 + blur, edge);
  if (inside <= 0.0) {
    discard;
  }
  vec2 n = slope(at, g.ring0) + slope(at, g.ring1) + slope(at, g.ring2) + slope(at, g.ring3);
  n += vec2(sin(at.x * 0.021 + g.view.w * 0.9), cos(at.y * 0.026 - g.view.w * 0.7)) * 0.012;
  // Blood stands up at its rim, so the rim leans outward and catches light.
  float rim = smoothstep(0.93, 0.995, edge);
  vec2 lean = n + normalize(q + 1e-5) * rim * 0.9;
  vec4 seen = textureLod(t0, spot(v_uv + vec2(n.x, n.y * 0.6) * 0.05), 0.0);
  vec3 c = g.body.rgb * mix(1.0, 0.62, smoothstep(0.2, 1.0, edge));
  c = c * (1.0 - seen.a * 0.5) + seen.rgb * vec3(0.62, 0.4, 0.42);
  vec3 up = normalize(vec3(lean.x, 1.0, lean.y));
  float glint = pow(max(dot(up, normalize(vec3(-0.32, 0.86, 0.4))), 0.0), 90.0);
  float sheen = pow(max(dot(up, normalize(vec3(0.55, 0.62, -0.56))), 0.0), 26.0);
  c += g.light.rgb * (glint * 0.55 + sheen * 0.4);
  o_color = vec4(c * inside, inside);
}

layout(std140) uniform Globals { vec4 view; vec4 base; vec4 accent; vec4 light; } g;

// The plate the code lies on: light in every theme, because readers want dark on light.
void main() {
  vec2 px = (v_uv - 0.5) * g.view.xy;
  float side = g.view.z * 0.5;
  float corner = side * 0.09;
  vec2 e = abs(px) - side + corner;
  float d = length(max(e, vec2(0.0))) + min(max(e.x, e.y), 0.0) - corner;
  vec2 f = abs(px + vec2(0.0, side * 0.05)) - side + corner;
  float under = length(max(f, vec2(0.0))) + min(max(f.x, f.y), 0.0) - corner;
  vec3 c = mix(g.base.rgb * 0.72, g.base.rgb, smoothstep(-side * 0.06, side * 0.16, under));
  float glow = exp(-max(d, 0.0) / (side * 0.3));
  c += g.accent.rgb * glow * 0.05;
  vec3 plate = g.light.rgb * (1.0 - 0.05 * dot(px, px) / (side * side));
  plate = mix(plate, plate * vec3(0.93, 0.84, 0.82), smoothstep(-side * 0.05, 0.0, d));
  c = mix(c, plate, 1.0 - smoothstep(-0.7, 0.7, d));
  o_color = vec4(c + (ign(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}

layout(std140) uniform Globals { vec4 view; vec4 box; } g;

// One flat card. `box` is its middle, from the middle of the stage with y up, and half its size, in pixels.
void main() {
  vec2 at = (v_uv - 0.5) * g.view.xy - g.box.xy;
  vec2 uv = vec2(at.x, -at.y) / (g.box.zw * 2.0) + 0.5;
  vec3 c = texture(t0, uv).rgb;
  vec2 edge = clamp(g.box.zw - abs(at) + 0.5, vec2(0.0), vec2(1.0));
  float a = edge.x * edge.y;
  o_color = vec4(c * a, a);
}

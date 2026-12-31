layout(std140) uniform Globals { vec4 view; vec4 base; vec4 accent; vec4 light; vec4 bodies[8]; vec4 corners[8]; } g;

float box(vec2 p, vec4 b, float corner) {
  vec2 e = abs(p - b.xy) - b.zw + corner;
  return length(max(e, vec2(0.0))) + min(max(e.x, e.y), 0.0) - corner;
}

float melt(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

// The skin round the cells: young ones hang together by a neck that thins as they grow apart.
void main() {
  vec2 px = (v_uv - 0.5) * g.view.xy;
  float d = 9999.0;
  float young = 0.0;
  float sum = 0.0001;
  for (int i = 0; i < 8; i++) {
    vec4 b = g.bodies[i];
    if (b.z > 0.0) {
      float soft = g.corners[i].y;
      float grow = 3.0 + 7.0 * soft;
      float wave = sin(atan(px.y - b.y, px.x - b.x) * 5.0 + g.view.z * 1.6 + float(i)) * 2.2 * soft;
      float e = box(px, b, g.corners[i].x) - grow - wave;
      d = melt(d, e, 6.0 + min(b.z, 90.0) * 0.8 * soft);
      float near = exp(-max(e, 0.0) * 0.03);
      young += soft * near;
      sum += near;
    }
  }
  young = young / sum;
  vec3 c = g.base.rgb;
  c = mix(c, g.accent.rgb, exp(-max(d, 0.0) / 26.0) * (0.06 + 0.3 * young));
  float inside = 1.0 - smoothstep(-0.8, 0.8, d);
  float skin = exp(-sq((d + 2.2) / 1.7));
  float thick = exp(-sq((d + 5.0) / 6.0));
  vec3 body = mix(g.base.rgb, g.accent.rgb, 0.16 + 0.34 * young) + g.accent.rgb * thick * 0.3 * young;
  body += mix(g.accent.rgb, g.light.rgb, 0.3) * skin * (0.12 + 0.75 * young);
  c = mix(c, body, inside * smoothstep(0.02, 0.25, young));
  o_color = vec4(c, 1.0);
}

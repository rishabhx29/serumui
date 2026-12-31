layout(std140) uniform Globals { vec4 view; vec4 dish; vec4 splash; vec4 base; vec4 light; vec4 drops[5]; vec4 labs[5]; } g;

vec3 from_lab(vec3 c) {
  float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s = c.x - 0.0894841775 * c.y - 1.291485548 * c.z;
  l = l * l * l;
  m = m * m * m;
  s = s * s * s;
  return vec3(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
}

// How much liquid is over a place in the dish. Above 1 it is wet. Drops that come close pull a bridge between them.
float wet(vec2 p) {
  float h = 0.0;
  for (int i = 0; i < 5; i++) {
    vec4 d = g.drops[i];
    float wave = 1.0 + 0.016 * sin(atan(p.y - d.y, p.x - d.x) * 3.0 + g.view.w * 1.3 + float(i) * 2.0) * (1.0 + min(d.w, 3.0));
    h += sq(d.z * wave) / (dot(p - d.xy, p - d.xy) + 0.0004);
  }
  return h;
}

// `dish` is its middle, the number of drops and the picked one. `drops` are place, size and speed, `labs` their colours.
void main() {
  vec2 px = (v_uv - 0.5) * g.view.xy - g.dish.xy;
  vec2 p = px / g.view.z;
  float r = length(p);
  float unit = 1.0 / g.view.z;
  vec3 page = to_light(g.base.rgb);
  vec3 c = page;
  // The glass: a thin film of every colour, strongest at the rim, over the page.
  float film = 1.0 - smoothstep(1.0 - unit, 1.0 + unit, r);
  float ring = 0.0;
  if (g.splash.z < 2.0) {
    float d = length(p - g.splash.xy) - g.splash.z * 0.9;
    ring = exp(-sq(d * 16.0)) * exp(-g.splash.z * 2.4);
  }
  if (r < 1.16) {
    vec3 hue = sat(from_lab(vec3(0.68, p * min(1.0, 1.0 / max(r, 0.001)) * g.splash.w * 0.52)));
    float grey = dot(page, vec3(0.3333));
    float much = mix(0.1, 0.42, smoothstep(0.2, 1.0, r)) + ring * 0.4;
    c = mix(c, hue, film * much * mix(0.72, 0.9, grey));
    // The wall of the dish, lit from the upper left.
    float wall = exp(-sq((r - 1.035) / 0.022));
    float shine = pow(max(dot(p / max(r, 0.001), normalize(vec2(-0.6, 0.8))), 0.0), 6.0);
    c = mix(c, hue, wall * 0.75);
    c += to_light(g.light.rgb) * exp(-sq((r - 1.028) / 0.007)) * (0.12 + 0.75 * shine);
  }
  // The shadow the liquid throws, then the liquid.
  float under = wet(p + vec2(-0.02, 0.035));
  c *= 1.0 - 0.42 * smoothstep(0.62, 1.1, under) * film;
  float h = wet(p);
  float wide = max(fwidth(h), 0.0001);
  float inside = smoothstep(1.0 - wide, 1.0 + wide, h);
  if (inside > 0.0) {
    vec3 mixed = vec3(0.0);
    float sum = 0.0;
    float mine = 0.0;
    for (int i = 0; i < 5; i++) {
      vec4 d = g.drops[i];
      float near = sq(sq(d.z)) / sq(dot(p - d.xy, p - d.xy) + 0.0012);
      mixed += g.labs[i].xyz * near;
      sum += near;
      if (float(i) == g.dish.w) {
        mine = length(p - d.xy) / max(d.z, 0.001);
      }
    }
    mixed /= max(sum, 0.000001);
    float e = 0.006;
    vec2 slope = vec2(wet(p + vec2(e, 0.0)) - wet(p - vec2(e, 0.0)), wet(p + vec2(0.0, e)) - wet(p - vec2(0.0, e))) / (2.0 * e);
    // Domed at the edge and flat on top, as a drop lies.
    float dome = 1.0 - smoothstep(1.0, 2.3, h);
    vec3 n = normalize(vec3(-slope / (length(slope) + 0.001) * dome * 1.5, 1.0));
    vec3 body = sat(from_lab(mixed));
    vec3 ink = body * (0.86 + 0.24 * dot(n, normalize(vec3(-0.4, 0.7, 0.6)))) * (1.0 - 0.3 * dome * dome);
    // Light that went through the drop gathers on the far side.
    ink += body * pow(max(dot(n, normalize(vec3(0.5, -0.75, 0.45))), 0.0), 3.0) * 0.45;
    float glint = pow(max(dot(n, normalize(vec3(-0.42, 0.62, 0.66))), 0.0), 60.0);
    ink += vec3(glint * 0.85);
    // The picked drop has a fine ring on it.
    float mark = 1.0 - smoothstep(0.012, 0.03, abs(mine - 0.34));
    float dark = step(0.62, mixed.x);
    ink = mix(ink, vec3(1.0 - dark), mark * 0.8);
    c = mix(c, ink, inside);
  }
  o_color = vec4(to_screen(sat(c)) + (ign(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}

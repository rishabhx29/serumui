layout(std140) uniform Globals { vec4 view; vec4 film; vec4 finger; vec4 ring; vec4 base; vec4 accent; vec4 light; } g;

float chance(float n) {
  return fract(sin(n * 91.345) * 47453.5453);
}

float sway(float x) {
  float i = floor(x);
  float f = x - i;
  return mix(chance(i), chance(i + 1.0), f * f * (3.0 - 2.0 * f));
}

// How far down the colour has drained at `x`, 0 at the top and 1 at the bottom. It runs down in fingers of its own speed.
float drained(float x) {
  float gone = 1.0 - g.view.w;
  float fingers = sway(x * 9.0 + 3.0) * 0.66 + sway(x * 24.0) * 0.34;
  float rising = g.ring.w;
  float shape = mix(fingers, 0.5 + 0.12 * sin(x * 9.0 + g.view.z * 5.0), rising);
  return gone * 1.75 - (1.0 - shape) * 0.7 * smoothstep(0.0, 0.25, gone);
}

// The middle of the vein over the bottom edge, in CSS pixels.
float path(float u) {
  return g.finger.w + sin(u * 11.0 + 0.7) * 3.4 + sin(u * 27.0) * 1.3;
}

// `film` is its shape, how much of it has played, how far the blood has run and the push of the heart.
// `finger` is the pointer on the vein, how much it swells, and where the vein lies.
void main() {
  vec2 px = v_uv * g.view.xy;
  vec2 uv = v_uv;
  float wide = g.view.x / g.view.y;
  vec2 d = (uv - g.ring.xy) * vec2(wide, 1.0);
  float far = length(d);
  float wave = exp(-sq((far - g.ring.z * 0.95) * 11.0)) * max(1.0 - g.ring.z / 1.6, 0.0);
  uv -= d / max(far, 0.001) * wave * 0.03 / vec2(wide, 1.0);
  float edge = drained(v_uv.x);
  float depth = (1.0 - v_uv.y) - edge;
  // Next to the line where the colour ends the picture is seen through a bead of blood.
  float bead = exp(-sq(depth * 34.0)) * smoothstep(0.0, 0.04, g.view.w) * smoothstep(0.0, 0.02, 1.0 - g.view.w);
  uv.y += bead * 0.02 * sign(depth);
  // Fill the stage with the film and cut what is over.
  vec2 cut = vec2(min(1.0, wide / g.film.x), min(1.0, g.film.x / wide));
  uv = (uv - 0.5) * cut + 0.5;
  vec3 c = textureLod(t0, vec2(uv.x, 1.0 - uv.y), 0.0).rgb;
  float grey = dot(c, vec3(0.3, 0.55, 0.15));
  vec3 pale = vec3(grey * 0.62 + 0.03) * vec3(1.0, 0.97, 0.95);
  c = mix(pale, c, smoothstep(-0.004, 0.004, depth));
  c = mix(c, g.accent.rgb * (0.55 + 0.4 * grey), bead * 0.85);
  c += vec3(pow(bead, 6.0) * step(depth, 0.0) * 0.22) + wave * 0.12;

  // Darker toward the bottom, where the vein and the buttons are.
  c *= 0.28 + 0.72 * smoothstep(-30.0, 170.0, px.y);
  float u = (px.x - g.finger.z) / (g.view.x - g.finger.z * 2.0);
  float on = clamp(u, 0.0, 1.0);
  float along = on * (g.view.x - g.finger.z * 2.0);
  float y = px.y - path(on);
  // The knock of the heart travels down the vein.
  float knock = g.film.w * exp(-abs(on - g.film.y) * 9.0) * step(on, g.film.y + 0.01);
  float lump = exp(-sq((on - g.finger.x) * (g.view.x - g.finger.z * 2.0) / 46.0)) * g.finger.y;
  float half_ = 3.6 + 1.3 * g.finger.y + 3.8 * lump + 2.2 * knock + 0.5 * sin(on * 40.0);
  vec2 ends = vec2(px.x - g.finger.z - along, y);
  float away = length(ends) - half_;
  float body = 1.0 - smoothstep(-0.7, 0.7, away);
  c *= 1.0 - 0.5 * (1.0 - smoothstep(0.0, 9.0, away));
  if (body > 0.0) {
    float across = clamp(ends.y / half_, -1.0, 1.0);
    float played = 1.0 - smoothstep(g.film.y - 0.0008, g.film.y + 0.0008, on);
    vec3 empty = mix(vec3(0.16), g.accent.rgb, 0.16) + 0.1 * across;
    // Cells tumble by, faster in the middle than along the wall.
    float s = along / 15.0 - g.film.z * 5.0 * (1.0 - 0.3 * across * across);
    float n = floor(s);
    vec2 cell = vec2((fract(s) - 0.5) * 15.0, (across - (chance(n) - 0.5) * 0.9) * half_);
    float cells = 1.0 - smoothstep(0.8, 1.15, length(cell / vec2(4.6, 2.5 + 0.12 * half_)));
    vec3 blood = g.accent.rgb * (0.68 + 0.2 * across) + g.accent.rgb * cells * 0.42 + g.light.rgb * cells * 0.08;
    vec3 tube = mix(empty, blood, played);
    tube += g.light.rgb * exp(-sq((across - 0.5) * 5.0)) * 0.3;
    c = mix(c, tube, body);
  }
  // The drop that marks the place, beating.
  vec2 mark = px - vec2(g.finger.z + g.film.y * (g.view.x - g.finger.z * 2.0), path(g.film.y));
  float size = 7.5 + 2.4 * g.film.w + 1.5 * g.finger.y;
  float m = length(mark);
  float drop_ = 1.0 - smoothstep(size - 0.7, size + 0.7, m);
  vec3 bulb = g.accent.rgb * (1.05 + 0.25 * mark.y / size) + g.light.rgb * exp(-dot(mark - vec2(-2.4, 2.8), mark - vec2(-2.4, 2.8)) / 5.0) * 0.8;
  c += g.accent.rgb * exp(-max(m - size, 0.0) / 9.0) * (0.22 + 0.4 * g.film.w) * (1.0 - drop_);
  c = mix(c, bulb, drop_);
  o_color = vec4(c + (ign(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}

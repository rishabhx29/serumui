layout(std140) uniform Globals { vec4 view; vec4 look; vec4 ring; vec4 shine; } g;

const float PI = 3.14159265;
// Half the lens along its own axes, where 1 is the height of the stage, and its turn of 65 degrees.
const vec2 HALF = vec2(0.565, 1.0);
const vec2 TILT = vec2(0.42261826, 0.90630779);

// A soft bump of width `w` round `at`.
float bump(float x, float at, float w) {
  return exp(-sq((x - at) / w));
}

// How much of red, green and blue sits at `t` along the split, 0 to 1.
vec3 hue(float t) {
  return vec3(bump(t, 0.0, 0.38), bump(t, 0.5, 0.38), bump(t, 1.0, 0.38));
}

// `view` is the stage in pixels, its shape and the clock. `look` is dispersion, ring, swirl and shimmer.
void main() {
  vec3 page = textureLod(t0, spot(v_uv), 0.0).rgb;
  vec2 off = v_uv - 0.5;
  vec2 q = vec2(off.x * g.view.z, off.y);
  vec2 p = vec2(TILT.x * q.x + TILT.y * q.y, TILT.x * q.y - TILT.y * q.x);
  float d = length(p / HALF);
  vec3 c = page;
  if (d < 1.0) {
    vec2 out_ = normalize(off + 1e-6);
    float angle = atan(p.y, p.x);
    // The rim drags the picture round with it, more in some directions than others.
    float wave = sin(angle * 2.0) * 0.55 + sin(angle) * 0.25;
    float swirl = wave * smoothstep(0.578, 1.0, d) * (HALF.x + HALF.y) * 0.5 * g.look.z;
    vec2 seen = v_uv + vec2(-out_.y, out_.x) * swirl;
    float rim = smoothstep(0.55, 1.0, d);
    vec2 split = off * g.look.x * 0.004 * rim;
    c = textureLod(t0, spot(seen), 0.0).rgb;
    if (rim * g.look.x > 0.001) {
      vec3 sum = vec3(0.0);
      vec3 all = vec3(0.0);
      for (int i = 0; i < 16; i++) {
        float t = float(i) / 15.0;
        vec3 w = hue(t);
        sum += textureLod(t0, spot(seen + split * (t - 0.5)), 0.0).rgb * w;
        all += w;
      }
      c = sum / all;
    }
    c *= mix(0.91, 1.0, smoothstep(0.0, 0.38, d));
    float r2 = d * d * 0.25;
    c += g.shine.rgb * (exp(-r2 / 0.1512) + exp(-r2 / 1.0584) * 0.18) * 0.0682 * g.shine.w;
    float half_ = d * 0.5;
    float glint = 1.0 + g.look.w * 0.12 * (sin(angle * 12.0 + g.view.w) - 1.0);
    float glow = bump(half_, 0.49, 0.014) * 2.668 * glint + bump(half_, 0.49, 0.084) * 0.415;
    c += g.ring.rgb * glow * g.look.y;
    c += g.shine.rgb * bump(half_, 0.488, 0.003) * 1.4 * g.look.y;
    c = mix(page, c, 1.0 - smoothstep(0.93, 1.0, d));
  }
  c += (ign(gl_FragCoord.xy) - 0.5) / 255.0;
  o_color = vec4(c, 1.0);
}

layout(std140) uniform Globals { vec4 view; vec4 tube; vec4 base; vec4 accent; vec4 light; vec4 tasks[32]; } g;

// Glass shows light on a dark page and dark on a light one.
vec3 line_ink() {
  return mix(g.light.rgb, vec3(0.22, 0.12, 0.13), smoothstep(0.35, 0.6, dot(g.base.rgb, vec3(0.3, 0.6, 0.1))));
}

// Glass seen across: brighter at its walls, with a streak of light on the left.
vec3 glass(vec3 c, float across) {
  return mix(c, line_ink(), 0.06 + 0.2 * across * across * across * across);
}

// `view` is the stage, the clock and the falling drop. `tube` is where the tube runs, how deep it goes, how far it is full
// and whether anything is being worked on. Places are CSS pixels from the top left.
void main() {
  vec2 px = vec2(v_uv.x, 1.0 - v_uv.y) * g.view.xy;
  vec3 c = g.base.rgb;
  if (px.x < g.tube.x + 90.0) {
    vec3 dark = g.accent.rgb * 0.36;
    // Side tubes first, so the main one lies over them.
    for (int i = 0; i < 32; i++) {
      vec4 t = g.tasks[i];
      if (t.w > 7.5) {
        float run = clamp(px.x, g.tube.x, t.x);
        float sag = 7.0 * sin((run - g.tube.x) / max(t.x - g.tube.x, 1.0) * 3.14159);
        float away = length(px - vec2(run, t.y - 7.0 + 7.0 * (run - g.tube.x) / max(t.x - g.tube.x, 1.0) + sag * 0.35)) - 1.6;
        float body = 1.0 - smoothstep(-0.6, 0.6, away);
        vec3 tint = mix(mix(g.base.rgb, line_ink(), 0.2), g.accent.rgb * 0.85, smoothstep(0.0, 0.3, t.z));
        c = mix(c, tint, body);
      }
    }
    float y = clamp(px.y, -20.0, g.tube.y);
    float off = px.x - g.tube.x;
    float half_ = 4.0;
    float away = length(vec2(off, px.y - y)) - half_;
    float body = 1.0 - smoothstep(-0.7, 0.7, away);
    float top = g.tube.z + sin(g.view.z * 3.0 + off * 0.5) * 0.8 * g.tube.w;
    float wet = 1.0 - smoothstep(top - 0.8, top + 0.8, px.y);
    c = mix(c, g.accent.rgb, exp(-max(away, 0.0) / 6.0) * 0.18 * wet);
    if (body > 0.0) {
      float across = clamp(off / half_, -1.0, 1.0);
      vec3 empty = glass(mix(g.base.rgb, line_ink(), 0.08), across);
      float stream = 0.5 + 0.5 * sin(px.y * 0.22 - g.view.z * 5.0 * g.tube.w + across * 1.2);
      vec3 blood = g.accent.rgb * (0.78 + 0.18 * stream * g.tube.w - 0.3 * across * across);
      vec3 m = mix(empty, blood, wet);
      m += g.light.rgb * exp(-sq((across + 0.45) * 4.5)) * 0.25;
      c = mix(c, m, body);
    }
    // A drop falls from where the blood stands to the next task.
    float reach = max(g.tube.y - g.tube.z, 0.0);
    float fall = g.view.w * g.view.w;
    vec2 q = px - vec2(g.tube.x, g.tube.z + 4.0 + min(reach, 70.0) * fall);
    float drop_ = length(q * vec2(1.0, 0.72 + 0.1 * step(0.0, q.y))) - 2.6;
    c = mix(c, g.accent.rgb * 1.15, (1.0 - smoothstep(-0.6, 0.6, drop_)) * g.tube.w * step(8.0, reach) * (1.0 - smoothstep(0.75, 1.0, g.view.w)));
    for (int i = 0; i < 32; i++) {
      vec4 t = g.tasks[i];
      if (t.w > -0.5) {
        float small = step(7.5, t.w);
        float kind = t.w - 8.0 * small;
        float r = mix(11.0, 7.5, small);
        vec2 p = px - t.xy;
        float d = length(p);
        if (d < r + 16.0) {
          float working = 1.0 - step(0.5, abs(kind - 1.0));
          float done = 1.0 - step(0.5, abs(kind - 2.0));
          float stuck = 1.0 - step(0.5, abs(kind - 3.0));
          float throb = 0.5 + 0.5 * sin(g.view.z * 4.0);
          vec3 ink = mix(g.accent.rgb, dark, stuck);
          c = mix(c, g.accent.rgb, exp(-max(d - r, 0.0) / 4.5) * (0.3 * done + 0.2 * working + 0.3 * stuck * throb));
          float disc = 1.0 - smoothstep(r - 0.7, r + 0.7, d);
          vec3 inner = mix(g.base.rgb, line_ink(), 0.05);
          float wave = sin(p.x * 0.42 + g.view.z * 3.4 + t.y) * 1.3 * working * (1.0 - small * 0.4);
          float line = r - 2.0 * r * t.z + wave;
          float full = smoothstep(line - 0.7, line + 0.7, p.y) * step(0.01, t.z);
          vec3 m = mix(inner, ink * (1.0 - 0.18 * p.y / r), full);
          // Bubbles rise while it is worked on.
          float lift = fract(g.view.z * 0.6 + float(i) * 0.37);
          float bubble = length(p - vec2(sin(g.view.z * 2.0 + float(i)) * r * 0.3, r * (0.8 - 1.4 * lift))) - r * 0.11;
          m = mix(m, g.light.rgb, (1.0 - smoothstep(-0.5, 0.5, bubble)) * working * full * 0.55);
          // A tick for done, a bar for stuck.
          vec2 a = p / r - vec2(-0.12, 0.3);
          vec2 u = vec2(0.7071, -0.7071);
          vec2 v = vec2(-0.7071, -0.7071);
          float tick = min(length(a - u * clamp(dot(a, u), 0.0, 0.82)), length(a - v * clamp(dot(a, v), 0.0, 0.42)));
          m = mix(m, g.light.rgb, (1.0 - smoothstep(0.09, 0.09 + 1.3 / r, tick)) * done);
          float bar = length(p / r - vec2(0.0, clamp(p.y / r, -0.42, 0.08)));
          bar = min(bar, length(p / r - vec2(0.0, 0.42)));
          m = mix(m, g.light.rgb, (1.0 - smoothstep(0.1, 0.1 + 1.3 / r, bar)) * stuck);
          float wall = exp(-sq((d - r + 0.9) / 0.9));
          m = mix(m, mix(mix(g.base.rgb, line_ink(), 0.42), g.accent.rgb, max(done, working) * 0.8 + stuck * 0.6), wall);
          m += g.light.rgb * exp(-dot(p / r + vec2(0.38, 0.42), p / r + vec2(0.38, 0.42)) * 16.0) * 0.28;
          c = mix(c, m, disc);
        }
      }
    }
  }
  o_color = vec4(c, 1.0);
}

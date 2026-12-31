(function () {
  const S = window.SERUM;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let pack = localStorage.getItem("serum.pack") || "CrimsonNocturne";
  if (!S.packs[pack]) pack = "CrimsonNocturne";
  let filter = "";
  let codeMode = false;
  let previewViewport = "desktop";
  let previewCustomW = null;
  let previewFs = false;
  let cmdOpen = false;
  let cmdIdx = 0;
  let activeCat = "all";
  let showAllComps = false;
  let heroTab = "spotlight";
  let archTab = "messages";
  let homeCleanup = null;
  let demoCleanup = null;

  const SUN_ICON = `<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>`;
  const MOON_ICON = `<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>`;

  const HERO_SNIPPETS = {
    spotlight: {
      file: "src/components/spotlight_card.blood",
      code: `let p = serumui.palette(ui.tokens.Theme.Dark, .CrimsonNocturne)
serumui.components.spotlight_card(
    mut v, "hero", "Illuminate what matters",
    "Layered accent wash · hairline border", s.lit, p
) { mut v =>
    serumui.components.badge(mut v, "tag", "60 FPS", .Ok, p)
}`
    },
    button: {
      file: "src/components/button.blood",
      code: `serumui.components.shimmer_button(
    mut v, "deploy", "Deploy to Blood",
    true, p, .Deploy
)
serumui.components.confirm_button(
    mut v, "del", "Revoke token",
    s.armed, p, .Arm, .Confirm
)`
    },
    motion: {
      file: "src/components/equaliser.blood",
      code: `// Uses pkg/motion springs — zero CSS keyframes
serumui.components.ruler(mut v, "pos", s.progress, 24, p)
serumui.components.equaliser(
    mut v, "sig", [0.35, 0.88, 0.52, 1.0, 0.44], p
)`
    },
    data: {
      file: "src/components/statcard.blood",
      code: `serumui.components.stat_card(
    mut v, "latency", "Median frame", "0.42 ms",
    "-8.1%", .Ok, p
)
serumui.components.sparkline(mut v, "sp", s.series, p)`
    }
  };

  const ARCH_SNIPPETS = {
    messages: {
      tab: "button.blood",
      label: "src/components/button.blood · typed messages & zero DOM",
      code: `/// Blood-themed push buttons, shimmer, confirm, and icon variants.
namespace serumui.components

@derive(Copy, Eq) pub enum ButtonKind { Primary, Secondary, Ghost, Danger }
@derive(Copy, Eq) pub enum ButtonSize { Sm, Md, Lg }

@derive(Copy)
pub struct ButtonSpec {
    kind: ButtonKind = .Secondary
    size: ButtonSize = .Md
    disabled: bool = false
    fill: bool = false
    radius: f32 = 6.0
}

pub fn button<Msg>(
    mut v: ui.View<Msg>, key: str, label: str,
    spec: ButtonSpec, p: serumui.Palette, move msg: Msg
) {
    // Frame-stable keys, hover/press pairs, keyboard activation
    let (bg, fg, border, bw) = btn_colors(spec.kind, p)
    ...
}`
    },
    palette: {
      tab: "spotlight_card.blood",
      label: "src/components/spotlight_card.blood · official OKLCH palette",
      code: `namespace serumui.components

pub fn spotlight_card<Msg>(
    mut v: ui.View<Msg>, key: str,
    title: str, subtitle: str, lit: bool,
    p: serumui.Palette, body: |mut ui.View<Msg>| -> ()
) {
    let border: ui.Color = if lit {
        ui.Color.mix_srgb(p.subtle.with_alpha(0.22), p.accent, 0.55)
    } else {
        p.subtle.with_alpha(0.22)
    }
    let card_st = v.style(ui.Style {
        bg: .Some(p.surface)
        border: .Some(border)
        border_w: p.border_w
        radius: 10.0
        pad: ui.Insets.all(16.0)
        animate: true
    })
    ...
}`
    },
    registry: {
      tab: "effects_app.blood",
      label: "Explicit typed effects · Blood v0.0.28 + Serum registry",
      code: `// Install only what you own:
// $ python registry/add.py --registry . --out src button tabs ruler

fn render_dashboard(state: &State, mut v: ui.View<Msg>)
    needs { std.sys.Clock }
{
    let p = serumui.palette(ui.tokens.Theme.Dark, .CrimsonNocturne)
    serumui.components.ruler(mut v, "hdr", state.progress, 32, p)
    serumui.components.stat_card(mut v, "kpi", "Installs", "1,284", "+12%", .Ok, p)
    serumui.components.shimmer_button(mut v, "ship", "Ship native", true, p, .Ship)
}`
    }
  };

  function flatNames() { return S.categories.flatMap((c) => c.items); }
  function webNames() { return S.web.flatMap((c) => c.items); }

  function applyPack(name) {
    pack = name;
    localStorage.setItem("serum.pack", name);
    const entry = S.packs[name];
    const c = entry.colors;
    const r = document.documentElement.style;
    Object.keys(c).forEach((k) => r.setProperty("--" + k, c[k]));
    // Keep Crimson Nocturne razor-sharp editorial vermilion/void on homepage
    if (name === "CrimsonNocturne") {
      r.setProperty("--bg", "#060607");
      r.setProperty("--sunken", "#030304");
      r.setProperty("--surface", "#0e0e10");
      r.setProperty("--text", "#f3f1ed");
      r.setProperty("--accent", "#e02424");
    }
    r.setProperty("--subtle", "color-mix(in srgb, var(--border) 55%, transparent)");
    r.setProperty("--rule", "color-mix(in srgb, var(--text) 14%, transparent)");
    r.setProperty("--rule-strong", "color-mix(in srgb, var(--text) 28%, transparent)");
    r.setProperty("--accent-soft", "color-mix(in srgb, var(--accent) 13%, var(--surface))");
    document.documentElement.classList.toggle("is-light", !entry.dark);

    const lbl = $("#packLabel");
    if (lbl) lbl.textContent = entry.label;
    const mi = $("#modeIcon");
    if (mi) mi.innerHTML = entry.dark ? SUN_ICON : MOON_ICON;
    $$(".pack-menu button").forEach((b) => b.classList.toggle("on", b.dataset.pack === name));
    $$(".sp-col").forEach((b) => {
      const active = b.dataset.pack === name;
      b.classList.toggle("on", active);
      const pill = $(".sp-active", b);
      if (pill) pill.classList.toggle("hidden", !active);
    });
    $$(".pal-card").forEach((card) => {
      const active = card.dataset.packCard === name;
      card.classList.toggle("is-active", active);
      const badge = $(".pal-active-tag", card);
      if (badge) badge.classList.toggle("hidden", !active);
      const btn = $(".pal-apply-btn", card);
      if (btn) btn.textContent = active ? "Active" : "Apply";
    });
    const abCode = $("#abCodeText");
    if (typeof window.__serumUpdateSpecimen === "function") window.__serumUpdateSpecimen();
    if (slugFromHash()) refreshDemos();
  }

  function heroSnippetCode(tab) {
    const raw = HERO_SNIPPETS[tab].code;
    const themeEnum = S.packs[pack].dark ? "Dark" : "Light";
    return raw
      .replace(/Theme\.Dark/g, `Theme.${themeEnum}`)
      .replace(/\.CrimsonNocturne/g, `.${pack}`);
  }

  function toastCopy(btn, text) {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(() => {
      const old = btn.textContent;
      btn.textContent = "Copied ✓";
      btn.classList.add("ok");
      setTimeout(() => { btn.textContent = old; btn.classList.remove("ok"); }, 1400);
    });
  }

  function bindCopies(root) {
    $$("[data-copy]", root).forEach((b) => b.addEventListener("click", () => toastCopy(b, b.dataset.copy)));
  }

  function highlight(code) {
    return esc(code).split("\n").map((line) => {
      let s = line;
      if (/^\s*\/\//.test(s)) s = `<span class="tok-cmt">${s}</span>`;
      else {
        s = s.replace(/("(?:[^"\\]|\\.)*")/g, `<span class="tok-str">$1</span>`);
        s = s.replace(/\b(pub|fn|let|match|if|else|struct|enum|return|move|true|false|namespace|test|assert|priv|needs|const)\b/g, `<span class="tok-kw">$1</span>`);
        s = s.replace(/(@derive)/g, `<span class="tok-kw">$1</span>`);
        s = s.replace(/\b(u64|u32|f32|bool|str|ui|serum|Msg|Palette|Style|Box|Insets|View|Color|State|ButtonKind|ButtonSize|ButtonSpec|Clock)\b/g, `<span class="tok-ty">$1</span>`);
        s = s.replace(/\b(0x[0-9a-fA-F]+u32|\d+\.\d+|\d+)\b/g, `<span class="tok-num">$1</span>`);
      }
      return `<span class="ln">${s || " "}</span>`;
    }).join("");
  }

  function rulerHTML(progress, ticks, cls) {
    let t = "";
    for (let i = 0; i < ticks; i++) {
      const major = i % 4 === 0 || i === ticks - 1;
      const on = i / Math.max(1, ticks - 1) <= progress;
      t += `<i class="tick ${major ? "major" : ""} ${on ? "on" : ""}"></i>`;
    }
    return `<div class="ruler ${cls || ""}"><div class="ticks">${t}</div><div class="track"><div class="fill" style="width:${Math.round(progress * 100)}%"></div></div></div>`;
  }

  function heroStageBody(tab) {
    if (tab === "button") {
      return `
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">
          <button class="btn primary shimmer" data-hero-msg=".Deploy">Deploy native ↗</button>
          <button class="btn secondary" data-hero-msg=".Inspect">Inspect AST</button>
          <button class="btn danger" id="heroArmBtn">Revoke</button>
        </div>
        <button class="btn primary lg liquid" id="heroLiqBtn" style="margin-top:4px"><span class="blob"></span><span>Create Blood app</span></button>
        <div class="mono faint" style="font-size:10.5px" id="heroStageOut">Click a control to emit typed Msg</div>`;
    }
    if (tab === "motion") {
      return `
        <div style="display:flex;align-items:center;gap:22px;flex-wrap:wrap;justify-content:center">
          <div class="eq" id="heroEq">${[0.35, 0.85, 0.55, 1, 0.45, 0.72, 0.38].map((v) => `<i style="height:${Math.round(v * 32)}px"></i>`).join("")}</div>
          <div class="kinetic" id="heroKin"><i></i><i class="on"></i><i></i></div>
          <div class="status-pill"><i class="dot" style="background:var(--accent)"></i><span class="mono" style="font-size:11px">SETTLE · SNAP</span></div>
        </div>
        <div style="width:100%;max-width:360px">${rulerHTML(0.72, 28, "hero-mini-ruler")}</div>
        <div class="mono faint" style="font-size:10.5px">Spring-driven via pkg/motion · zero keyframe strings</div>`;
    }
    if (tab === "data") {
      return `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;max-width:410px">
          <div class="statcard"><div class="lbl">Median frame</div><div class="val">0.42ms</div><span class="badge ok" style="margin-top:6px">-8.1%</span></div>
          <div class="statcard"><div class="lbl">Native binary</div><div class="val">318 KB</div><span class="badge link" style="margin-top:6px">LLVM</span></div>
        </div>
        <div class="spark" id="heroSpark" style="height:48px;max-width:410px"></div>`;
    }
    // default spotlight
    return `
      <div class="spot-card lit" id="heroSpot" style="width:100%;max-width:410px">
        <div class="spot-glow"></div>
        <div style="position:relative">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
            <span class="mono" style="font-size:10px;color:var(--accent);letter-spacing:.08em">SERUM · SPOTLIGHT_CARD</span>
            <span class="badge ok" style="font-size:10px;padding:2px 7px">60 FPS</span>
          </div>
          <h3 style="font-family:var(--display);font-size:16.5px;margin:0 0 4px">Move cursor to illuminate</h3>
          <p class="muted" style="font-size:12px;margin:0 0 12px">Layered arterial wash tracks pointer while hairline border shifts toward active Blood accent.</p>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="badge accent">pkg/ui</span>
            <span class="badge neutral">zero CSS</span>
            <span class="mono faint" style="font-size:10px;margin-left:auto" id="heroStagePack">${esc(S.packs[pack].label)}</span>
          </div>
        </div>
      </div>
      <div class="status-pill"><i class="dot" style="background:var(--ok)"></i><span class="mono" style="font-size:11px">blood check passed · 0 errors</span></div>`;
  }

  const FEATURED_SLUGS = [
    "tilt_card", "comet_card", "ascii_art", "text_hover_effect", "dither_grid", "backlight",
    "magic_card", "border_beam", "circle_menu", "glass_folder_cards", "calendar_grid", "draggable_card"
  ];

  let spComp = "button";
  let spVariant = "Primary";
  let spRadius = 8;
  let spDarkBoard = false;
  let spMotion = true;
  let ledgerMode = "featured";
  let ledgerQuery = "";

  function specimenStageHTML() {
    const rad = spRadius + "px";
    if (spComp === "liquid_button") {
      const bg = spVariant === "Primary" ? "var(--accent)" : spVariant === "Outline" ? "transparent" : "var(--stone-ink)";
      const fg = spVariant === "Outline" ? "currentColor" : (spDarkBoard && spVariant !== "Primary" ? "#0c0c0e" : "#ffffff");
      const bd = spVariant === "Outline" ? "1.5px solid currentColor" : "1.5px solid transparent";
      return `<button class="btn lg ${spMotion ? "liquid shimmer" : ""}" id="abInteractiveBtn" style="background:${bg};color:${fg};border:${bd};border-radius:${rad};height:54px;padding:0 34px;font-size:15px;font-weight:600;letter-spacing:-.01em">
        ${spMotion ? '<span class="blob"></span>' : ""}
        <span>Deploy Blood binary ↗</span>
      </button>
      <div class="mono" style="font-size:10.5px;opacity:.55" id="abOut">Click to emit Msg.Deploy</div>`;
    }
    if (spComp === "slide_to_confirm") {
      return `<div class="slide" id="abSlide" style="border-radius:${Math.min(spRadius * 4, 99)}px;width:320px;height:56px;background:rgba(128,128,128,.12);border-color:color-mix(in srgb,currentColor 26%,transparent)">
        <div class="slide-fill" id="abSlideFill"></div>
        <span class="slide-label" id="abSlideLbl" style="color:inherit;opacity:.65">Slide to confirm release</span>
        <button class="slide-knob" id="abSlideKnob" style="height:46px;width:46px;border-radius:${Math.min(spRadius * 4, 99)}px;background:${spVariant === "Primary" ? "var(--accent)" : "currentColor"}">›</button>
      </div>
      <div class="mono" style="font-size:10.5px;opacity:.55" id="abOut">Drag knob right to emit Msg.Publish</div>`;
    }
    if (spComp === "equaliser") {
      return `<div style="display:flex;flex-direction:column;align-items:center;gap:18px">
        <div class="eq" id="abEq" style="height:64px;gap:8px">${[0.35, 0.9, 0.55, 1, 0.42, 0.82, 0.48, 0.72].map((v) => `<i style="width:8px;height:${Math.round(v * 64)}px;border-radius:${spRadius > 10 ? 99 : Math.max(2, Math.round(spRadius / 2))}px;background:${spVariant === "Primary" ? "var(--accent)" : "currentColor"}"></i>`).join("")}</div>
        <span class="mono" style="font-size:10.5px;opacity:.6">SPRING MOTION · ${spMotion ? "ACTIVE" : "PAUSED"}</span>
      </div>`;
    }
    if (spComp === "ascii_glitch_ripple") {
      return `<div style="display:flex;flex-direction:column;align-items:center;gap:12px">
        <div class="glitch mono" id="abGlitch" style="font-size:clamp(22px,3vw,34px);color:inherit"></div>
        <span class="mono" style="font-size:10.5px;opacity:.55">Hover text to disturb glyph lattice</span>
      </div>`;
    }
    // default button
    const styles = {
      Primary: `background:var(--accent);color:#fff;border:1.5px solid var(--accent)`,
      Secondary: `background:${spDarkBoard ? "#f3f1ed" : "#0c0c0c"};color:${spDarkBoard ? "#0c0c0c" : "#f3f1ed"};border:1.5px solid transparent`,
      Outline: `background:transparent;color:inherit;border:1.5px solid currentColor`
    };
    return `<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;align-items:center">
      <button class="btn ${spMotion ? "shimmer" : ""}" id="abInteractiveBtn" style="${styles[spVariant] || styles.Primary};border-radius:${rad};height:52px;padding:0 32px;font-size:15px;font-weight:600;letter-spacing:-.015em">
        Publish release ↗
      </button>
      <button class="btn" style="background:transparent;color:inherit;border:1px solid color-mix(in srgb,currentColor 28%,transparent);border-radius:${rad};height:52px;padding:0 22px;font-size:13px">Cancel</button>
    </div>
    <div class="mono" style="font-size:10.5px;opacity:.55" id="abOut">Click to emit Msg.Publish</div>`;
  }

  function specimenCode() {
    const themeEnum = S.packs[pack].dark ? "Dark" : "Light";
    if (spComp === "liquid_button") {
      return `serumui.components.liquid_button(mut v, "cta", "Deploy", ${spMotion}, serumui.palette(.${themeEnum}, .${pack}), .Deploy)`;
    }
    if (spComp === "slide_to_confirm") {
      return `serumui.components.slide_to_confirm(mut v, "pub", "Slide to publish", s.progress, p, .Publish)`;
    }
    if (spComp === "equaliser") {
      return `serumui.components.equaliser(mut v, "eq", s.levels, serumui.palette(.${themeEnum}, .${pack}))`;
    }
    if (spComp === "ascii_glitch_ripple") {
      return `serumui.components.ascii_glitch_ripple(mut v, "gl", "BLOOD NATIVE UI", s.tick, s.hover, p)`;
    }
    const kind = spVariant === "Outline" ? "Ghost" : spVariant;
    return `serumui.components.button(mut v, "pub", "Publish release", ButtonSpec { kind: .${kind}, radius: ${spRadius}.0 }, p, .Publish)`;
  }

  function ledgerRowsHTML() {
    const q = ledgerQuery.trim().toLowerCase();
    let slugs = ledgerMode === "all" || q ? flatNames() : FEATURED_SLUGS.filter((s) => S.components[s]);
    if (q) {
      slugs = slugs.filter((s) => {
        const c = S.components[s];
        return (c.title + " " + c.category + " " + c.description + " " + s).toLowerCase().includes(q);
      });
    }
    if (!slugs.length) {
      return `<div style="padding:40px 0;color:var(--faint);font:500 12px var(--mono);text-transform:uppercase;letter-spacing:.08em">No matching components for "${esc(ledgerQuery)}".</div>`;
    }
    return slugs.map((slug, i) => {
      const c = S.components[slug];
      return `<a class="ledger-row" href="#/components/${slug}" data-slug="${slug}">
        <span class="lr-num">${String(i + 1).padStart(2, "0")}</span>
        <span class="lr-title">${esc(c.title)}</span>
        <span class="lr-cat">${esc(c.category)}</span>
        <span class="lr-fit ${c.fit.toLowerCase()}">${c.fit === "D" ? "Direct · pkg/ui" : "Adaptable · Motion"}</span>
        <span class="lr-arr">↗</span>
      </a>`;
    }).join("");
  }

  function hoverPlateContent(slug) {
    if (slug === "liquid_button") return `<button class="btn primary liquid shimmer" style="pointer-events:none"><span class="blob"></span>Create something</button>`;
    if (slug === "spotlight_card") return `<div class="spot-card lit" style="width:100%;padding:12px"><div class="spot-glow"></div><div class="mono" style="font-size:9px;color:var(--accent)">SPOTLIGHT</div><div style="font-size:13px;font-weight:600;margin-top:4px">Layered wash</div></div>`;
    if (slug === "ascii_glitch_ripple") return `<div class="mono" style="font-size:14px;font-weight:600;letter-spacing:.12em">BL<span style="color:var(--accent)">#</span>D <span style="color:var(--accent)">*</span>I</div>`;
    if (slug === "slide_to_confirm") return `<div class="slide" style="width:210px;height:40px"><span class="slide-label" style="font-size:10px">Slide</span><button class="slide-knob" style="width:32px;height:32px;font-size:16px">›</button></div>`;
    if (slug === "equaliser") return `<div class="eq" style="height:28px">${[0.4, 0.9, 0.55, 1, 0.45].map((v) => `<i style="height:${Math.round(v * 28)}px"></i>`).join("")}</div>`;
    if (slug === "sparkline") return `<div class="spark" style="height:44px">${[0.3, 0.5, 0.4, 0.72, 0.6, 0.85, 0.78, 0.96, 0.68, 1].map((v) => `<i style="height:${Math.round(v * 44)}px"></i>`).join("")}</div>`;
    if (slug === "floating_dock") return `<div class="dock" style="padding:5px 8px;gap:4px"><span class="dock-item on" style="width:28px;height:28px">◆</span><span class="dock-item" style="width:28px;height:28px">⌕</span><span class="dock-item" style="width:28px;height:28px">▤</span><span class="dock-item" style="width:28px;height:28px">⚙</span></div>`;
    if (slug === "terminal_window") return `<div class="term" style="width:100%"><pre style="padding:8px 10px;font-size:10px"><span class="pr">$</span> blood check\n✓ 0 errors</pre></div>`;
    if (slug === "ruler") return rulerHTML(0.68, 20);
    if (slug === "command_palette") return `<div class="cmd-list" style="width:100%"><div class="cmd-item sel" style="padding:5px 8px;font-size:11px"><span>Button</span><span class="meta">⌘K</span></div><div class="cmd-item" style="padding:5px 8px;font-size:11px"><span>Spotlight</span></div></div>`;
    const mini = {
      tilt_card: `<div style="width:112px;padding:10px;border-radius:10px;background:linear-gradient(160deg,#1e1b28,#121218);border:1px solid rgba(255,255,255,.1);transform:rotate(-5deg);box-shadow:0 12px 24px rgba(0,0,0,.45)"><div style="font-size:9px;font-weight:700;color:#fff">Make things float</div><div style="height:48px;margin-top:6px;border-radius:6px;background:linear-gradient(160deg,#7c2d92,#e8605b 55%,#ffb86b);box-shadow:0 6px 14px rgba(232,96,91,.35)"></div></div>`,
      comet_card: `<div style="width:96px;height:122px;padding:9px;border-radius:10px;background:radial-gradient(circle at 50% 38%,rgba(168,85,247,.5),#160d24 62%);border:1px solid rgba(232,96,91,.3);transform:rotate(6deg);box-shadow:0 16px 26px rgba(0,0,0,.5)"><div style="width:46px;height:46px;margin:10px auto;border-radius:50%;border:2px solid #c4b5fd;box-shadow:0 0 18px rgba(196,181,253,.55)"></div><div style="font-size:10px;font-weight:700;color:#fff;text-align:center">Comet Card</div></div>`,
      ascii_art: `<pre class="mono" style="margin:0;font-size:8px;line-height:1.05;color:#f0d5d2;text-align:left">${"  .:-=+*#%@*+=-:.  \n :-=+*#@@@@@#*+=-: \n :=+*#@@@@@@@@#*+=: \n :=*#@@%#**%@@@#*=: \n :=+*#@@@@@@@@#*+=: \n  :-=+*#@@@@#*+=-:  \n .::-=+****+=-::.   \n -+*#%@@@@@@%#*+-   "}</pre>`,
      text_hover_effect: `<div style="font:800 32px Helvetica,Arial,sans-serif;letter-spacing:.02em;background:linear-gradient(90deg,#eab308,#ef4444,#3b82f6,#8b5cf6);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 10px rgba(239,68,68,.25))">BLOOD</div>`,
      dither_grid: `<div style="width:150px;height:92px;border-radius:10px;background-color:#0b0d12;background-image:radial-gradient(circle at 50% 100%,#e8605b 0 1.4px,transparent 1.7px),radial-gradient(circle,#3a1d22 1px,transparent 1.4px);background-size:6px 6px,6px 6px;mask-image:radial-gradient(ellipse at 50% 100%,#000 25%,transparent 78%);-webkit-mask-image:radial-gradient(ellipse at 50% 100%,#000 25%,transparent 78%)"></div>`,
      backlight: `<div style="position:relative;width:126px;height:78px;border-radius:10px;background:linear-gradient(180deg,#5b21b6,#c026d3 40%,#f97316 78%,#fde047)"><div style="position:absolute;inset:0;border-radius:12px;background:inherit;filter:blur(20px) saturate(2);transform:scale(1.12);opacity:.95;z-index:-1"></div><div style="position:absolute;left:8px;bottom:6px;font:600 8px var(--mono);color:#fff">AMBIENT GLOW</div></div>`,
      magic_card: `<div style="width:132px;padding:11px;border-radius:10px;border:1px solid transparent;background:linear-gradient(#16131f 0 0) padding-box,linear-gradient(120deg,#9E7AFF,#FE8BBB,#e8605b) border-box"><div style="font-size:10px;font-weight:700;color:#fff">Radial border glow</div><div style="font-size:8px;color:var(--muted);margin-top:3px">#9E7AFF → #FE8BBB</div></div>`,
      border_beam: `<div style="position:relative;width:150px;height:66px;border-radius:12px;background:#1d1d1d;box-shadow:0 0 0 1.5px rgba(232,96,91,.8),0 0 16px rgba(232,96,91,.35)"><div style="margin:8px 10px;font:10px var(--mono);color:#8b9099">@ Build anything…</div><div style="margin:0 10px;display:flex;justify-content:space-between;font:9px var(--mono);color:#caccd2"><span>Agent ▾</span><span>↑</span></div></div>`,
      circle_menu: `<div style="position:relative;width:112px;height:112px"><div style="position:absolute;left:50%;top:50%;width:24px;height:24px;border-radius:50%;background:var(--accent);transform:translate(-50%,-50%);color:#fff;font-size:14px;line-height:22px;text-align:center">×</div>${[[46,2],[84,24],[84,68],[46,90],[8,68],[8,24]].map(p => `<span style="position:absolute;width:20px;height:20px;border-radius:50%;background:var(--surface);border:1px solid var(--border);left:${p[0]}px;top:${p[1]}px"></span>`).join("")}</div>`,
      glass_folder_cards: `<div style="position:relative;width:120px;height:96px"><div style="position:absolute;left:10px;top:2px;width:44px;height:52px;border-radius:6px;background:#fff;transform:rotate(-12deg);box-shadow:0 6px 12px rgba(0,0,0,.35)"></div><div style="position:absolute;left:40px;top:-4px;width:44px;height:54px;border-radius:6px;background:linear-gradient(160deg,#fde68a,#f87171);transform:rotate(2deg);box-shadow:0 6px 12px rgba(0,0,0,.35)"></div><div style="position:absolute;left:0;bottom:0;width:120px;height:66px;border-radius:10px;background:linear-gradient(150deg,rgba(45,212,191,.6),rgba(139,92,246,.55));border:1px solid rgba(255,255,255,.3);box-shadow:0 12px 22px rgba(0,0,0,.4);display:flex;align-items:flex-end;padding:8px;font-size:9px;font-weight:700;color:#fff">My Files</div></div>`,
      calendar_grid: `<div style="padding:10px 12px;border-radius:16px;background:rgba(25,28,44,.55);border:1px solid rgba(255,255,255,.2);backdrop-filter:blur(10px);display:flex;gap:5px">${[15,16,17,18].map(d => `<div style="padding:6px 8px;border-radius:9px;background:${d===17?'var(--accent)':'rgba(255,255,255,.08)'};font:700 11px var(--mono);color:#fff">${d}</div>`).join("")}</div>`,
      draggable_card: `<div style="position:relative;width:130px;height:100px"><div style="position:absolute;left:8px;top:8px;width:62px;height:80px;background:#f4f4f5;border-radius:5px;padding:5px;transform:rotate(-12deg);box-shadow:0 10px 18px rgba(0,0,0,.4)"><div style="height:52px;background:linear-gradient(160deg,#38bdf8,#1e3a8a);border-radius:2px"></div></div><div style="position:absolute;left:56px;top:4px;width:62px;height:80px;background:#f4f4f5;border-radius:5px;padding:5px;transform:rotate(10deg);box-shadow:0 10px 18px rgba(0,0,0,.45)"><div style="height:52px;background:linear-gradient(160deg,#fb7185,#7f1d1d);border-radius:2px"></div></div></div>`
    };
    if (mini[slug]) return mini[slug];
    const c = S.components[slug];
    return `<div style="text-align:center"><span class="badge ${c.fit === "D" ? "ok" : "accent"}">${esc(c.category)}</span><div style="font-size:14px;font-weight:600;margin-top:8px">${esc(c.title)}</div></div>`;
  }

  function homeHTML() {
    const total = flatNames().length;
    const catCount = S.categories.length;
    const tapeItems = `<span>ZERO CSS</span><i>◆</i><span>BUILT FOR <em>blood</em></span><i>◆</i><span>${total} COMPONENTS</span><i>◆</i><span>SPRING <em>motion</em></span><i>◆</i><span>6 PALETTES</span><i>◆</i><span>NATIVE UI</span><i>◆</i>`;

    return `
      <!-- ══════════════ 00 · CENTERED EDITORIAL HERO + 5-CARD ARC ══════════════ -->
      <section class="aw-hero" id="heroSection">
        <div class="hero-atmo" aria-hidden="true">
          <div class="hero-dotgrid"></div>
          <div class="hero-aurora ha-1"></div>
          <div class="hero-aurora ha-2"></div>
          <div class="hero-glow"></div>
          <div class="hero-horizon"></div>
          <div class="hero-guides"><i></i><i></i><i></i></div>
        </div>

        <div class="hero-center">
          <h1 class="hc-title">
            <span class="hc-line"><span class="hc-word">Precision</span> <span class="hc-word">components,</span></span>
            <span class="hc-line"><span class="hc-word">crafted</span> <span class="hc-word">in</span> <span class="hc-em-wrap"><em>Blood</em><svg class="hc-swash" viewBox="0 0 220 24" fill="none" aria-hidden="true" preserveAspectRatio="none"><path d="M6 17C46 6 118 3 214 12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" pathLength="1"/></svg></span><span class="hc-stop">.</span></span>
          </h1>

          <p class="hc-sub">
            <b>${total} interactive UI components</b> with spring motion, six Blood-family palettes, and <b>zero CSS</b>. Copy straight into your repo.
          </p>

          <div class="hc-actions">
            <a class="hc-btn-solid" href="#/components/featured">
              <span>Explore components</span>
              <span class="hc-arr" aria-hidden="true">→</span>
            </a>
            <a class="hc-btn-line" href="#/docs/theming">
              <span class="hc-pal-dots" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
              <span>View palettes</span>
            </a>
          </div>
        </div>

        <!-- Symmetrical Widescreen 5-Card Arc Showcase -->
        <div class="hero-arc-wrap">
          <svg class="hero-arc-line" viewBox="0 0 1280 110" fill="none" preserveAspectRatio="none" aria-hidden="true">
            <path d="M 10 106 C 260 46 470 4 640 4 C 810 4 1020 46 1270 106" stroke="currentColor" stroke-width="1" stroke-dasharray="1 7" stroke-linecap="round"/>
            <circle cx="640" cy="4" r="3" fill="currentColor"/>
            <circle cx="300" cy="38" r="2.2" fill="currentColor"/>
            <circle cx="980" cy="38" r="2.2" fill="currentColor"/>
          </svg>
          <div class="hero-arc" id="heroArc" aria-label="Featured visual previews">
            <a class="arc-card arc-1" href="#/components/draggable_card">
              <span class="arc-idx">01</span>
              <span class="arc-arrow" aria-hidden="true">↗</span>
              <img src="assets/iceland.webp" alt="Draggable card preview" draggable="false">
              <div class="arc-meta"><b>Draggable</b><span>Polaroid stack</span></div>
            </a>
            <a class="arc-card arc-2" href="#/components/tilt_card">
              <span class="arc-idx">02</span>
              <span class="arc-arrow" aria-hidden="true">↗</span>
              <img src="assets/cyber.webp" alt="Tilt card preview" draggable="false">
              <div class="arc-meta"><b>Tilt card</b><span>3D perspective</span></div>
            </a>
            <a class="arc-card arc-3 is-active" href="#/components/comet_card">
              <span class="arc-idx">03</span>
              <span class="arc-arrow" aria-hidden="true">↗</span>
              <img src="assets/comet.webp" alt="Comet card preview" draggable="false">
              <div class="arc-meta"><b>Comet card</b><span>Spring glare</span></div>
            </a>
            <a class="arc-card arc-4" href="#/components/glass_folder_cards">
              <span class="arc-idx">04</span>
              <span class="arc-arrow" aria-hidden="true">↗</span>
              <img src="assets/japan.webp" alt="Glass folders preview" draggable="false">
              <div class="arc-meta"><b>Glass folders</b><span>Frosted stack</span></div>
            </a>
            <a class="arc-card arc-5" href="#/components/calendar_grid">
              <span class="arc-idx">05</span>
              <span class="arc-arrow" aria-hidden="true">↗</span>
              <img src="assets/norway.webp" alt="Calendar grid preview" draggable="false">
              <div class="arc-meta"><b>Calendar</b><span>Gliding pill</span></div>
            </a>
          </div>
        </div>

        <div class="hero-meta-bar">
          <span class="hm-side hm-left">SerumUI / Component registry</span>
          <div class="hm-stats">
            <span><b>${total}</b> Components</span>
            <i></i>
            <span><b>${String(FEATURED_SHOWCASE.length).padStart(2, "0")}</b> Featured</span>
            <i></i>
            <span><b>06</b> Palettes</span>
            <i></i>
            <span><b>00</b> CSS Deps</span>
          </div>
          <button class="hm-scroll" id="heroScroll" type="button">Scroll to explore <span class="hm-scroll-arr" aria-hidden="true">↓</span></button>
        </div>
      </section>

      <!-- ══════════════ 01 · FEATURED COMPONENTS ══════════════ -->
      <section class="aw-featured-sec" id="featuredSection">
        <div class="feat-top">
          <h2>Featured <em>components</em></h2>
          <a class="feat-all-link" href="#/components/featured">Open featured gallery →</a>
        </div>

        <div class="feat-grid">
          ${FEATURED_SHOWCASE.map((item, i) => {
            const c = S.components[item.slug];
            if (!c) return "";
            return `<article class="feat-card ${item.span}">
              <div class="feat-hd"><span><b>${String(i + 1).padStart(2, "0")}</b> ${esc(c.category)}</span><span>${esc(c.title)}</span></div>
              <div class="feat-stage">${featuredMountHTML(item.slug)}</div>
              <div class="feat-foot">
                <div><h3>${esc(c.title)}</h3><p class="feat-sub">${esc(item.sub)}</p></div>
                <a href="#/components/${item.slug}">Open ↗</a>
              </div>
            </article>`;
          }).join("")}
        </div>
      </section>

      <!-- ══════════════ 02 · INTERACTIVE ARTBOARD SPECIMEN ══════════════ -->
      <section class="aw-specimen-sec">
        <div class="sec-kicker-row">
          <span><b>(02)</b> Interactive Specimen</span>
          <span>Live pkg/ui simulator · click controls</span>
        </div>

        <div class="artboard ${spDarkBoard ? "dark-mode" : ""}" id="artboard">
          <div class="ab-canvas">
            <div class="ab-watermark" id="abWatermark">${esc(spComp.replace(/_/g, " "))}</div>
            <div class="ab-top-meta">
              <span id="abMetaName">SERUMUI / ${esc(spComp.toUpperCase())}</span>
              <span id="abMetaPack">${esc(S.packs[pack].label)}</span>
            </div>

            <div class="ab-stage">
              <div class="ab-live-wrap">
                <span class="ab-dim" id="abDimBadge">${esc(spVariant)} · R${spRadius}</span>
                <div id="abStageInner" style="display:flex;flex-direction:column;align-items:center;gap:14px">${specimenStageHTML()}</div>
              </div>
            </div>

            <div class="ab-code-strip">
              <span id="abCodeText">Live interactive specimen. Adjust controls.</span>
              <a id="abBottomLink" href="#/components/${spComp}" style="font:500 10px var(--mono);letter-spacing:.08em;text-transform:uppercase;border-bottom:1px solid currentColor;padding-bottom:1px">Inspect ↗</a>
            </div>
          </div>

          <aside class="ab-inspector">
            <div class="ins-hd">
              <span>Inspector</span>
              <small class="mono faint">LIVE</small>
            </div>

            <div class="ins-group">
              <div class="ins-lbl"><span>Component</span><span>05</span></div>
              <div class="ins-opts one" id="insComp">
                <button class="ins-btn ${spComp === "button" ? "on" : ""}" data-comp="button">Button</button>
                <button class="ins-btn ${spComp === "liquid_button" ? "on" : ""}" data-comp="liquid_button">Liquid Button</button>
                <button class="ins-btn ${spComp === "slide_to_confirm" ? "on" : ""}" data-comp="slide_to_confirm">Slide to Confirm</button>
                <button class="ins-btn ${spComp === "equaliser" ? "on" : ""}" data-comp="equaliser">Equaliser</button>
                <button class="ins-btn ${spComp === "ascii_glitch_ripple" ? "on" : ""}" data-comp="ascii_glitch_ripple">ASCII Glitch</button>
              </div>
            </div>

            <div class="ins-group">
              <div class="ins-lbl"><span>Variant</span></div>
              <div class="ins-opts" id="insVar">
                <button class="ins-btn ${spVariant === "Primary" ? "on" : ""}" data-var="Primary">Primary</button>
                <button class="ins-btn ${spVariant === "Secondary" ? "on" : ""}" data-var="Secondary">Secondary</button>
                <button class="ins-btn ${spVariant === "Outline" ? "on" : ""}" data-var="Outline" style="grid-column:span 2">Outline / Ghost</button>
              </div>
            </div>

            <div class="ins-group">
              <div class="ins-lbl"><span>Radius</span><span id="insRadVal">${spRadius}px</span></div>
              <input class="ins-range" id="insRad" type="range" min="0" max="26" value="${spRadius}">
            </div>

            <div class="ins-group">
              <div class="ins-lbl"><span>Options</span></div>
              <div class="ins-opts">
                <button class="ins-btn ${spMotion ? "on" : ""}" id="insMotionBtn">Motion: ${spMotion ? "On" : "Off"}</button>
                <button class="ins-btn ${spDarkBoard ? "on" : ""}" id="insBoardBtn">${spDarkBoard ? "Dark" : "Stone"}</button>
              </div>
            </div>

            <div class="ins-foot">
              <span>Live state</span>
              <a id="abFullLink" href="#/components/${spComp}">Open docs ↗</a>
            </div>
          </aside>
        </div>
      </section>

      <!-- ══════════════ 03 · SIGNAL-A MANIFESTO ══════════════ -->
      <section class="aw-manifesto">
        <div class="sec-kicker-row">
          <span><b>(03)</b> Philosophy</span>
          <span>Native typed layout</span>
        </div>

        <p class="mf-text">
          Sixty-nine native components built with <em>typed effects</em>, compile-time ownership, and Blood’s <em>OKLCH palette</em>. Copy the source straight into your repo.
        </p>

        <div class="mf-stats">
          <div class="mf-stat"><div class="num">${total}</div><div class="lbl">Components · ${catCount} categories</div></div>
          <div class="mf-stat"><div class="num">06</div><div class="lbl">Blood-family palettes</div></div>
          <div class="mf-stat"><div class="num">19</div><div class="lbl">Headless scene tests</div></div>
          <div class="mf-stat"><div class="num">00</div><div class="lbl">CSS / DOM runtime deps</div></div>
        </div>
      </section>

      <!-- ══════════════ 04 · SELECTED INDEX LEDGER ══════════════ -->
      <section class="aw-ledger-sec">
        <div class="sec-kicker-row">
          <span><b>(04)</b> Component Index</span>
          <span>Hover rows for live preview</span>
        </div>

        <div class="ledger-top">
          <h2>Selected <em>components</em></h2>
          <div class="ledger-controls">
            <input class="ledger-search" id="ledgerSearch" placeholder="Filter index…" value="${esc(ledgerQuery)}">
            <div class="ledger-mode" id="ledgerMode">
              <button class="${ledgerMode === "featured" ? "on" : ""}" data-mode="featured">Featured (${FEATURED_SLUGS.length})</button>
              <button class="${ledgerMode === "all" ? "on" : ""}" data-mode="all">All (${total})</button>
            </div>
          </div>
        </div>

        <div class="ledger-list" id="ledgerList">${ledgerRowsHTML()}</div>

        <div class="hover-plate" id="hoverPlate" aria-hidden="true">
          <div class="hp-head"><span id="hpCat">Category</span><span id="hpFit">Fit</span></div>
          <div class="hp-stage" id="hpStage"></div>
          <p class="hp-desc" id="hpDesc"></p>
        </div>
      </section>

      <!-- ══════════════ 05 · KINETIC TAPE + CODE MONOLITH ══════════════ -->
      <div class="aw-tape" aria-hidden="true">
        <div class="aw-tape-track">${tapeItems}${tapeItems}${tapeItems}</div>
      </div>

      <section class="aw-craft-sec">
        <div class="aw-craft-grid">
          <!-- Panel 01: Interactive 3D Tilt & Glare -->
          <div class="craft-cell">
            <div class="craft-hd"><span><b>01</b> Depth</span><span>Tilt</span></div>
            <div class="craft-stage">
              <div class="cr-tilt" id="crTilt">
                <div class="cr-tilt-glare"></div>
                <div class="cr-tilt-top">Tactile</div>
                <div class="cr-tilt-mid">Depth<br>&amp; light.</div>
                <div class="cr-tilt-bot"><span>Hover</span><span>↗</span></div>
              </div>
            </div>
            <div class="craft-foot">
              <h3>Tilt Card</h3>
              <a href="#/components/tilt_card">Explore ↗</a>
            </div>
          </div>

          <!-- Panel 02: Interactive Orbital Dial -->
          <div class="craft-cell">
            <div class="craft-hd"><span><b>02</b> Spatial</span><span>Radial</span></div>
            <div class="craft-stage">
              <div class="cr-dial" id="crDial">
                <div class="cr-dial-ring"></div>
                <div class="cr-dial-core" id="crDialCore">UI</div>
                <button class="cr-node on" data-lbl="UI" style="top:0;left:50%;transform:translateX(-50%)">01</button>
                <button class="cr-node" data-lbl="FX" style="top:28px;right:12px">02</button>
                <button class="cr-node" data-lbl="AI" style="bottom:28px;right:12px">03</button>
                <button class="cr-node" data-lbl="TX" style="bottom:0;left:50%;transform:translateX(-50%)">04</button>
                <button class="cr-node" data-lbl="NX" style="bottom:28px;left:12px">05</button>
                <button class="cr-node" data-lbl="TH" style="top:28px;left:12px">06</button>
              </div>
            </div>
            <div class="craft-foot">
              <h3>Circle Menu</h3>
              <a href="#/components/circle_menu">Explore ↗</a>
            </div>
          </div>

          <!-- Panel 03: Reactive Dither Matrix -->
          <div class="craft-cell">
            <div class="craft-hd"><span><b>03</b> Field</span><span>Interactive</span></div>
            <div class="craft-stage">
              <div class="cr-dither" id="crDither"></div>
            </div>
            <div class="craft-foot">
              <h3>Dither Grid</h3>
              <a href="#/components/dither_grid">Explore ↗</a>
            </div>
          </div>
        </div>

        <div class="aw-code-right">
          <div class="aw-metric-row">
            <span class="k">01 · Frame budget</span>
            <div>
              <div class="big">0.42<span>ms</span></div>
              <p>Smooth spring physics rendered directly on native surfaces.</p>
            </div>
          </div>
          <div class="aw-metric-row">
            <span class="k">02 · Binary footprint</span>
            <div>
              <div class="big">318<span>kb</span></div>
              <p>Zero runtime bloat. Compiles lean for desktop and web.</p>
            </div>
          </div>
          <div class="aw-metric-row">
            <span class="k">03 · Library scope</span>
            <div>
              <div class="big">${total}<span>ui</span></div>
              <p>Primitives, motion effects, overlays, and full blocks.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- ══════════════ 06 · 6-COLUMN PALETTE SPECTRUM ══════════════ -->
      <section class="aw-spectrum-sec">
        <div class="sec-kicker-row">
          <span><b>(05)</b> Palette Spectrum</span>
          <span>Click any column to re-theme site live</span>
        </div>

        <div class="spectrum">
          ${Object.entries(S.packs).map(([key, p], idx) => {
            const c = p.colors;
            const bg = key === "CrimsonNocturne" ? "#060607" : c.bg;
            const fg = p.dark ? "#f3f1ed" : "#141414";
            const acc = key === "CrimsonNocturne" ? "#e02424" : c.accent;
            return `<button class="sp-col ${key === pack ? "on" : ""}" data-pack="${key}" style="background:${bg};color:${fg}">
              <div style="display:flex;justify-content:space-between;align-items:center;width:100%">
                <span class="sp-idx">${String(idx + 1).padStart(2, "0")}</span>
                <span class="sp-active ${key === pack ? "" : "hidden"}">Active</span>
              </div>
              <div class="sp-accent-bar" style="background:${acc}"></div>
              <div>
                <div class="sp-name">${esc(p.label)}</div>
                <div class="sp-hex">${acc.toUpperCase()} · ${p.dark ? "DARK" : "LIGHT"}</div>
              </div>
            </button>`;
          }).join("")}
        </div>
      </section>
    `;
  }

  function startBloodCanvas(canvas) {
    if (!canvas || !canvas.getContext) return () => {};
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0, raf = 0, t = 0;
    const mouse = { x: 0.5, y: 0.45, tx: 0.5, ty: 0.45 };
    const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth || window.innerWidth;
      h = canvas.clientHeight || window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.tx = (e.clientX - rect.left) / Math.max(1, rect.width);
      mouse.ty = (e.clientY - rect.top) / Math.max(1, rect.height);
    };
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });

    const draw = () => {
      t += 0.008;
      mouse.x += (mouse.tx - mouse.x) * 0.055;
      mouse.y += (mouse.ty - mouse.y) * 0.055;

      const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#e02424";
      ctx.clearRect(0, 0, w, h);

      // Subtle molten arterial pulse orb (deep & sharp, never muddy pink)
      const cx = w * (0.5 + (mouse.x - 0.5) * 0.28);
      const cy = h * (0.48 + (mouse.y - 0.5) * 0.22);
      const rad = Math.min(w, h) * 0.46;
      const grad = ctx.createRadialGradient(cx, cy, rad * 0.05, cx, cy, rad);
      grad.addColorStop(0, hexAlpha(accent, 0.34));
      grad.addColorStop(0.45, hexAlpha(accent, 0.11));
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();

      // Concentric precision calibration rings
      const rings = 5;
      for (let i = 1; i <= rings; i++) {
        const rr = (Math.min(w, h) * 0.14 * i) + Math.sin(t * 2 + i * 0.9) * 14;
        ctx.strokeStyle = hexAlpha(accent, i === 2 ? 0.3 : 0.11);
        ctx.lineWidth = i === 2 ? 1.2 : 0.85;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(20, rr), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Arterial topographic pulse lines
      const lines = 7;
      for (let l = 0; l < lines; l++) {
        const baseY = h * (0.18 + l * 0.11);
        ctx.strokeStyle = hexAlpha(accent, l === 3 ? 0.24 : 0.08);
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 26) {
          const nx = x / Math.max(1, w);
          const pull = Math.exp(-Math.pow((nx - mouse.x) * 3.2, 2)) * 26 * (0.5 - mouse.y);
          const wave = Math.sin(nx * 5.2 + t * 2.2 + l * 0.7) * 14 + pull;
          if (x === 0) ctx.moveTo(x, baseY + wave);
          else ctx.lineTo(x, baseY + wave);
        }
        ctx.stroke();
      }

      if (!prefersReduced) raf = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }

  function hexAlpha(hex, a) {
    const h = hex.replace("#", "").trim();
    if (h.length !== 6) return `rgba(224,36,36,${a})`;
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${a})`;
  }

  const FEATURED_SHOWCASE = [
    { slug: "particle_scene", span: "fc-12", sub: "The whole particle world: five flocking shapes, spring physics, pointer fluid scatter, heartbeat embers and orbit rings live in one canvas." },
    { slug: "mechanical_keyboard", span: "fc-12", sub: "Interactive 75% sculpted mechanical keyboard with Classic/Crimson/Dolch/Scarlet keycaps, physical typing sync, and switch audio." },
    { slug: "collapsible_sidebar", span: "fc-6", sub: "Hover-to-expand navigation rail (60px to 300px) with pin toggle." },
    { slug: "calendar_grid", span: "fc-6", sub: "Glassmorphic horizontal date strip with gliding active pill and events." },
    { slug: "container_text_flip", span: "fc-5", sub: "Morphing pill container with timed and click-to-advance word flips." },
    { slug: "dither_grid", span: "fc-7", sub: "Real-time Bayer ordered dither canvas with Horizon, Glow, and Aurora modes." },
    { slug: "comet_card", span: "fc-5", sub: "3D spring-tilt card with radial glare and depth translation." },
    { slug: "glass_folder_cards", span: "fc-7", sub: "Frosted SVG folders with fan-out files and interactive file creation." },
    { slug: "draggable_card", span: "fc-12", sub: "Draggable Polaroid photo stack with inertia, bounds bounce, and 3D tilt." }
  ];

  function featuredMountHTML(slug) {
    const raw = (window.V04_DEMOS && window.V04_DEMOS[slug]) ? window.V04_DEMOS[slug].html() : demoHTML(slug);
    return `<div class="feat-mount" data-feat-mount="${slug}">${raw.replace(/\bid="d"/g, 'data-feat-root="1"')}</div>`;
  }

  function mountFeaturedDemos(container) {
    const cleanups = [];
    $$("[data-feat-mount]", container).forEach((holder) => {
      const slug = holder.dataset.featMount;
      const root = holder.querySelector("[data-feat-root]") || holder.firstElementChild;
      if (root && window.V04_DEMOS && window.V04_DEMOS[slug]) {
        const c = window.V04_DEMOS[slug].mount(root, () => {});
        if (typeof c === "function") cleanups.push(c);
      }
    });
    return () => cleanups.forEach((fn) => { try { fn(); } catch (_) {} });
  }

  function featuredPageHTML() {
    const totalCount = flatNames().length;
    return `
      <div class="crumb"><span>Components</span><span>/</span><span class="on">Featured</span></div>
      <h1 class="page">Featured components</h1>
      <p class="lead">${FEATURED_SHOWCASE.length} interactive components from the SerumUI library running live below. Pick any card to inspect its source, signature, and install command, or browse all ${totalCount} components from the sidebar.</p>
      <div class="badges">
        <span class="pill accent">${String(FEATURED_SHOWCASE.length).padStart(2, "0")} Featured</span>
        <span class="pill">${totalCount} Total</span>
        <span class="pill">${S.packs[pack].label} · ${S.packs[pack].dark ? "Dark" : "Light"}</span>
      </div>
      <div class="feat-docs-list">
        ${FEATURED_SHOWCASE.map((item, i) => {
          const c = S.components[item.slug];
          if (!c) return "";
          return `<section class="feat-docs-card" id="feat-${item.slug}">
            <div class="feat-docs-hd">
              <div>
                <div class="meta"><b>${String(i + 1).padStart(2, "0")}</b><span>${esc(c.category)}</span></div>
                <h3>${esc(c.title)}</h3>
              </div>
              <a href="#/components/${item.slug}">Docs &amp; source ↗</a>
            </div>
            <div class="feat-docs-body">${featuredMountHTML(item.slug)}</div>
            <div class="feat-docs-foot">
              <span>${esc(item.sub)}</span>
              <span class="mono faint" style="font-size:11px;white-space:nowrap">${esc(c.file)}</span>
            </div>
          </section>`;
        }).join("")}
      </div>`;
  }

  function bindHome(view) {
    const timers = [];
    const cleanups = [];

    // 1. Hero interactivity: cursor parallax, card tilt, auto spotlight, install copy, scroll cue
    const hero = $(".aw-hero", view);
    const arc = $("#heroArc", view);
    const reduceMotionHero = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    if (hero) {
      let heroRaf = 0, htx = 0, hty = 0;
      const applyHeroMove = () => {
        heroRaf = 0;
        hero.style.setProperty("--mx", htx.toFixed(3));
        hero.style.setProperty("--my", hty.toFixed(3));
        if (arc) {
          $$(".arc-card", arc).forEach((c, i) => {
            const depth = 1 - Math.abs(i - 2) * 0.3;
            c.style.setProperty("--px", (htx * 12 * depth).toFixed(2));
            c.style.setProperty("--py", (hty * 7 * depth).toFixed(2));
            if (c.matches(":hover")) {
              c.style.setProperty("--ry", (htx * 5.5).toFixed(2) + "deg");
              c.style.setProperty("--rx", (-hty * 5.5).toFixed(2) + "deg");
            }
          });
        }
      };
      const onHeroMove = (e) => {
        const r = hero.getBoundingClientRect();
        htx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
        hty = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
        if (!heroRaf) heroRaf = requestAnimationFrame(applyHeroMove);
      };
      const onHeroLeave = () => {
        htx = 0; hty = 0;
        if (arc) {
          $$(".arc-card", arc).forEach((c) => {
            c.style.setProperty("--px", "0");
            c.style.setProperty("--py", "0");
            c.style.setProperty("--rx", "0deg");
            c.style.setProperty("--ry", "0deg");
          });
        }
        if (!heroRaf) heroRaf = requestAnimationFrame(applyHeroMove);
      };
      hero.addEventListener("pointermove", onHeroMove);
      hero.addEventListener("pointerleave", onHeroLeave);
      cleanups.push(() => {
        hero.removeEventListener("pointermove", onHeroMove);
        hero.removeEventListener("pointerleave", onHeroLeave);
        if (heroRaf) cancelAnimationFrame(heroRaf);
      });
    }

    if (arc) {
      const cards = $$(".arc-card", arc);
      let activeIdx = Math.max(0, cards.findIndex((c) => c.classList.contains("is-active")));
      let paused = false, arcTimer = null;
      const setActive = (i) => {
        activeIdx = (i + cards.length) % cards.length;
        cards.forEach((c, j) => c.classList.toggle("is-active", j === activeIdx));
      };
      cards.forEach((c) => {
        c.addEventListener("pointerenter", () => { arc.classList.add("has-hover"); paused = true; });
        c.addEventListener("pointerleave", () => {
          arc.classList.remove("has-hover");
          paused = false;
          c.style.setProperty("--rx", "0deg");
          c.style.setProperty("--ry", "0deg");
        });
        c.addEventListener("focus", () => { arc.classList.add("has-hover"); paused = true; });
        c.addEventListener("blur", () => { arc.classList.remove("has-hover"); paused = false; });
      });
      if (!reduceMotionHero) {
        arcTimer = setInterval(() => { if (!paused) setActive(activeIdx + 1); }, 4200);
      }
      cleanups.push(() => { if (arcTimer) clearInterval(arcTimer); });
    }

    const heroScroll = $("#heroScroll", view);
    if (heroScroll) {
      const onHeroScroll = () => {
        const target = $("#featuredSection", view);
        if (target) target.scrollIntoView({ behavior: reduceMotionHero ? "auto" : "smooth", block: "start" });
      };
      heroScroll.addEventListener("click", onHeroScroll);
      cleanups.push(() => heroScroll.removeEventListener("click", onHeroScroll));
    }

    // Scroll percentage readout
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.round(Math.min(1, Math.max(0, window.scrollY / max)) * 100);
      const el = $("#scrollPct");
      if (el) el.textContent = String(p).padStart(2, "0") + "%";
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    cleanups.push(() => window.removeEventListener("scroll", onScroll));
    onScroll();

    // 3. Interactive Specimen Artboard
    let spTimer = null;
    const bindSpecimenInner = () => {
      if (spTimer) { clearInterval(spTimer); spTimer = null; }
      const btn = $("#abInteractiveBtn");
      const out = $("#abOut");
      if (btn) {
        btn.addEventListener("click", () => { if (out) out.textContent = `Emitted → ${spComp === "liquid_button" ? "Msg.Deploy" : "Msg.Publish"}`; });
        btn.addEventListener("pointermove", (e) => {
          const r = btn.getBoundingClientRect();
          btn.style.setProperty("--bx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
        });
      }
      const knob = $("#abSlideKnob"), track = $("#abSlide"), fill = $("#abSlideFill"), lbl = $("#abSlideLbl");
      if (knob && track) {
        let dragging = false, prog = 0;
        const setP = (v) => {
          prog = Math.max(0, Math.min(1, v));
          knob.style.left = `calc(4px + ${prog} * (100% - 54px))`;
          fill.style.width = (prog * 100) + "%";
          lbl.style.opacity = String(0.65 * (1 - prog));
        };
        knob.addEventListener("pointerdown", (e) => { dragging = true; knob.setPointerCapture(e.pointerId); });
        knob.addEventListener("pointermove", (e) => {
          if (!dragging) return;
          const r = track.getBoundingClientRect();
          setP((e.clientX - r.left - 25) / Math.max(1, r.width - 54));
        });
        knob.addEventListener("pointerup", () => {
          dragging = false;
          if (prog >= 0.86 && out) out.textContent = "Emitted → Msg.Publish ✓";
          setP(0);
        });
        setP(0);
      }
      const eq = $("#abEq");
      if (eq && spMotion) {
        let tick = 0;
        spTimer = setInterval(() => {
          tick++;
          $$("i", eq).forEach((b, i) => {
            const h = 0.22 + 0.78 * (0.5 + 0.5 * Math.sin(tick * 0.6 + i * 1.15));
            b.style.height = Math.round(h * 64) + "px";
          });
        }, 230);
      }
      const gl = $("#abGlitch");
      if (gl) {
        const text = "BLOOD NATIVE UI", glyphs = "#/\\|+*=01";
        let hover = false, tick = 0;
        const draw = () => {
          const pos = tick % text.length;
          gl.innerHTML = text.split("").map((ch, i) => {
            const dist = Math.min(Math.abs(i - pos), text.length - Math.abs(i - pos));
            const on = (hover || spMotion) && dist <= 1;
            return on && (hover || tick % 3 === 0) ? `<span class="g-on">${glyphs[(tick * 3 + i * 7) % glyphs.length]}</span>` : ch;
          }).join("");
          tick++;
        };
        draw();
        spTimer = setInterval(draw, 110);
        gl.addEventListener("pointerenter", () => { hover = true; });
        gl.addEventListener("pointerleave", () => { hover = false; });
      }
    };

    const updateSpecimen = () => {
      const inner = $("#abStageInner");
      const codeEl = $("#abCodeText");
      const wm = $("#abWatermark");
      const mn = $("#abMetaName");
      const mp = $("#abMetaPack");
      const dim = $("#abDimBadge");
      const link = $("#abFullLink");
      const ab = $("#artboard");
      if (ab) ab.classList.toggle("dark-mode", spDarkBoard);
      if (inner) inner.innerHTML = specimenStageHTML();
      const bl = $("#abBottomLink"); if (bl) bl.href = `#/components/${spComp}`;
      if (wm) wm.textContent = spComp.replace(/_/g, " ");
      if (mn) mn.textContent = `SERUMUI / ${spComp.toUpperCase()}`;
      if (mp) mp.textContent = S.packs[pack].label;
      if (dim) dim.textContent = `${spVariant} · R${spRadius}`;
      if (link) link.href = `#/components/${spComp}`;
      bindSpecimenInner();
    };
    window.__serumUpdateSpecimen = updateSpecimen;
    cleanups.push(() => { if (spTimer) clearInterval(spTimer); delete window.__serumUpdateSpecimen; });

    $$("#insComp button", view).forEach((b) => b.addEventListener("click", () => {
      spComp = b.dataset.comp;
      $$("#insComp button", view).forEach((x) => x.classList.toggle("on", x === b));
      updateSpecimen();
    }));
    $$("#insVar button", view).forEach((b) => b.addEventListener("click", () => {
      spVariant = b.dataset.var;
      $$("#insVar button", view).forEach((x) => x.classList.toggle("on", x === b));
      updateSpecimen();
    }));
    $("#insRad", view)?.addEventListener("input", (e) => {
      spRadius = +e.target.value;
      const lbl = $("#insRadVal");
      if (lbl) lbl.textContent = spRadius + "px";
      updateSpecimen();
    });
    $("#insMotionBtn", view)?.addEventListener("click", (e) => {
      spMotion = !spMotion;
      e.target.classList.toggle("on", spMotion);
      e.target.textContent = `Motion: ${spMotion ? "On" : "Off"}`;
      updateSpecimen();
    });
    $("#insBoardBtn", view)?.addEventListener("click", (e) => {
      spDarkBoard = !spDarkBoard;
      e.target.classList.toggle("on", spDarkBoard);
      e.target.textContent = spDarkBoard ? "Dark" : "Stone";
      updateSpecimen();
    });
    $("#abCopyCode", view)?.addEventListener("click", (e) => toastCopy(e.currentTarget, specimenCode()));
    bindSpecimenInner();

    // 4. Selected Index Ledger + Floating Live Preview Plate
    const plate = $("#hoverPlate");
    let px = 0, py = 0, tx = 0, ty = 0, pRaf = 0;
    const stepPlate = () => {
      px += (tx - px) * 0.16;
      py += (ty - py) * 0.16;
      if (plate) {
        plate.style.left = px + "px";
        plate.style.top = py + "px";
      }
      pRaf = requestAnimationFrame(stepPlate);
    };
    pRaf = requestAnimationFrame(stepPlate);
    cleanups.push(() => cancelAnimationFrame(pRaf));

    const bindLedgerHover = () => {
      const list = $("#ledgerList");
      if (!list || !plate) return;
      $$(".ledger-row", list).forEach((row) => {
        row.addEventListener("pointerenter", (e) => {
          const slug = row.dataset.slug;
          const c = S.components[slug];
          if (!c) return;
          tx = Math.min(window.innerWidth - 180, Math.max(180, e.clientX));
          ty = Math.min(window.innerHeight - 160, Math.max(140, e.clientY));
          px = tx; py = ty;
          $("#hpCat").textContent = c.category;
          $("#hpFit").textContent = c.fit === "D" ? "Direct" : "Adaptable";
          $("#hpStage").innerHTML = hoverPlateContent(slug);
          $("#hpDesc").textContent = c.description.slice(0, 100);
          plate.classList.add("on");
        });
        row.addEventListener("pointermove", (e) => {
          tx = Math.min(window.innerWidth - 170, Math.max(170, e.clientX + 18));
          ty = Math.min(window.innerHeight - 150, Math.max(130, e.clientY - 24));
        });
      });
      list.addEventListener("pointerleave", () => plate.classList.remove("on"));
    };
    bindLedgerHover();

    const redrawLedger = () => {
      const list = $("#ledgerList");
      if (list) list.innerHTML = ledgerRowsHTML();
      bindLedgerHover();
    };
    $("#ledgerSearch", view)?.addEventListener("input", (e) => {
      ledgerQuery = e.target.value;
      redrawLedger();
    });
    $$("#ledgerMode button", view).forEach((b) => b.addEventListener("click", () => {
      ledgerMode = b.dataset.mode;
      $$("#ledgerMode button", view).forEach((x) => x.classList.toggle("on", x === b));
      redrawLedger();
    }));

    // 5. Visual Craft Triptych (Tilt Card + Orbital Dial + Reactive Dither Matrix)
    const tilt = $("#crTilt");
    if (tilt) {
      tilt.addEventListener("pointermove", (e) => {
        const r = tilt.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        const rx = (0.5 - y) * 18;
        const ry = (x - 0.5) * 18;
        tilt.style.transform = `perspective(700px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) scale(1.02)`;
        tilt.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
        tilt.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
      });
      tilt.addEventListener("pointerleave", () => { tilt.style.transform = ""; });
    }

    const dial = $("#crDial");
    if (dial) {
      const core = $("#crDialCore");
      $$(".cr-node", dial).forEach((node) => {
        node.addEventListener("click", () => {
          $$(".cr-node", dial).forEach((n) => n.classList.toggle("on", n === node));
          if (core) core.textContent = node.dataset.lbl || "UI";
        });
      });
    }

    const dither = $("#crDither");
    if (dither) {
      const cols = 9, totalCells = cols * cols;
      dither.innerHTML = Array.from({ length: totalCells }, () => "<i></i>").join("");
      const cells = $$("i", dither);
      // Seed subtle wave pattern
      cells.forEach((cell, i) => {
        const r = Math.floor(i / cols), c = i % cols;
        if ((r + c) % 4 === 0) cell.classList.add("warm");
        if (Math.abs(r - 4) + Math.abs(c - 4) <= 1) cell.classList.add("hot");
      });
      dither.addEventListener("pointermove", (e) => {
        const rect = dither.getBoundingClientRect();
        const mc = Math.floor(((e.clientX - rect.left) / rect.width) * cols);
        const mr = Math.floor(((e.clientY - rect.top) / rect.height) * cols);
        cells.forEach((cell, i) => {
          const r = Math.floor(i / cols), c = i % cols;
          const d = Math.hypot(r - mr, c - mc);
          cell.classList.toggle("hot", d < 1.35);
          cell.classList.toggle("warm", d >= 1.35 && d < 2.8);
        });
      });
    }

    // 6. Mount actual V04_DEMOS inside Featured Components Section
    cleanups.push(mountFeaturedDemos(view));

    homeCleanup = () => {
      timers.forEach((t) => clearInterval(t));
      cleanups.forEach((fn) => fn());
    };
  }

  /* ─────────────────────────── DOCS SIDEBAR ─────────────────────────── */
  function navHTML() {
    let h = `<div class="side-filter"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="sideFilter" placeholder="Filter components" value="${esc(filter)}"></div>`;
    const f = filter.toLowerCase();
    if (!f || "particle hero template".includes(f)) {
      h += `<div class="nav-group"><div class="nav-title">Templates <span>1</span></div><button class="nav-item" data-h="#/templates">Particle Hero<span class="tag">T</span></button></div>`;
    }
    const docs = Object.entries(S.docs).filter(([, d]) => !f || d.title.toLowerCase().includes(f));
    if (docs.length) {
      h += `<div class="nav-group"><div class="nav-title">Getting started <span>${docs.length}</span></div>`;
      docs.forEach(([id, d]) => h += `<button class="nav-item" data-h="#/docs/${id}">${d.title}</button>`);
      h += `</div>`;
    }
    const featItems = FEATURED_SHOWCASE.map((x) => x.slug).filter((slug) => {
      if (!f) return true;
      const c = S.components[slug];
      return c && (c.title + " " + c.category + " " + c.description + " featured").toLowerCase().includes(f);
    });
    if (featItems.length || !f) {
      h += `<div class="nav-group"><div class="nav-title"><button class="nav-title-link" data-h="#/components/featured" type="button"><span>Featured</span><span>${featItems.length}</span></button></div>`;
      if (!f || "overview featured".includes(f)) h += `<button class="nav-item" data-h="#/components/featured">Featured overview<span class="tag">★</span></button>`;
      featItems.forEach((slug) => {
        const c = S.components[slug];
        h += `<button class="nav-item" data-h="#/components/${slug}">${c.title}<span class="tag">${c.fit}</span></button>`;
      });
      h += `</div>`;
    }
    [...S.categories, ...S.web].forEach((cat) => {
      const items = cat.items.filter((slug) => {
        if (!f) return true;
        const c = S.components[slug];
        return (c.title + " " + c.category + " " + c.description).toLowerCase().includes(f);
      });
      if (!items.length) return;
      h += `<div class="nav-group"><div class="nav-title">${cat.label} <span>${items.length}</span></div>`;
      items.forEach((slug) => {
        const c = S.components[slug];
        h += `<button class="nav-item" data-h="#/components/${slug}">${c.title}<span class="tag">${c.fit}</span></button>`;
      });
      h += `</div>`;
    });
    if (!h.includes("nav-item")) h += `<div style="padding:12px;color:var(--faint);font-size:12px">No matches.</div>`;
    return h;
  }

  /* ─────────────────────────── COMPONENT DEMOS ─────────────────────────── */
  function demoHTML(slug) {
    if (window.V04_DEMOS && window.V04_DEMOS[slug]) return window.V04_DEMOS[slug].html();
    switch (slug) {
      case "button": return `<div class="stage-inner" id="d"><div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button class="btn primary" data-a=".Save">Primary</button><button class="btn secondary" data-a=".Cancel">Secondary</button><button class="btn ghost" data-a=".Skip">Ghost</button><button class="btn danger" data-a=".Delete">Danger</button></div><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center"><button class="btn primary sm" data-a=".Small">Small</button><button class="btn primary" data-a=".Medium">Medium</button><button class="btn primary lg" data-a=".Large">Large</button><button class="btn secondary" disabled>Disabled</button></div><div class="mono faint" style="font-size:11px" data-out>Click a button to see its message</div></div>`;
      case "shimmer_button": return `<div class="stage-inner" id="d"><button class="btn primary lg shimmer" id="shimBtn">Deploy to Blood ↗</button><button class="btn secondary sm" id="shimToggle">Sweep: on</button><div class="mono faint" style="font-size:11px" data-out>Click to emit .Deploy</div></div>`;
      case "confirm_button": return `<div class="stage-inner" id="d"><button class="btn danger" id="confBtn">Delete project</button><button class="btn ghost sm" id="confReset">Reset</button><div class="mono faint" style="font-size:11px" data-out>First click arms · second click confirms</div></div>`;
      case "icon_button": return `<div class="stage-inner" id="d"><div style="display:flex;gap:8px"><button class="btn secondary" style="width:36px;padding:0" data-a=".Add">+</button><button class="btn secondary" style="width:36px;padding:0" data-a=".Command">⌘</button><button class="btn secondary" style="width:36px;padding:0" data-a=".More">···</button><button class="btn primary" style="width:36px;padding:0" data-a=".Play">▶</button></div><div class="mono faint" style="font-size:11px" data-out>Accessible label + compact metrics</div></div>`;
      case "badge": return `<div class="stage-inner" id="d"><div style="display:flex;gap:9px;flex-wrap:wrap;justify-content:center"><span class="badge">Accent</span><span class="badge neutral">Neutral</span><span class="badge ok">Ok</span><span class="badge warn">Warn</span><span class="badge danger">Danger</span><span class="badge link">Link</span></div></div>`;
      case "status_dot": return `<div class="stage-inner" id="d"><div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><span class="status-pill"><i class="dot" style="background:var(--ok)"></i>Index ready</span><span class="status-pill"><i class="dot" style="background:var(--accent)"></i>Syncing</span><span class="status-pill"><i class="dot" style="background:var(--warn)"></i>Degraded</span><span class="status-pill"><i class="dot" style="background:var(--danger)"></i>Offline</span></div></div>`;
      case "kbd": return `<div class="stage-inner" id="d"><div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;justify-content:center"><span class="muted" style="font-size:12.5px">Open command</span><kbd>⌘</kbd><kbd>K</kbd><span class="muted" style="font-size:12.5px">Dismiss</span><kbd>Esc</kbd><kbd>↵</kbd></div></div>`;
      case "ruler": return `<div class="stage-inner" id="d" style="max-width:520px"><div id="rBox" style="width:100%">${rulerHTML(0.64, 24)}</div><div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;justify-content:center"><label class="muted" style="font-size:12px">Progress <input type="range" id="rProg" min="0" max="100" value="64" style="width:180px;accent-color:var(--accent)"></label><label class="muted" style="font-size:12px">Ticks <select id="rTicks" style="background:var(--bg);border:1px solid var(--border);border-radius:5px;padding:3px 6px"><option>12</option><option selected>24</option><option>48</option></select></label></div></div>`;
      case "equaliser": return `<div class="stage-inner" id="d"><div class="eq" id="eqBars">${[0.35, 0.85, 0.55, 1, 0.45].map((v) => `<i style="height:${Math.round(v * 32)}px"></i>`).join("")}</div><button class="btn secondary sm" id="eqToggle">Pause signal</button></div>`;
      case "progress_bar": return `<div class="stage-inner" id="d" style="max-width:420px"><div style="width:100%;display:flex;justify-content:space-between;font-size:12px"><span class="muted" id="pLabel">Indexing files</span><span class="mono" id="pPct">64%</span></div><div class="progress" style="width:100%"><div class="fill" id="pFill" style="width:64%"></div></div><input type="range" id="pRange" min="0" max="100" value="64" style="width:100%;accent-color:var(--accent)"></div>`;
      case "skeleton": return `<div class="stage-inner" id="d" style="max-width:380px"><div class="card" style="width:100%;background:var(--bg)"><div class="skeleton" style="width:45%;height:13px"></div><div class="skeleton" style="width:100%;margin-top:12px;height:9px"></div><div class="skeleton" style="width:82%;margin-top:8px;height:9px"></div><div style="display:flex;gap:8px;margin-top:16px"><div class="skeleton" style="width:74px;height:24px"></div><div class="skeleton" style="width:74px;height:24px"></div></div></div><button class="btn secondary sm" id="skToggle">Toggle loaded</button></div>`;
      case "card": return `<div class="stage-inner" id="d" style="max-width:420px"><div class="card" style="width:100%"><div class="k" style="color:var(--muted);font-size:11px">SERUM CARD</div><h3 style="font-size:16px;margin-top:3px">Index status</h3><p class="muted" style="font-size:12px;margin:0 0 14px">All workspaces healthy · last run 2 min ago</p><div class="statcard" style="min-width:0"><div class="lbl">Indexed files</div><div class="val">48,291</div></div></div></div>`;
      case "tabs": return `<div class="stage-inner" id="d"><div class="seg" id="tabSeg"><button class="on" data-i="0">Primitives</button><button data-i="1">Composites</button><button data-i="2">Data</button></div><div class="card" style="width:100%;max-width:360px;text-align:center;min-height:66px;display:grid;place-items:center" id="tabBody"><span class="muted" style="font-size:12.5px">12 primitives · Button, Badge, Card, Kbd…</span></div></div>`;
      case "stepper": return `<div class="stage-inner" id="d"><div class="stepper" id="stepBox"></div><button class="btn secondary sm" id="stepNext">Advance step</button></div>`;
      case "command_palette": return `<div class="stage-inner" id="d" style="max-width:440px"><div class="search-box"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="cpQuery" placeholder="Search components…"><kbd>Esc</kbd></div><div class="cmd-list" id="cpList"></div><div class="mono faint" style="font-size:11px" data-out>Pick a result or clear to close</div></div>`;
      case "toast": return `<div class="stage-inner" id="d"><div class="toast-demo" id="toastBox"><i class="dot" style="background:var(--ok)"></i><div><div style="font-size:13px;font-weight:500">Component copied</div><div class="muted" style="font-size:11.5px">src/components/button.blood</div></div><button class="btn secondary sm" id="toastUndo" style="margin-left:auto">Undo</button></div><button class="btn secondary sm" id="toastTrigger">Trigger toast</button><div class="mono faint" style="font-size:11px" data-out>Action emitted: .Undo</div></div>`;
      case "sheet": return `<div class="stage-inner" id="d" style="max-width:480px"><button class="btn primary" id="sheetOpen">Open sheet</button><div class="sheet-demo hidden" id="sheetPanel"><div class="hd"><b style="font-size:14px">Component documentation</b><button class="btn ghost sm" id="sheetClose">✕</button></div><p>Sheet renders as an overlay with a click-to-dismiss scrim and a closure-drawn body. In Blood, <span class="mono">Style.overlay: true</span> lifts it above the scene.</p><div style="display:flex;gap:8px;margin-top:14px"><span class="badge accent">A · Adaptable</span><span class="badge neutral">src/components/sheet.blood</span></div></div></div>`;
      case "plain_grid": return `<div class="stage-inner grid-showcase" id="d"><div class="plain-grid-demo"><div class="grid-demo-head"><div><span class="grid-eyebrow">PlainGrid / selection</span><h3>Component index</h3><p>A compact, caller-owned row primitive.</p></div><span class="grid-live"><i></i>4 rows</span></div><div class="plain-grid-table"><table class="tbl" id="dt"><thead><tr><th>Component</th><th>Origin</th><th>Fit</th></tr></thead><tbody></tbody></table></div><div class="grid-demo-foot"><span class="mono faint" data-out>Selected row: 0 · Button</span><span class="mono faint">Click a row to select</span></div></div></div>`;
      case "data_grid": return window.DATA_GRID_DEMOS
        ? `<div class="stage-inner" id="d">${window.DATA_GRID_DEMOS.html()}</div>`
        : `<div class="stage-inner" id="d"><div class="pill">DataGrid examples unavailable</div></div>`;
      case "stat_card": return `<div class="stage-inner" id="d" style="max-width:680px"><div class="grid3" style="width:100%"><div class="statcard"><div class="lbl">Active installs</div><div class="val">1,284</div><span class="badge ok" style="margin-top:8px">+12.4%</span></div><div class="statcard"><div class="lbl">Median render</div><div class="val">0.42 ms</div><span class="badge ok" style="margin-top:8px">-8.1%</span></div><div class="statcard"><div class="lbl">Binary size</div><div class="val">318 KB</div><span class="badge danger" style="margin-top:8px">+2.3%</span></div></div></div>`;
      case "sparkline": return `<div class="stage-inner" id="d"><div class="spark" id="spBars"></div><button class="btn secondary sm" id="spGen">Regenerate series</button></div>`;
      case "magnetic_button": return `<div class="stage-inner" id="d"><button class="btn primary lg mag" id="magBtn"><span>Get started</span><span class="mag-arrow">↗</span></button><div class="mono faint" style="font-size:11px" data-out>Hover for magnetic pull · click to emit .Start</div></div>`;
      case "spotlight_card": return `<div class="stage-inner" id="d" style="max-width:420px"><div class="spot-card" id="spotCard" style="width:100%"><div class="spot-glow"></div><div style="position:relative"><div class="k">SERUM SPOTLIGHT</div><h3 style="font-size:16px;margin-top:4px">Illuminate what matters</h3><p class="muted" style="font-size:12.5px;margin:6px 0 14px">A layered accent wash follows the pointer while the border shifts toward Blood red.</p><span class="badge accent">Lit · fade-enter</span></div></div></div>`;
      case "floating_dock": return `<div class="stage-inner" id="d"><div class="dock" id="dock"></div><div class="mono faint" style="font-size:11px" data-out>Hover to magnify · click to select</div></div>`;
      case "spotlight_navbar": return `<div class="stage-inner" id="d" style="max-width:560px"><div class="spotnav" id="spotNav"></div><div class="mono faint" style="font-size:11px" data-out>Active plate slides with an animated underline</div></div>`;
      case "marquee": return `<div class="stage-inner" id="d" style="max-width:620px"><div class="marquee"><div class="marquee-track" id="mqTrack"></div></div><div class="mono faint" style="font-size:11px">Phase-driven offset · pause on hover</div></div>`;
      case "number_ticker": return `<div class="stage-inner" id="d"><div class="ticker"><div class="lbl">ACTIVE INSTALLS</div><div class="num mono" id="tkNum">0</div><div class="bar"></div></div><button class="btn secondary sm" id="tkReplay">Replay count-up</button></div>`;
      case "flip_words": return `<div class="stage-inner" id="d" style="gap:18px"><div class="flip"><span class="muted">Built for</span> <span class="word" id="fwWord">Blood</span><span class="caret"></span></div><div class="mono faint" style="font-size:11px">fade-enter word rotation · every 1.5s</div></div>`;
      case "code_block": return `<div class="stage-inner" id="d" style="max-width:520px"><div class="codeblk"><div class="codeblk-hd"><span class="pill accent">blood</span><span class="grow" style="flex:1"></span><button class="copy-btn" id="cbCopy">Copy</button></div><pre id="cbCode"></pre></div></div>`;
      case "glow_border": return `<div class="stage-inner" id="d" style="max-width:440px"><div class="glow-card" id="glowCard"><div class="glow-sweep"></div><div class="k">GLOW BORDER</div><h3 style="font-size:16px;margin-top:4px">Animated top light sweep</h3><p class="muted" style="font-size:12.5px;margin:6px 0 0">Hairline accent border with a bounded animated capsule, no shader required.</p></div></div>`;
      case "kinetic_loader": return `<div class="stage-inner" id="d"><div class="kinetic" id="kin"><i></i><i></i><i></i></div><div class="mono faint" style="font-size:12px" id="kinLabel">Compiling Blood · 0</div></div>`;
      case "animated_accordion": return `<div class="stage-inner" id="d" style="max-width:500px"><div class="acc" id="acc"></div></div>`;
      case "switch_toggle": return `<div class="stage-inner" id="d"><div style="display:flex;flex-direction:column;gap:16px;align-items:center"><label class="sw-row"><span class="muted" style="font-size:13px">Semantic index</span><button class="sw on" id="sw1" aria-label="Semantic index"><i></i></button></label><label class="sw-row"><span class="muted" style="font-size:13px">Auto-update</span><button class="sw" id="sw2" aria-label="Auto-update"><i></i></button></label><div class="mono faint" style="font-size:11px" data-out>Spring knob translation · animate: true</div></div></div>`;
      case "ai_composer": return `<div class="stage-inner" id="d" style="max-width:500px"><div class="composer"><input id="aiInput" placeholder="Ask your workspace…"><div class="composer-foot"><span class="pill accent">✦ serum-mini</span><span class="grow" style="flex:1"></span><button class="btn primary sm" id="aiSend" disabled>Send ↵</button></div></div><div class="mono faint" style="font-size:11px" data-out>Type to enable the ready-gated send action</div></div>`;
      case "file_tree": return `<div class="stage-inner" id="d" style="max-width:480px"><div class="ftree" id="ftree"></div><div class="mono faint" style="font-size:11px" data-out>Select a path</div></div>`;
      case "liquid_button": return `<div class="stage-inner" id="d"><button class="btn primary lg liquid" id="liqBtn"><span class="blob"></span><span>Create something</span></button><div class="mono faint" style="font-size:11px" data-out>Organic ink displacement · click to emit .Create</div></div>`;
      case "ascii_glitch_ripple": return `<div class="stage-inner" id="d" style="max-width:620px"><div class="glitch mono" id="glitchText"></div><div class="mono faint" style="font-size:11px">Hover to trigger the character-scramble wave</div></div>`;
      case "highlight_grid": return `<div class="stage-inner" id="d" style="max-width:520px"><div class="hgrid" id="hgrid"></div><div class="mono faint" style="font-size:11px" data-out>Highlight plate glides behind the active cell</div></div>`;
      case "animated_beam": return `<div class="stage-inner" id="d" style="max-width:560px"><div class="beam"><span class="pill">Source</span><div class="beam-track"><div class="beam-dot" id="beamDot"></div></div><span class="pill accent">Indexed</span></div><div class="mono faint" style="font-size:11px">Traveling crimson light · phase 0 → 1</div></div>`;
      case "typing_animation": return `<div class="stage-inner" id="d" style="max-width:520px"><div class="typing mono" id="typingText"></div><button class="btn secondary sm" id="typingReplay">Replay</button></div>`;
      case "animated_list": return `<div class="stage-inner" id="d" style="max-width:460px"><div class="alist" id="alist"></div><button class="btn secondary sm" id="alistAdd">Reveal next</button></div>`;
      case "sparkles_text": return `<div class="stage-inner" id="d"><div class="sparkle-txt" id="spk"><span class="s1">✦</span> Serum v0.3 <span class="s2">✦</span> Native motion <span class="s3">✦</span></div><div class="mono faint" style="font-size:11px">Three orbiting accent sparkles</div></div>`;
      case "slide_to_confirm": return `<div class="stage-inner" id="d"><div class="slide" id="slideTrack"><div class="slide-fill" id="slideFill"></div><span class="slide-label" id="slideLabel">Slide to publish</span><button class="slide-knob" id="slideKnob">›</button></div><div class="mono faint" style="font-size:11px" data-out>Drag the knob to the right to confirm</div></div>`;
      case "bento_grid": return `<div class="stage-inner" id="d" style="max-width:560px"><div class="bento" id="bento"></div><div class="mono faint" style="font-size:11px" data-out>Accented cells carry the spotlight wash</div></div>`;
      case "hover_reveal_list": return `<div class="stage-inner" id="d" style="max-width:580px"><div class="hrev" id="hrev"></div><div class="mono faint" style="font-size:11px" data-out>Select a row to update the preview</div></div>`;
      case "toast_stack": return `<div class="stage-inner" id="d" style="max-width:420px"><div class="tstack" id="tstack"></div><div class="mono faint" style="font-size:11px">Depth scale 1.0 / 0.96 / 0.92</div></div>`;
      case "pulse_rings": return `<div class="stage-inner" id="d"><div class="prings" id="prings"><i></i><i></i><i></i><b></b></div><div class="mono faint" style="font-size:11px">3-phase concentric expansion</div></div>`;
      case "tilt_card": return `<div class="stage-inner" id="d" style="max-width:380px"><div class="tiltc" id="tiltC"><div class="glare"></div><div class="k">NATIVE DEPTH</div><h3 style="font-size:16px;margin-top:4px">Tilt card</h3><p class="muted" style="font-size:12px;margin:6px 0 0">Layered plate + glare · no CSS 3D in Blood</p></div></div>`;
      case "ascii_art": return `<div class="stage-inner" id="d" style="max-width:560px"><pre class="ascii" id="ascii"></pre></div>`;
      case "cards_block": return `<div class="stage-inner" id="d" style="max-width:660px"><div class="cblock" id="cblock"></div></div>`;
      case "text_hover_effect": return `<div class="stage-inner" id="d" style="gap:18px"><div class="thov mono" id="thov"></div><div class="mono faint" style="font-size:11px">Move cursor across the letters</div></div>`;
      case "comet_card": return `<div class="stage-inner" id="d" style="max-width:420px"><div class="cometc" id="cometC"><i></i><i></i><i></i><div class="k">SERUM · COMET CARD</div><h3 style="font-size:16px;margin-top:4px">Signal in motion</h3><p class="muted" style="font-size:12px;margin:6px 0 0">Animated crimson streaks across a surface</p></div></div>`;
      case "container_text_flip": return `<div class="stage-inner" id="d"><div class="cflip" id="cflip"><span id="cfText">Blood native</span></div><button class="btn secondary sm" id="cfBtn">Flip container</button></div>`;
      case "draggable_card": return `<div class="stage-inner" id="d"><div class="dragframe" id="dragFrame"><div class="dragcard" id="dragCard"><span>⠿</span> Drag me</div></div><div class="mono faint" style="font-size:11px" data-out>dx 0 · dy 0</div></div>`;
      case "footer_four_grids": return `<div class="stage-inner flat" id="d" style="max-width:680px"><div class="f4" id="f4"></div></div>`;
      case "backlight": return `<div class="stage-inner" id="d"><div class="backlight" id="bl"><i></i><i></i><i></i><span>BLOOD NATIVE</span></div><button class="btn secondary sm" id="blBtn">Cycle intensity</button></div>`;
      case "dither_grid": return `<div class="stage-inner" id="d"><div class="dither" id="dither"></div><div class="mono faint" style="font-size:11px">4×4 Bayer pattern · no GLSL</div></div>`;
      case "particle_field": return `<div class="stage-inner" id="d"><div class="pfield" id="pfield"></div><div class="mono faint" style="font-size:11px">36 depth-layered particles</div></div>`;
      case "magic_card": return `<div class="stage-inner" id="d" style="max-width:400px"><div class="mcard" id="mcard"><i id="mBeam"></i><div class="k">MAGIC CARD</div><h3 style="font-size:16px;margin-top:4px">Border-follow glow</h3><p class="muted" style="font-size:12px;margin:6px 0 0">Move pointer to guide the crimson capsule around the perimeter.</p></div></div>`;
      case "glass_folder_cards": return `<div class="stage-inner" id="d" style="max-width:520px"><div class="gfcards" id="gfcards"></div><div class="mono faint" style="font-size:11px" data-out>Select a folder tab</div></div>`;
      case "collapsible_sidebar": return `<div class="stage-inner flat" id="d" style="max-width:560px"><div class="cside" id="cside"></div></div>`;
      case "widget_grid": return `<div class="stage-inner" id="d" style="max-width:480px"><div class="wgrid" id="wgrid"></div><div class="mono faint" style="font-size:11px">Drag the highlighted tile</div></div>`;
      case "calendar_grid": return `<div class="stage-inner" id="d" style="max-width:380px"><div class="cal" id="cal"></div></div>`;
      case "folder_stack": return `<div class="stage-inner" id="d" style="max-width:480px"><div class="fstack" id="fstack"></div><div class="mono faint" style="font-size:11px" data-out>Select a folder tab</div></div>`;
      case "border_beam": return `<div class="stage-inner" id="d" style="max-width:420px"><div class="bbeam" id="bbeam"><i></i><div class="k">BORDER BEAM</div><h3 style="font-size:16px;margin-top:4px">Perimeter light travel</h3><p class="muted" style="font-size:12px;margin:6px 0 0">One capsule walks all four edges by phase.</p></div></div>`;
      case "circle_menu": return `<div class="stage-inner" id="d"><div class="cmenu" id="cmenu"></div><div class="mono faint" style="font-size:11px" data-out>Select a satellite action</div></div>`;
      case "terminal_window": return `<div class="stage-inner" id="d" style="max-width:500px"><div class="term"><div class="term-hd"><i></i><i></i><i></i><span>serum — blood</span></div><pre id="termBody"></pre></div></div>`;
      case "code_diff": return `<div class="stage-inner" id="d" style="max-width:520px"><div class="diff" id="diff"></div></div>`;
      case "empty_state": return `<div class="stage-inner" id="d" style="max-width:420px"><div class="estate"><div class="glyph">◌</div><h3 style="font-size:15px;margin-top:6px">No projects yet</h3><p class="muted" style="font-size:12px;margin:6px 0 14px">Create your first workspace to start indexing.</p><button class="btn primary sm" id="esAction">New project</button></div><div class="mono faint" style="font-size:11px" data-out>Ready</div></div>`;
      case "text_editor": return `<div class="stage-inner" id="d" style="max-width:600px"><div style="background:var(--bg);border:var(--bw) solid var(--border);border-radius:10px;overflow:hidden"><div style="display:flex;align-items:center;gap:8px;padding:8px 12px;background:var(--surface);border-bottom:var(--bw) solid var(--border)"><span style="font-size:12px;font-weight:500">notes.blood</span><span style="flex:1"></span><button class="copy-btn" id="teMono">Mono</button><button class="copy-btn" id="teRo">Read-only</button></div><textarea id="teInput" rows="7" style="width:100%;box-sizing:border-box;background:var(--bg);color:var(--text);border:0;outline:none;resize:vertical;padding:12px;font:13px/1.5 'JetBrains Mono',monospace">namespace app\n\n// Backed by ui.SharedDocument in Blood v0.0.28\n// Try typing or toggling Mono / Read-only above.\nlet greeting = "Hello, SerumUI"</textarea><div style="display:flex;gap:14px;padding:6px 12px;background:var(--surface);border-top:var(--bw) solid var(--border);font:11px 'JetBrains Mono',monospace;color:var(--faint)"><span id="teLines">5 lines</span><span id="teChars">0 chars</span><span style="flex:1"></span><span>UTF-8</span></div></div></div>`;
      case "markdown_editor": return `<div class="stage-inner" id="d" style="max-width:740px"><div style="background:var(--bg);border:var(--bw) solid var(--border);border-radius:10px;overflow:hidden"><div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:8px 10px;background:var(--surface);border-bottom:var(--bw) solid var(--border)"><span style="font-size:12px;font-weight:500;margin-right:6px">README.md</span><button class="copy-btn" data-md="H">H</button><button class="copy-btn" data-md="B">B</button><button class="copy-btn" data-md="I">I</button><button class="copy-btn" data-md="C">&lt;/&gt;</button><button class="copy-btn" data-md="Q">&gt;</button><button class="copy-btn" data-md="L">-</button><span style="flex:1"></span><button class="copy-btn" data-mode="write">Write</button><button class="copy-btn" data-mode="split">Split</button><button class="copy-btn" data-mode="preview">Preview</button></div><div id="mdGrid" style="display:grid;grid-template-columns:1fr 1fr;min-height:220px"><textarea id="mdInput" style="width:100%;height:100%;min-height:220px;box-sizing:border-box;background:var(--bg);color:var(--text);border:0;border-right:var(--bw) solid var(--border);outline:none;resize:none;padding:12px;font:12.5px/1.55 'JetBrains Mono',monospace"></textarea><div id="mdPrev" style="padding:12px 14px;background:color-mix(in srgb, var(--surface) 55%, transparent);font-size:13px;line-height:1.5;overflow:auto"></div></div><div style="display:flex;padding:6px 12px;background:var(--surface);border-top:var(--bw) solid var(--border);font:11px 'JetBrains Mono',monospace;color:var(--faint)"><span id="mdLines">0 lines</span><span style="flex:1"></span><span>Markdown · pkg/ui</span></div></div></div>`;
      default: return `<div class="muted">Preview unavailable</div>`;
    }
  }

  function bindDemo(slug) {
    const d = $("#d");
    if (!d) return;
    if (window.V04_DEMOS && window.V04_DEMOS[slug]) {
      d._cleanup = window.V04_DEMOS[slug].mount(d, (msg) => { const o = $("[data-out]", d); if (o) o.textContent = msg; }) || null;
      return;
    }
    if (slug === "data_grid" && window.DATA_GRID_DEMOS) {
      d._cleanup = window.DATA_GRID_DEMOS.bind(d) || null;
      return;
    }
    const out = (msg) => { const o = $("[data-out]", d); if (o) o.textContent = msg; };
    if (slug === "button" || slug === "icon_button") {
      $$("[data-a]", d).forEach((b) => b.addEventListener("click", () => out("message emitted: " + b.dataset.a)));
    } else if (slug === "shimmer_button") {
      let on = true;
      $("#shimToggle", d).addEventListener("click", (e) => { on = !on; $("#shimBtn", d).classList.toggle("off", !on); e.target.textContent = "Sweep: " + (on ? "on" : "off"); });
      $("#shimBtn", d).addEventListener("click", () => out("message emitted: .Deploy"));
    } else if (slug === "confirm_button") {
      let armed = false;
      const b = $("#confBtn", d);
      const reset = () => { armed = false; b.textContent = "Delete project"; b.className = "btn danger"; out("First click arms · second click confirms"); };
      b.addEventListener("click", () => { if (!armed) { armed = true; b.textContent = "Confirm delete"; b.className = "btn primary"; out("message emitted: .ArmDelete"); } else { out("message emitted: .ConfirmDelete · deleted"); reset(); } });
      $("#confReset", d).addEventListener("click", reset);
    } else if (slug === "ruler") {
      const redraw = () => { const p = +$("#rProg", d).value / 100, t = +$("#rTicks", d).value; $("#rBox", d).innerHTML = rulerHTML(p, t); };
      $("#rProg", d).addEventListener("input", redraw);
      $("#rTicks", d).addEventListener("change", redraw);
    } else if (slug === "equaliser") {
      let playing = true, tick = 0;
      const update = () => { const v = [0.3, 0.85, 0.5, 1, 0.45].map((x, i) => Math.max(0.15, Math.min(1, x + Math.sin(tick * 0.7 + i * 1.4) * 0.35))); $$("#eqBars i", d).forEach((b, i) => b.style.height = Math.round(v[i] * 32) + "px"); tick++; };
      const timer = setInterval(() => { if (playing) update(); }, 320);
      $("#eqToggle", d).addEventListener("click", (e) => { playing = !playing; e.target.textContent = playing ? "Pause signal" : "Resume signal"; });
      d._cleanup = () => clearInterval(timer);
    } else if (slug === "progress_bar") {
      $("#pRange", d).addEventListener("input", (e) => { const v = +e.target.value; $("#pFill", d).style.width = v + "%"; $("#pPct", d).textContent = v + "%"; });
    } else if (slug === "skeleton") {
      let loaded = false;
      $("#skToggle", d).addEventListener("click", (e) => { loaded = !loaded; $$(".skeleton", d).forEach((s) => s.style.animationPlayState = loaded ? "paused" : "running"); e.target.textContent = loaded ? "Toggle loading" : "Toggle loaded"; });
    } else if (slug === "tabs") {
      const bodies = ["12 primitives · Button, Badge, Card, Kbd…", "8 composites · Command Palette, DataTable, Tabs…", "3 data components · StatCard, Sparkline, DataTable"];
      $$("#tabSeg button", d).forEach((b) => b.addEventListener("click", () => { $$("#tabSeg button", d).forEach((x) => x.classList.remove("on")); b.classList.add("on"); $("#tabBody", d).textContent = bodies[+b.dataset.i]; }));
    } else if (slug === "stepper") {
      let cur = 1; const labels = ["Install", "Configure", "Ship"];
      const draw = () => { $("#stepBox", d).innerHTML = labels.map((l, i) => `<div class="step ${i <= cur ? "done" : ""}"><span class="num">${i + 1}</span><span>${l}</span>${i < labels.length - 1 ? '<span class="conn"></span>' : ""}</div>`).join(""); };
      draw(); $("#stepNext", d).addEventListener("click", () => { cur = (cur + 1) % labels.length; draw(); });
    } else if (slug === "command_palette") {
      const items = ["Crimson Nocturne", "Arterial Light", "Slate Lab", "Ember", "High Contrast", "Plasma Nord"];
      const draw = () => { const q = $("#cpQuery", d).value.toLowerCase(); const hits = items.filter((x) => x.toLowerCase().includes(q)); $("#cpList", d).innerHTML = hits.length ? hits.map((x, i) => `<div class="cmd-item ${i === 0 ? "sel" : ""}" data-v="${x}">${x}<span class="meta">${S.packs[x.replace(/\s+/g, "")] ? "pack" : "item"}</span></div>`).join("") : `<div style="padding:14px;color:var(--faint);font-size:12px">No results</div>`; $$(".cmd-item", d).forEach((el) => el.addEventListener("click", () => { out("picked: " + el.dataset.v); $("#cpQuery", d).value = ""; draw(); })); };
      $("#cpQuery", d).addEventListener("input", draw); draw();
    } else if (slug === "toast") {
      $("#toastTrigger", d).addEventListener("click", () => { $("#toastBox", d).classList.remove("hidden"); out("Action emitted: .Undo"); });
      $("#toastUndo", d).addEventListener("click", () => { $("#toastBox", d).classList.add("hidden"); out("Undo applied · toast dismissed"); });
    } else if (slug === "sheet") {
      $("#sheetOpen", d).addEventListener("click", () => $("#sheetPanel", d).classList.remove("hidden"));
      $("#sheetClose", d).addEventListener("click", () => $("#sheetPanel", d).classList.add("hidden"));
    } else if (slug === "plain_grid") {
      const rows = [["Button", "Core interaction", "D"], ["Ruler", "Hairline scale", "A"], ["Command palette", "Fuzzy index", "A"], ["Stat card", "Metric summary", "D"]];
      let sel = 0;
      const draw = () => {
        $("#dt tbody", d).innerHTML = rows.map((r, i) => `<tr class="${i === sel ? "sel" : ""}" data-i="${i}"><td>${r[0]}</td><td class="muted">${r[1]}</td><td class="mono">${r[2]}</td></tr>`).join("");
        $$("#dt tbody tr", d).forEach((tr) => tr.addEventListener("click", () => { sel = +tr.dataset.i; draw(); out(`Selected row: ${sel} · ${rows[sel][0]}`); }));
      };
      draw();
    } else if (slug === "sparkline") {
      const draw = () => { const vals = Array.from({ length: 24 }, () => 0.2 + Math.random() * 0.8); $("#spBars", d).innerHTML = vals.map((v) => `<i style="height:${Math.round(v * 68)}px"></i>`).join(""); };
      $("#spGen", d).addEventListener("click", draw); draw();
    } else if (slug === "magnetic_button") {
      const b = $("#magBtn", d);
      b.addEventListener("mousemove", (e) => { const r = b.getBoundingClientRect(), z = window.PreviewZoom.scale(b); const dx = (e.clientX - r.left - r.width / 2) / z * 0.14, dy = (e.clientY - r.top - r.height / 2) / z * 0.22; b.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(1.045)`; });
      b.addEventListener("mouseleave", () => b.style.transform = "");
      b.addEventListener("click", () => out("message emitted: .Start"));
    } else if (slug === "spotlight_card") {
      const c = $("#spotCard", d);
      c.addEventListener("mousemove", (e) => { const r = c.getBoundingClientRect(), z = window.PreviewZoom.scale(c); c.style.setProperty("--mx", (e.clientX - r.left) / z + "px"); c.style.setProperty("--my", (e.clientY - r.top) / z + "px"); c.classList.add("lit"); });
      c.addEventListener("mouseleave", () => c.classList.remove("lit"));
    } else if (slug === "floating_dock") {
      const labels = ["Home", "Search", "Inbox", "Graph", "Settings"], sym = ["◆", "⌕", "▤", "◫", "⚙"];
      let active = 1;
      const draw = () => { $("#dock", d).innerHTML = labels.map((l, i) => `<button class="dock-item ${i === active ? "on" : ""}" data-i="${i}" title="${l}">${sym[i]}</button>`).join(""); $$(".dock-item", d).forEach((b) => b.addEventListener("click", () => { active = +b.dataset.i; draw(); out("picked: " + labels[active]); })); };
      draw();
    } else if (slug === "spotlight_navbar") {
      const labels = ["Overview", "Components", "Themes", "Registry"]; let active = 1;
      const draw = () => { $("#spotNav", d).innerHTML = `<span class="brand">◈ Serum</span><div class="spotnav-items">${labels.map((l, i) => `<button class="${i === active ? "on" : ""}" data-i="${i}">${l}</button>`).join("")}</div>`; $$("#spotNav button", d).forEach((b) => b.addEventListener("click", () => { active = +b.dataset.i; draw(); out("picked: " + labels[active]); })); };
      draw();
    } else if (slug === "marquee") {
      const items = ["NATIVE BLOOD", "ZERO CSS", "SPRING MOTION", "PKG/UI", `${flatNames().length} COMPONENTS`, "AGENT REGISTRY"];
      const content = items.map((x) => `<span>${x}</span><i>•</i>`).join("");
      $("#mqTrack", d).innerHTML = content + content;
    } else if (slug === "number_ticker") {
      let raf = null;
      const run = () => { if (raf) cancelAnimationFrame(raf); const start = performance.now(), target = 1284, dur = 1100;
        const frame = (now) => { const t = Math.min(1, (now - start) / dur); const e = 1 - Math.pow(1 - t, 3); $("#tkNum", d).textContent = Math.round(target * e).toLocaleString(); if (t < 1) raf = requestAnimationFrame(frame); };
        raf = requestAnimationFrame(frame); };
      run(); $("#tkReplay", d).addEventListener("click", run); d._cleanup = () => { if (raf) cancelAnimationFrame(raf); };
    } else if (slug === "flip_words") {
      const words = ["Blood", "Speed", "Native", "Motion"]; let i = 0;
      const timer = setInterval(() => { i = (i + 1) % words.length; const el = $("#fwWord", d); el.textContent = words[i]; el.classList.remove("in"); void el.offsetWidth; el.classList.add("in"); }, 1500);
      d._cleanup = () => clearInterval(timer);
    } else if (slug === "code_block") {
      const sample = `let p = serumui.palette(ui.tokens.Theme.Dark, .CrimsonNocturne)\nserumui.components.magnetic_button(\n    mut v, "cta", "Get started",\n    s.hovered, p, .Start\n)`;
      $("#cbCode", d).innerHTML = highlight(sample);
      $("#cbCopy", d).addEventListener("click", (e) => toastCopy(e.currentTarget, sample));
    } else if (slug === "kinetic_loader") {
      let tick = 0;
      const timer = setInterval(() => { tick++; $("#kinLabel", d).textContent = "Compiling Blood · " + (tick % 4); $$("#kin i", d).forEach((b, i) => b.classList.toggle("on", i === tick % 3)); }, 220);
      d._cleanup = () => clearInterval(timer);
    } else if (slug === "animated_accordion") {
      const rows = [["Why Blood?", "Blood compiles to native code and WebAssembly with no GC and compile-time ownership."], ["What is Serum?", `A copy-paste component registry above pkg/ui and ui.kit — ${flatNames().length} components, 6 palettes.`], ["Is it production ready?", "No. Blood is pre-1.0; pin your toolchain and expect API churn."]];
      let open = 0;
      const draw = () => { $("#acc", d).innerHTML = rows.map((r, i) => `<div class="acc-row ${i === open ? "open" : ""}"><button data-i="${i}"><span>${r[0]}</span><b>${i === open ? "−" : "+"}</b></button>${i === open ? `<div class="acc-body">${r[1]}</div>` : ""}</div>`).join(""); $$("#acc button", d).forEach((b) => b.addEventListener("click", () => { open = +b.dataset.i; draw(); })); };
      draw();
    } else if (slug === "switch_toggle") {
      [$("#sw1", d), $("#sw2", d)].forEach((b) => b.addEventListener("click", () => { b.classList.toggle("on"); out(b.id + ": " + (b.classList.contains("on") ? "true" : "false")); }));
    } else if (slug === "ai_composer") {
      const inp = $("#aiInput", d), send = $("#aiSend", d);
      inp.addEventListener("input", () => send.disabled = inp.value.trim().length === 0);
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter" && !send.disabled) send.click(); });
      send.addEventListener("click", () => { out("message emitted: .Send · \"" + inp.value.trim() + "\""); inp.value = ""; send.disabled = true; });
    } else if (slug === "file_tree") {
      const paths = ["src/tokens.blood", "src/theme.blood", "src/components/button.blood", "src/components/spotlight_card.blood", "src/components/ai_composer.blood", "gallery/src/main.blood"];
      let sel = 2;
      const draw = () => { $("#ftree", d).innerHTML = paths.map((p, i) => {
        const depth = (p.split("/").length - 1), ind = 8 + Math.min(depth, 3) * 16;
        return `<button class="ft-row ${i === sel ? "sel" : ""}" data-i="${i}" style="padding-left:${ind}px"><span>${depth > 0 ? "·" : "▾"}</span>${p.split("/").pop()}</button>`;
      }).join(""); $$(".ft-row", d).forEach((b) => b.addEventListener("click", () => { sel = +b.dataset.i; draw(); out("picked: " + paths[sel]); })); };
      draw();
    } else if (slug === "liquid_button") {
      const b = $("#liqBtn", d);
      const timer = setInterval(() => b.style.setProperty("--bx", (25 + (Math.floor(performance.now() / 420) % 3) * 22) + "%"), 420);
      b.addEventListener("click", () => out("message emitted: .Create"));
      d._cleanup = () => clearInterval(timer);
    } else if (slug === "ascii_glitch_ripple") {
      const el = $("#glitchText", d), text = "BLOOD NATIVE UI", glyphs = "#/\\|+*=01";
      let hover = false, tick = 0;
      const draw = () => {
        const pos = tick % text.length;
        el.innerHTML = text.split("").map((ch, i) => {
          const dist = Math.min(Math.abs(i - pos), text.length - Math.abs(i - pos));
          const on = hover && dist <= 2;
          return on ? `<span class="g-on">${glyphs[(tick * 3 + i * 7) % glyphs.length]}</span>` : ch;
        }).join("");
        tick++;
      };
      draw();
      const timer = setInterval(draw, 90);
      el.addEventListener("mouseenter", () => hover = true);
      el.addEventListener("mouseleave", () => hover = false);
      d._cleanup = () => clearInterval(timer);
    } else if (slug === "highlight_grid") {
      const labels = ["UI", "Motion", "Data", "AI", "Themes", "Registry"], sym = ["◈", "≈", "▤", "✦", "◐", "⌘"];
      let active = 1;
      const draw = () => { $("#hgrid", d).innerHTML = labels.map((l, i) => `<button class="hg-cell ${i === active ? "on" : ""}" data-i="${i}"><span>${sym[i]}</span><b>${l}</b></button>`).join(""); $$(".hg-cell", d).forEach((b) => b.addEventListener("click", () => { active = +b.dataset.i; draw(); out("picked: " + labels[active]); })); };
      draw();
    } else if (slug === "animated_beam") {
      let phase = 0;
      const timer = setInterval(() => { phase = (phase + 0.015) % 1; $("#beamDot", d).style.left = (phase * 100) + "%"; }, 40);
      d._cleanup = () => clearInterval(timer);
    } else if (slug === "typing_animation") {
      const text = "Compiled to native in 42 ms", el = $("#typingText", d);
      let n = 0;
      const timer = setInterval(() => { n = n < text.length ? n + 1 : 0; el.innerHTML = esc(text.slice(0, n)) + (n < text.length ? '<span class="caret"></span>' : ""); }, 75);
      $("#typingReplay", d).addEventListener("click", () => n = 0);
      d._cleanup = () => clearInterval(timer);
    } else if (slug === "animated_list") {
      const items = ["Indexed 128 files", "Palette resolved", "Shimmer compiled", "Scene ready", "0 errors", "Ship it"];
      let reveal = 3;
      const draw = () => { $("#alist", d).innerHTML = items.slice(0, reveal).map((x, i) => `<div class="al-row"><i>${i + 1}</i><span>${x}</span></div>`).join(""); };
      draw(); $("#alistAdd", d).addEventListener("click", () => { reveal = reveal < items.length ? reveal + 1 : 1; draw(); });
    } else if (slug === "sparkles_text") {
      let tick = 0;
      const timer = setInterval(() => { tick++; const el = $("#spk", d); el.classList.remove("t0", "t1", "t2", "t3"); el.classList.add("t" + (tick % 4)); }, 320);
      d._cleanup = () => clearInterval(timer);
    } else if (slug === "slide_to_confirm") {
      let dragging = false, prog = 0;
      const knob = $("#slideKnob", d), fill = $("#slideFill", d), lbl = $("#slideLabel", d);
      const set = (v) => { prog = Math.max(0, Math.min(1, v)); knob.style.left = `calc(4px + ${prog} * (100% - 48px))`; fill.style.width = (prog * 100) + "%"; lbl.style.opacity = String(1 - prog * 0.7); };
      const fromEvent = (e) => { const track = d.querySelector("#slideTrack"), r = track.getBoundingClientRect(), z = window.PreviewZoom.scale(track); set((e.clientX - r.left - 24 * z) / (r.width - 48 * z)); };
      knob.addEventListener("pointerdown", (e) => { dragging = true; knob.setPointerCapture(e.pointerId); });
      knob.addEventListener("pointermove", (e) => { if (dragging) fromEvent(e); });
      knob.addEventListener("pointerup", () => { dragging = false; if (prog >= 0.9) { out("message emitted: .Publish · confirmed"); set(0); lbl.textContent = "Slide to publish"; } else set(0); });
      set(0);
    } else if (slug === "bento_grid") {
      const cells = [["Native", "Zero CSS, pure .blood", true], ["Motion", "Spring-driven", false], ["Tokens", "6 Blood packs", false], ["Registry", `${flatNames().length} copy-paste components`, true]];
      let sel = 0;
      const draw = () => { $("#bento", d).innerHTML = cells.map((c, i) => `<button class="bento-cell ${c[2] ? "acc" : ""} ${i === sel ? "sel" : ""}" data-i="${i}"><span class="k">${c[0]}</span><b>${c[1]}</b></button>`).join(""); $$(".bento-cell", d).forEach((b) => b.addEventListener("click", () => { sel = +b.dataset.i; draw(); out("picked: " + cells[sel][0]); })); };
      draw();
    } else if (slug === "hover_reveal_list") {
      const items = ["tokens.blood", "button.blood", "liquid_button.blood", "serum.gallery.main"];
      let active = 2;
      const draw = () => { $("#hrev", d).innerHTML = `<div class="hr-list">${items.map((x, i) => `<button class="${i === active ? "on" : ""}" data-i="${i}">${x}</button>`).join("")}</div><div class="hr-preview"><div class="k">PREVIEW · fade-enter</div><h3>${items[active]}</h3><p class="muted">${active === 3 ? "Native gallery app with 3 tabs and theme switching." : "Blood v0.0.28 source · Serum palette · headless tested."}</p></div>`; $$(".hr-list button", d).forEach((b) => b.addEventListener("click", () => { active = +b.dataset.i; draw(); out("active: " + items[active]); })); };
      draw();
    } else if (slug === "toast_stack") {
      const titles = ["Indexed 48,291 files", "Palette ready", "All checks passed"];
      $("#tstack", d).innerHTML = titles.map((t, i) => `<div class="ts-card" style="--i:${i}"><i class="dot" style="background:var(--${i === 2 ? "ok" : "accent"})"></i><span>${t}</span></div>`).join("");
    } else if (slug === "pulse_rings") {
      let tick = 0;
      const timer = setInterval(() => { tick++; $$("#prings i", d).forEach((r, i) => r.classList.toggle("on", ((tick + i) % 3) === 0)); }, 260);
      d._cleanup = () => clearInterval(timer);
    } else if (slug === "tilt_card") {
      const c = $("#tiltC", d);
      c.addEventListener("mousemove", (e) => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; c.style.transform = `perspective(600px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateY(-4px)`; c.style.setProperty("--gx", (x + 0.5) * 100 + "%"); c.style.setProperty("--gy", (y + 0.5) * 100 + "%"); });
      c.addEventListener("mouseleave", () => c.style.transform = "");
    } else if (slug === "ascii_art") {
      const art = ["  ██████╗ ██╗  ██╗ █████╗ ██████╗ ██╗     ", "  ██╔══██╗██║  ██║██╔══██╗██╔══██╗██║     ", "  ██████╔╝███████║███████║██████╔╝██║     ", "  ██╔══██╗██╔══██║██╔══██║██╔══██╗██║     ", "  ██████╔╝██║  ██║██║  ██║██████╔╝███████╗"];
      let tick = 0;
      const draw = () => { const col = tick % 36; $("#ascii", d).innerHTML = art.map((line, r) => line.split("").map((ch, i) => (Math.abs(i - col) < 2 && ch !== " ") ? `<span class="g-on">${esc(ch)}</span>` : esc(ch)).join("")).join("\n"); tick++; };
      draw(); const timer = setInterval(draw, 90); d._cleanup = () => clearInterval(timer);
    } else if (slug === "cards_block") {
      const rows = [["01","Native","Compiles to machine code via LLVM"],["02","Typed","Effects and ownership checked at build time"],["03","Agent-ready","llms.txt + JSON registry for every component"]];
      $("#cblock", d).innerHTML = rows.map((r) => `<div class="cb-card"><span class="k">${r[0]}</span><h3>${r[1]}</h3><p>${r[2]}</p></div>`).join("");
    } else if (slug === "text_hover_effect") {
      const text = "SERUMUI", el = $("#thov", d);
      const draw = (idx) => { el.innerHTML = text.split("").map((ch, i) => `<span class="${Math.abs(i - idx) <= 1 ? "on" : ""}" data-i="${i}">${ch}</span>`).join(""); };
      draw(2);
      $$("#thov span", d).forEach((s) => s.addEventListener("mouseenter", () => draw(+s.dataset.i)));
    } else if (slug === "comet_card") {
      let t = 0; const timer = setInterval(() => { t++; $$("#cometC i", d).forEach((s, i) => s.style.setProperty("--p", ((t + i * 2) % 8) + "")); }, 160);
      d._cleanup = () => clearInterval(timer);
    } else if (slug === "container_text_flip") {
      let flip = false;
      $("#cfBtn", d).addEventListener("click", () => { flip = !flip; const el = $("#cflip", d); el.classList.toggle("back", flip); $("#cfText", d).textContent = flip ? " pkg/ui native " : "Blood native"; });
    } else if (slug === "draggable_card") {
      let dragging = false, sx = 0, sy = 0, dx = 0, dy = 0;
      const card = $("#dragCard", d), frame = $("#dragFrame", d);
      card.addEventListener("pointerdown", (e) => { dragging = true; card.setPointerCapture(e.pointerId); sx = e.clientX - dx; sy = e.clientY - dy; });
      card.addEventListener("pointermove", (e) => { if (!dragging) return; const r = frame.getBoundingClientRect(); dx = Math.max(-r.width/2+70, Math.min(r.width/2-70, e.clientX - sx)); dy = Math.max(-r.height/2+26, Math.min(r.height/2-26, e.clientY - sy)); card.style.transform = `translate(${dx}px,${dy}px)`; out(`dx ${Math.round(dx)} · dy ${Math.round(dy)}`); });
      card.addEventListener("pointerup", () => dragging = false);
    } else if (slug === "footer_four_grids") {
      const groups = [["Product",["Components","Themes","Registry"]],["Docs",["Introduction","Installation","Theming"]],["Community",["GitHub","Discussions","X / Twitter"]]];
      $("#f4", d).innerHTML = `<div class="f4-top"><div class="f4-brand"><b>◈ SerumUI</b><p class="muted">Precision UI, built in Blood.</p></div>${groups.map((g) => `<div><div class="k">${g[0]}</div>${g[1].map((l) => `<div class="f4-link">${l}</div>`).join("")}</div>`).join("")}</div><div class="f4-bot">© 2026 SerumUI · MIT · Built for Blood v0.0.28</div>`;
    } else if (slug === "backlight") {
      let level = 0; const levels = [0.35, 0.7, 1.0];
      $("#blBtn", d).addEventListener("click", () => { level = (level + 1) % 3; $("#bl", d).style.setProperty("--i", levels[level]); });
    } else if (slug === "dither_grid") {
      const bayer = [[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
      let tick = 0;
      const draw = () => { let h = ""; for (let r = 0; r < 7; r++) for (let c = 0; c < 14; c++) h += `<i class="${(bayer[r%4][c%4] + tick) % 16 < 6 ? "on" : ""}"></i>`; $("#dither", d).innerHTML = h; tick++; };
      draw(); const timer = setInterval(draw, 180); d._cleanup = () => clearInterval(timer);
    } else if (slug === "particle_field") {
      const n = 36, pts = Array.from({length:n},()=>({x:Math.random()*100,y:Math.random()*100,z:0.4+Math.random()*0.6}));
      let tick = 0;
      const draw = () => { $("#pfield", d).innerHTML = pts.map((p,i) => `<i style="left:${(p.x + Math.sin(tick*0.05+i)*3).toFixed(1)}%;top:${(p.y + tick*0.35 + i)%100}%;width:${Math.round(p.z*5)}px;height:${Math.round(p.z*5)}px;opacity:${p.z.toFixed(2)}"></i>`).join(""); tick++; };
      draw(); const timer = setInterval(draw, 70); d._cleanup = () => clearInterval(timer);
    } else if (slug === "magic_card") {
      const c = $("#mcard", d), beam = $("#mBeam", d);
      c.addEventListener("mousemove", (e) => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; const edge = Math.min(x, 1-x, y, 1-y) === x ? (y < 0.5 ? "top" : "bottom") : (x < 0.5 ? "left" : "right"); beam.className = edge; beam.style.setProperty("--pos", (edge === "top" || edge === "bottom" ? x : y) * 100 + "%"); });
    } else if (slug === "glass_folder_cards") {
      const labels = ["Tokens","Components","Gallery","Registry"]; let active = 1;
      const draw = () => { $("#gfcards", d).innerHTML = labels.map((l,i) => `<button class="gf-tab ${i===active?"on":""}" data-i="${i}" style="--i:${i}">${l}</button>`).join("") + `<div class="gf-body">${labels[active]}.blood</div>`; $$(".gf-tab", d).forEach((b) => b.addEventListener("click", () => { active = +b.dataset.i; draw(); out("picked: " + labels[active]); })); };
      draw();
    } else if (slug === "collapsible_sidebar") {
      const items = ["Overview","Components","Themes","Registry","Settings"], sym = ["◈","▤","◐","⌘","⚙"];
      let active = 1, expanded = true;
      const draw = () => { $("#cside", d).innerHTML = `<div class="cs-top"><b>◈</b>${expanded ? "<span>Serum</span>" : ""}<button id="csToggle" title="Toggle">${expanded ? "«" : "»"}</button></div>` + items.map((l,i) => `<button class="cs-row ${i===active?"on":""}" data-i="${i}"><span>${sym[i]}</span>${expanded ? `<b>${l}</b>` : ""}</button>`).join(""); $("#csToggle", d).addEventListener("click", () => { expanded = !expanded; draw(); }); $$(".cs-row", d).forEach((b) => b.addEventListener("click", () => { active = +b.dataset.i; draw(); out("picked: " + items[active]); })); };
      draw();
    } else if (slug === "widget_grid") {
      const labels = ["CPU","Memory","Index","Build"]; let dragged = 2;
      const draw = () => { $("#wgrid", d).innerHTML = labels.map((l,i) => `<div class="wg-tile ${i===dragged?"drag":""}"><span>${l}</span><b>${["12%","42 MB","48,291","ok"][i]}</b></div>`).join(""); };
      draw(); const tile = () => $(".wg-tile.drag", d);
      let on = false, sx = 0, sy = 0, dx = 0, dy = 0;
      $("#wgrid", d).addEventListener("pointerdown", (e) => { if (!e.target.closest(".wg-tile.drag")) return; on = true; sx = e.clientX - dx; sy = e.clientY - dy; tile().setPointerCapture(e.pointerId); });
      $("#wgrid", d).addEventListener("pointermove", (e) => { if (!on) return; dx = Math.max(-60, Math.min(60, e.clientX - sx)); dy = Math.max(-60, Math.min(60, e.clientY - sy)); tile().style.transform = `translate(${dx}px,${dy}px)`; });
      $("#wgrid", d).addEventListener("pointerup", () => on = false);
    } else if (slug === "calendar_grid") {
      const days = 31; let sel = 17;
      const draw = () => { const wd = ["M","T","W","T","F","S","S"]; $("#cal", d).innerHTML = `<div class="cal-hd"><b>December 2026</b><span>‹ ›</span></div><div class="cal-wd">${wd.map((x)=>`<span>${x}</span>`).join("")}</div><div class="cal-days">${Array.from({length:days},(_,i)=>`<button class="${i+1===sel?"on":""}" data-d="${i+1}">${i+1}</button>`).join("")}</div>`; $$(".cal-days button", d).forEach((b) => b.addEventListener("click", () => { sel = +b.dataset.d; draw(); out("picked day: " + sel); })); };
      draw();
    } else if (slug === "folder_stack") {
      const labels = ["src","components","gallery"]; let active = 1;
      const draw = () => { $("#fstack", d).innerHTML = `<div class="fs-tabs">${labels.map((l,i)=>`<button class="${i===active?"on":""}" data-i="${i}" style="--i:${i}">📁 ${l}</button>`).join("")}</div><div class="fs-sheet"><div class="k">${labels[active]}</div><p class="muted">${active===1 ? "68 .blood component sources" : "Blood v0.0.28 package"}</p></div>`; $$(".fs-tabs button", d).forEach((b) => b.addEventListener("click", () => { active = +b.dataset.i; draw(); out("active: " + labels[active]); })); };
      draw();
    } else if (slug === "border_beam") {
      let t = 0; const timer = setInterval(() => {
        t = (t + 0.008) % 1; const q = Math.floor(t * 4), f = (t * 4 - q) * 100;
        const el = $("#bbeam i", d); el.style.left = ""; el.style.top = ""; el.style.right = ""; el.style.bottom = ""; el.style.width = ""; el.style.height = ""; el.style.transform = "";
        if (q === 0) { el.style.top = "0"; el.style.left = f + "%"; el.style.width = "36px"; el.style.height = "2px"; el.style.transform = "translateX(-50%)"; }
        else if (q === 1) { el.style.right = "0"; el.style.top = f + "%"; el.style.width = "2px"; el.style.height = "36px"; el.style.transform = "translateY(-50%)"; }
        else if (q === 2) { el.style.bottom = "0"; el.style.left = (100 - f) + "%"; el.style.width = "36px"; el.style.height = "2px"; el.style.transform = "translateX(-50%)"; }
        else { el.style.left = "0"; el.style.top = (100 - f) + "%"; el.style.width = "2px"; el.style.height = "36px"; el.style.transform = "translateY(-50%)"; }
      }, 40);
      d._cleanup = () => clearInterval(timer);
    } else if (slug === "circle_menu") {
      const labels = ["UI","Motion","Data","AI","Docs","Tokens","Code","Ship"]; let active = 1;
      const draw = () => { $("#cmenu", d).innerHTML = `<div class="cm-wrap">${labels.map((l,i)=>`<button class="cm-item ${i===active?"on":""}" data-i="${i}" style="--a:${i}">${l}</button>`).join("")}<div class="cm-core">◈</div></div>`; $$(".cm-item", d).forEach((b) => b.addEventListener("click", () => { active = +b.dataset.i; draw(); out("picked: " + labels[active]); })); };
      draw();
    } else if (slug === "terminal_window") {
      const lines = ["$ blood pkg lock","ok: locked 8 dependencies","$ blood check","ok: check (151 components)","$ blood lint","ok: 0 errors, 1 advice"];
      $("#termBody", d).innerHTML = lines.map((l) => `<div class="${l.startsWith("$") ? "pr" : ""}">${esc(l)}</div>`).join("");
    } else if (slug === "code_diff") {
      const lines = ["  pub fn palette(theme, pack)","-   let accent = 0xe8605b","+   let accent = ui.tokens.ink(.Accent)","    let border = p.border","-   border_w: 1.0","+   border_w: p.border_w"];
      $("#diff", d).innerHTML = lines.map((l,i) => `<div class="dl ${l.trim().startsWith("+")?"add":l.trim().startsWith("-")?"del":""}"><span>${i+1}</span>${esc(l)}</div>`).join("");
    } else if (slug === "empty_state") {
      $("#esAction", d).addEventListener("click", () => out("message emitted: .NewProject"));
    } else if (slug === "text_editor") {
      const ta = $("#teInput", d), ln = $("#teLines", d), ch = $("#teChars", d), mb = $("#teMono", d), rb = $("#teRo", d);
      let mono = true, ro = false;
      const sync = () => {
        const v = ta.value;
        ln.textContent = (v ? v.split("\n").length : 1) + " lines";
        ch.textContent = [...v].length + " chars";
      };
      mb.addEventListener("click", () => { mono = !mono; ta.style.fontFamily = mono ? "'JetBrains Mono',monospace" : "'Inter Tight',sans-serif"; mb.textContent = mono ? "Mono" : "Text"; });
      rb.addEventListener("click", () => { ro = !ro; ta.readOnly = ro; ta.style.opacity = ro ? "0.7" : "1"; rb.style.color = ro ? "var(--warn)" : ""; });
      ta.addEventListener("input", sync);
      sync();
    } else if (slug === "markdown_editor") {
      const ta = $("#mdInput", d), pv = $("#mdPrev", d), grid = $("#mdGrid", d), ln = $("#mdLines", d);
      const fence = String.fromCharCode(96, 96, 96);
      ta.value = ["# SerumUI", "", "Native Blood editor with zero CSS.", "", "> Built on ui.SharedDocument + View.editor_in_styled.", "", "- Write, Split, and Preview modes", "- Six swappable palettes", "", "---", fence, "blood pkg add github:rishabhx29/serumui", fence].join("\n");
      let mode = "split";
      const renderMd = () => {
        const rows = ta.value.split("\n");
        ln.textContent = rows.length + " lines";
        let html = "", inFence = false;
        for (const row of rows.slice(0, 64)) {
          if (row.startsWith(fence)) { inFence = !inFence; continue; }
          if (inFence) html += `<div style="background:var(--sunken);border:var(--bw) solid var(--border);border-radius:5px;padding:4px 8px;margin:3px 0;font:12px 'JetBrains Mono',monospace">${esc(row)}</div>`;
          else if (!row.trim()) html += `<div style="height:6px"></div>`;
          else if (row.startsWith("### ")) html += `<div style="font-size:14px;font-weight:600;margin:4px 0">${esc(row.slice(4))}</div>`;
          else if (row.startsWith("## ")) html += `<div style="font-size:16px;font-weight:600;margin:4px 0">${esc(row.slice(3))}</div>`;
          else if (row.startsWith("# ")) html += `<div style="font-size:19px;font-weight:600;margin:2px 0 6px">${esc(row.slice(2))}</div>`;
          else if (row.startsWith("> ")) html += `<div style="border-left:3px solid var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent);padding:4px 10px;border-radius:0 6px 6px 0;color:var(--muted);margin:4px 0">${esc(row.slice(2))}</div>`;
          else if (row.startsWith("- ") || row.startsWith("* ")) html += `<div style="display:flex;align-items:center;gap:8px;margin:2px 0"><i style="width:5px;height:5px;border-radius:9px;background:var(--accent);flex:none"></i><span>${esc(row.slice(2))}</span></div>`;
          else if (row.startsWith("---")) html += `<hr style="border:0;border-top:var(--bw) solid var(--border);margin:8px 0">`;
          else html += `<div style="margin:2px 0">${esc(row)}</div>`;
        }
        pv.innerHTML = html || `<span class="muted">Nothing to preview yet.</span>`;
      };
      const setMode = (m) => {
        mode = m;
        ta.style.display = m === "preview" ? "none" : "block";
        ta.style.borderRight = m === "split" ? "var(--bw) solid var(--border)" : "0";
        pv.style.display = m === "write" ? "none" : "block";
        grid.style.gridTemplateColumns = m === "split" ? "1fr 1fr" : "1fr";
        $$("[data-mode]", d).forEach((b) => { b.style.borderColor = b.dataset.mode === m ? "var(--accent)" : ""; b.style.color = b.dataset.mode === m ? "var(--text)" : ""; });
      };
      const inserts = { H: "## Heading\n", B: "**bold**", I: "*italic*", C: "`code`", Q: "> quote\n", L: "- item\n" };
      $$("[data-md]", d).forEach((b) => b.addEventListener("click", () => {
        const s = ta.selectionStart, e = ta.selectionEnd, ins = inserts[b.dataset.md] || "";
        ta.value = ta.value.slice(0, s) + ins + ta.value.slice(e);
        ta.focus();
        ta.setSelectionRange(s + ins.length, s + ins.length);
        renderMd();
      }));
      $$("[data-mode]", d).forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
      ta.addEventListener("input", renderMd);
      setMode("split");
      renderMd();
    }
  }

  function refreshDemos() {
    const route = parseRoute();
    if (route.type === "component") {
      if (demoCleanup) demoCleanup();
      bindDemo(route.slug);
    }
  }
  function slugFromHash() {
    const route = parseRoute();
    return route.type === "component" ? route.slug : null;
  }

  const BLEED_SLUGS = new Set([
    "aurora","balatro","ferrofluid","molten_metal","liquid_chrome",
    "topography","crt_warp","holo_mosaic","light_rays","radar","meta_balls"
  ]);

  function aiPromptFor(slug, c, cmd) {
    if (c.web) return `Use SerumUI's \`${slug}\` browser component (${c.file}).\n\nBuild it from the SerumUI repository root:\n\`\`\`sh\n${cmd}\n\`\`\`\n\nCopy ${c.web} into the web project, then:\n\`\`\`js\n${c.usage}\n\`\`\``;
    return `Install and use SerumUI's \`${slug}\` component (${c.file}):\n\nAgent references (exact signatures, rules, starter example):\n- SKILL.md: https://serumui.pages.dev/skills/serumui/SKILL.md\n- llms-full.txt: https://serumui.pages.dev/llms-full.txt\n- Skill install: \`npx skills add rishabhx29/serumui --skill serumui\`\n\n\`\`\`sh\n${cmd}\n\`\`\`\n\nSignature:\n\`\`\`blood\n${c.signature}\n\`\`\`\n\nUsage:\n\`\`\`blood\n${c.usage}\n\`\`\``;
  }

      function componentReferenceHTML(component, options) {
        const settings = options || {};
        const usageId = settings.ids ? ' id="usage"' : "";
        const signatureId = settings.ids ? ' id="props"' : "";
        const usageLabel = component.web ? "JavaScript" : "Blood \u2014 namespace serumui.components";
        const usageCode = component.web ? esc(component.usage) : highlight(component.usage);
        return `
          <h2${usageId}>Usage</h2>
          <div class="code-wrap"><div class="code-head"><span>${usageLabel}</span><span class="grow"></span><button class="copy-btn" data-copy="${esc(component.usage)}">Copy</button></div><pre class="code-lines">${usageCode}</pre></div>
          <h2${signatureId}>Signature &amp; parameters</h2>
          <div class="code-wrap" style="margin-bottom:14px"><div class="code-head"><span>Signature</span><span class="grow"></span><button class="copy-btn" data-copy="${esc(component.signature)}">Copy</button></div><pre>${highlight(component.signature)}</pre></div>
          <table class="api"><thead><tr><th>Parameter</th><th>Type</th><th>Description</th></tr></thead><tbody>${component.props.map((p) => `<tr><td>${esc(p[0])}</td><td>${esc(p[1])}</td><td class="muted">${esc(p[2])}</td></tr>`).join("")}</tbody></table>`;
      }
      window.SERUMUI_COMPONENT_REFERENCE = componentReferenceHTML;

      function dataGridTypeTable(title, rows) {
        return `<h3>${title}</h3><table class="api"><thead><tr><th>Field / variant</th><th>Type</th><th>Default / behavior</th></tr></thead><tbody>${rows.map((row) => {
          const cells = window.DATA_GRID_DEMOS.referenceCells(row, title);
          return `<tr><td>${esc(cells[0])}</td><td>${esc(cells[1])}</td><td class="muted">${esc(cells[2])}</td></tr>`;
        }).join("")}</tbody></table>`;
      }

      function dataGridDocsHTML(component) {
        const columns = [
          ["id", "str", "Required; stable source index used by actions and state."],
          ["label", "str", "Required visible header label."],
          ["width", "f32", "148.0"],
          ["min_width", "f32", "72.0; enforced by Resize."],
          ["sortable", "bool", "true"],
          ["filterable", "bool", "true"],
          ["filter_kind", "DataGridFilterKind", ".Text; .Number, .Date, .Set, or .Boolean selects the typed controls."],
          ["editable", "bool", "false"],
          ["resizable", "bool", "true"],
          ["movable", "bool", "true"],
          ["pin", "DataGridPin", ".None; use .Left or .Right for an initial pin."],
          ["format", "DataGridFormat", ".Auto; .Plain, .Currency, .Percent, .Boolean."],
          ["editor", "DataGridEditor", ".Auto; .Text, .Number, .Boolean, .Date, .Select."],
          ["options", "Vec<str>", "[]; allowed values when editor is .Select."]
        ];
        const rowFields = [
          ["id", "str", "Required stable row identity; IDs must be unique."],
          ["selectable", "bool", "true; disabled rows are skipped by selection actions."],
          ["cells", "Vec<DataGridValue>", "[]; index aligns with the column definition index."]
        ];
        const state = [
          ["sort_column / sort", "u64 / DataGridSort", "0 / .None; stable single-column sort."],
          ["query", "str", "\"\"; global text query."],
          ["filters / filter_specs", "Vec<str> / Vec<DataGridFilterSpec>", "Legacy per-column text plus typed operator, range, and set conditions."],
          ["filter_join / panel", "DataGridFilterJoin / DataGridPanel", ".All / .None; combine conditions and control the filter panel."],
          ["page / page_size", "u64 / u64", "0 / 25; zero size normalizes to 25."],
          ["selected", "Vec<str>", "[]; stable selected row IDs."],
          ["order / widths / pins / hidden", "Vec<u64> / Vec<f32> / Vec<DataGridPin> / Vec<bool>", "Caller-owned source order, width, pin, and visibility."],
          ["focus_row / focus_column", "str / u64", "\"\" / 0; roving grid focus."],
          ["edit_row / edit_column / edit_text / edit_error", "str / u64 / str / str", "Caller-observed edit lifecycle."],
          ["selection", "DataGridSelection", ".Multiple; also supports .None and .Single."],
          ["row_height", "f32", "36.0; default host-controlled row density."],
          ["resized_rows / row_heights", "Vec<str> / Vec<f32>", "[]; persisted overrides keyed by stable row ID."]
        ];
        const values = [
          ["DataGridValue", "Text / Integer / Number / Boolean / Date / Empty", "Typed stored values; Date accepts YYYY-MM-DD input."],
          ["DataGridSort", "None / Asc / Desc", "Cycles per source column."],
          ["DataGridEditor", "Auto / Text / Number / Boolean / Date / Select", "Basic validated editor choice."],
          ["DataGridFilterOp / Kind / Join", "Operator / typed input / All or Any", "Text, numeric, date, boolean, range, and set filtering."],
          ["DataGridFormat", "Auto / Plain / Currency / Percent / Boolean", "Presentation formatting for typed cells."]
        ];
        const actions = [
          ["Sort", "Cycle a stable single-column sort."],
          ["Query / Filter / ClearFilters", "Update global search, legacy per-column filters, and clear active conditions."],
          ["SetFilter / AddFilter / RemoveFilter", "Apply and compose type-aware conditions."],
          ["SetRangeFilter / SetFilterValues", "Apply numeric/date ranges or include/exclude sets."],
          ["SetFilterJoin / OpenPanel / ClosePanel", "Choose AND/OR behavior and open or close typed filter and column panels."],
          ["Page / PageSize", "Update pagination; the reducer clamps the page."],
          ["Select / SelectPage / ClearSelection", "Mutate stable-ID selection."],
          ["Focus", "Move the roving row/column focus target."],
          ["Edit / EditText / EditError", "Enter, update and validate the caller-owned edit."],
          ["CommitEdit / CancelEdit", "Commit or cancel the current draft."],
          ["Resize / ResizeRow / Move", "Mutate column width, stable-ID row height, or source order."],
          ["ToggleColumn / ShowAllColumns", "Hide one column or restore visibility."],
          ["Pin / AutoSize", "Move a column to the pinned edge or fit it to visible content."],
          ["Export", "Signal the host to deliver generated CSV."]
        ];
        const helpers = [
          ["DataGridValue.text(cell)", "Return the stable unformatted text representation of one typed value."],
          ["data_grid_state(columns)", "Initialize order, width, filter, and visibility vectors."],
          ["data_grid_apply(state, action, rows, columns)", "Pure reducer for all state actions; initializes missing vectors and clamps pages."],
          ["data_grid_visible_rows / data_grid_page_rows", "Resolve search, filters, stable sort, and the current page."],
          ["data_grid_formatted_value(cell, format)", "Apply Plain, Currency, Percent or Boolean presentation formatting."],
          ["data_grid_value_from_text(previous, text)", "Parse typed edit input; invalid integer, number, boolean and date values return .None."],
          ["data_grid_edit_value(column, previous, text)", "Applies typed parsing plus editor-specific Select option validation."],
          ["data_grid_csv(rows, columns, state)", "Quote visible page values and neutralize spreadsheet formula prefixes."]
        ];
        return `
          <section id="dgd-global-reference">${componentReferenceHTML(component, { ids: true })}</section>
          <section id="data-grid-types">
            <h2 id="data-grid-configuration">Configuration and state</h2>
            <p class="muted">All state is caller-owned. Initialize layout vectors with <span class="mono">data_grid_state(columns)</span>, retain stable row and column identities across refreshes, and apply every emitted action before re-rendering.</p>
            ${dataGridTypeTable("DataGridColumn", columns)}
            ${dataGridTypeTable("DataGridRow", rowFields)}
            ${dataGridTypeTable("DataGridState", state)}
            ${dataGridTypeTable("Values and supporting models", values)}
            ${dataGridTypeTable("DataGridAction", actions)}
            ${dataGridTypeTable("Public helpers", helpers)}
          </section>
          <h2 id="data-grid-behavior">Interaction and platform behavior</h2>
          <p>Arrow keys move row and column focus, Space toggles selection, Enter begins editing, Enter commits, and Escape cancels. Column resize handles also accept Left/Right Arrow, row resize handles accept Up/Down Arrow, and pointer drags preserve widths and row heights by stable IDs.</p>
          <p>The component distributes extra room across visible columns on wide viewports and proportionally compacts ordinary column counts on narrow viewports. The web showcase retains local horizontal scrolling; Blood 0.0.26 exposes only vertical scroll state, so an unusually wide native column set may clip until the host hides columns.</p>
          <p>Custom locale formatting, file downloads, clipboard writes, touch-host pointer delivery, and pointer capture remain host responsibilities. The native API supplies typed values and stable state while the host applies validated edits to source records.</p>`;
      }

  function componentHTML(slug) {
    const c = S.components[slug];
    const cat = (c.web ? S.web : S.categories).find((x) => x.items.includes(slug));
    const pageTitle = c.title;
    const pageDescription = c.description;
    const flat = c.web ? webNames() : flatNames();
    const pos = flat.indexOf(slug);
    const prev = flat[pos - 1], next = flat[pos + 1];
    const cmd = c.web ? c.build : `python registry/add.py --registry . --out src ${slug}`;
    const isBleed = BLEED_SLUGS.has(slug);
    const isDataGrid = slug === "data_grid";
    const isFlat = ["command_palette", "sheet", "plain_grid", "data_grid"].includes(slug);
    const widthStyle = previewCustomW && previewViewport === "desktop" ? ` style="width:${previewCustomW}px"` : "";
    const vpAttr = previewCustomW ? "custom" : previewViewport;
    return `
      <div class="crumb"><span>Components</span><span>/</span><span>${cat.label}</span><span>/</span><span class="on">${c.title}</span></div>
      <h1 class="page">${esc(pageTitle)}</h1>
      <p class="lead">${esc(pageDescription)}</p>
      <div class="badges"><span class="pill accent">${c.web ? c.fit : `${c.fit} · ${c.fit === "D" ? "Direct" : "Adaptable"}`}</span><span class="pill">${esc(c.file)}</span><span class="pill">Blood v0.0.28</span></div>
      ${isDataGrid ? `<div class="dgd-docs-root" id="d">${window.DATA_GRID_DEMOS ? window.DATA_GRID_DEMOS.html() : '<div class="pill">DataGrid examples unavailable</div>'}</div>` : `
      <div class="pv-toolbar" id="viewTabs">
        <div class="pv-seg">
          <button class="${!codeMode ? "on" : ""}" data-m="preview"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>Preview</button>
          <button class="${codeMode ? "on" : ""}" data-m="code"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>Code</button>
        </div>
        <div class="pv-tools-right">
          ${!codeMode ? `
          <div class="pv-icon-group" role="group" aria-label="Viewport size">
            <button type="button" class="pv-icon-btn ${vpAttr === "desktop" ? "on" : ""}" data-vp="desktop" title="Desktop (full width)" aria-label="Desktop width"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg></button>
            <button type="button" class="pv-icon-btn ${vpAttr === "tablet" ? "on" : ""}" data-vp="tablet" title="Tablet (768px)" aria-label="Tablet width"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="5" y="2.5" width="14" height="19" rx="2"/><circle cx="12" cy="18" r=".8" fill="currentColor"/></svg></button>
            <button type="button" class="pv-icon-btn ${vpAttr === "mobile" ? "on" : ""}" data-vp="mobile" title="Mobile (390px)" aria-label="Mobile width"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="7" y="2.5" width="10" height="19" rx="2"/><circle cx="12" cy="18.2" r=".8" fill="currentColor"/></svg></button>
          </div>
          <div class="pv-icon-group">
            <button type="button" class="pv-icon-btn" id="pvFullscreenBtn" title="Fullscreen preview (Esc to exit)" aria-label="Toggle fullscreen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg></button>
          </div>
          ` : ""}
          <button type="button" class="pv-ai-btn" id="pvCopyAi" title="Copy component prompt for coding agents"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Copy for AI</button>
        </div>
      </div>
      ${codeMode ? `
        <div class="code-wrap pv-code-wrap"><div class="code-head"><span>${esc(c.file)}</span><span class="grow"></span><a class="copy-btn" href="../${esc(c.file)}" target="_blank">Raw ↗</a><button class="copy-btn" id="copySource">Copy</button></div><pre class="code-lines" id="sourceCode"><span class="ln">Loading source…</span></pre></div>
      ` : `
        <div class="pv-viewport-shell" id="pvShell">
          <div class="pv-frame${previewFs ? " is-fullscreen" : ""}" id="pvFrame" data-vp="${vpAttr}"${widthStyle}>
            <span class="pv-width-pill" id="pvWidthPill">${previewCustomW ? previewCustomW + "px" : "100%"}</span>
            <button type="button" class="pv-fs-close" id="pvFsClose" aria-label="Exit fullscreen">Esc · Exit</button>
            <div class="preview-box${isBleed ? " is-bleed" : ""}">
              <button type="button" class="pv-refresh-btn" id="pvRefreshBtn" title="Reload preview" aria-label="Reload preview"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg></button>
              <div class="preview-stage ${isFlat ? "flat" : ""}" id="pvStage">${demoHTML(slug)}</div>
              <div class="preview-bar"><span>Live preview · styled by active Serum palette</span><span>${S.packs[pack].label} · ${S.packs[pack].dark ? "Dark" : "Light"}</span></div>
            </div>
            <button type="button" class="pv-resize-handle" id="pvResizeHandle" title="Drag to resize width · Double-click to reset" aria-label="Resize preview width"></button>
          </div>
        </div>
      `}
      `}
      <h2 id="installation">${c.web ? "Build" : "Installation"}</h2>
      <div class="cmd-bar"><span class="prompt">$</span><code>${cmd}</code><button class="copy-btn" data-copy="${cmd}">Copy</button></div>
      <p class="muted" style="font-size:12.5px;margin-top:10px">${c.web ? `Run it from the repository root. Then copy the <span class="mono">${c.web}</span> folder into your web project.` : `Import the copied file through <span class="mono">serumui.components</span>. The manifest is <span class="mono">registry/r/${slug}.json</span> (<a href="../registry/r/${slug}.json" target="_blank">local path ↗</a>, <a href="https://serumui.pages.dev/registry/r/${slug}.json" target="_blank">published URL ↗</a>). Components are copied into your project with no runtime dependency on SerumUI.`}</p>
      ${slug === "data_grid" ? "" : componentReferenceHTML(c, { ids: true })}
      ${slug === "data_grid" ? dataGridDocsHTML(c) : ""}
      <div class="pager">
        ${prev ? `<a href="#/components/${prev}"><div class="d">← Previous</div><div class="t">${S.components[prev].title}</div></a>` : "<div></div>"}
        ${next ? `<a class="next" href="#/components/${next}"><div class="d">Next →</div><div class="t">${S.components[next].title}</div></a>` : "<div></div>"}
      </div>`;
  }

  function templatePageHTML() {
    const totalCount = flatNames().length;
    return `
      <div class="crumb"><span>Templates</span><span>/</span><span class="on">Particle Hero</span></div>
      <h1 class="page">Particle Hero</h1>
      <p class="lead">A complete hero template built on <span class="mono">serumui.components.particle_scene</span>: one particle flock morphs through five forms — glyph, cube, sphere, heart, torus — while the statement swaps per station.</p>
      <div class="badges">
        <span class="pill accent">T · Template</span>
        <span class="pill">templates/particle-hero</span>
        <span class="pill">${totalCount} components available</span>
      </div>
      <div class="ps-tpl-page-hero" id="tplHero"><div id="tplMount"></div></div>
      <h2>What's inside</h2>
      <div class="ps-tpl-facts">
        <div class="ps-tpl-fact"><b>5 forms</b><span>Glyph, cube, sphere, heart-tree and torus targets sampled in unit space and rendered in perspective.</span></div>
        <div class="ps-tpl-fact"><b>60 fps tick</b><span>Stations auto-advance every ~4.5 seconds with burst pulses, orbit rings and drifting embers.</span></div>
        <div class="ps-tpl-fact"><b>1 component</b><span>Built on particle_scene — each shape also ships as its own standalone component.</span></div>
      </div>
      <div class="ps-tpl-files">
        <div class="ps-tpl-file"><b>templates/particle-hero/main.blood</b> · hero state, tick loop and station controls</div>
        <div class="ps-tpl-file"><b>templates/particle-hero/package.blood</b> · package manifest (ui + motion + serumui path dep)</div>
        <div class="ps-tpl-file"><b>templates/particle-hero/README.md</b> · copy and run instructions</div>
      </div>
      <h2 id="installation">Use it</h2>
      <div class="cmd-bar"><span class="prompt">$</span><code>python registry/add.py --registry . --out src particle_scene</code><button class="copy-btn" data-copy="python registry/add.py --registry . --out src particle_scene">Copy</button></div>
      <p class="muted" style="font-size:12.5px;margin-top:10px">Then copy <span class="mono">templates/particle-hero/</span> into your project (its package depends on the SerumUI package via a relative path) and run <span class="mono">blood run serum.template.particle_hero.main</span>.</p>
      <h2 id="source">Template source</h2>
      <div class="code-wrap"><div class="code-head"><span>templates/particle-hero/main.blood</span><span class="grow"></span><button class="copy-btn" id="copyTplSource">Copy</button></div><pre class="code-lines" id="tplSource"><span class="ln">Loading template source…</span></pre></div>
      <h2>Components used</h2>
      <div class="badges">
        <a class="pill accent" href="#/components/particle_scene">particle_scene</a>
        <a class="pill" href="#/components/particle_glyph">particle_glyph</a>
        <a class="pill" href="#/components/particle_cube">particle_cube</a>
        <a class="pill" href="#/components/particle_sphere">particle_sphere</a>
        <a class="pill" href="#/components/particle_heart">particle_heart</a>
        <a class="pill" href="#/components/particle_torus">particle_torus</a>
      </div>`;
  }

  function docsHTML(id) {
    const totalCount = flatNames().length;
    if (id === "introduction") return `
      <span class="eyebrow">GETTING STARTED</span><h1 class="page">Introduction</h1>
      <p class="lead">SerumUI is a copy-paste component library for the Blood programming language, built on top of official <span class="mono">pkg/ui</span> and <span class="mono">ui.kit</span>.</p>
      <h2>Why SerumUI exists</h2>
      <p class="muted">Blood v0.0.28 already ships ~24 basic widgets in <span class="mono">ui.kit</span>. What's missing is the layer above: a coherent design system, higher-level components, an examples gallery, and a registry agents can consume. SerumUI is that layer.</p>
      <div class="grid2" style="margin-top:18px">
        <div class="card"><div class="k">Agent-Ready</div><h3 style="margin-top:6px">SKILL.md, llms-full.txt &amp; add.py</h3><p>Install the <a href="../skills/serumui/SKILL.md" target="_blank" style="color:var(--accent)">SKILL.md</a> agent skill (<span class="mono">npx skills add rishabhx29/serumui --skill serumui</span>) or point your agent at <a href="../llms-full.txt" target="_blank" style="color:var(--accent)">/llms-full.txt</a> (exact signatures + starter), <a href="../llms.txt" target="_blank" style="color:var(--accent)">/llms.txt</a>, or <a href="../registry.json" target="_blank" style="color:var(--accent)">/registry.json</a>. Zero runtime dependency on SerumUI.</p></div>
        <div class="card"><div class="k">Architecture</div><h3 style="margin-top:6px">Message-driven draw helpers</h3><p>Components are <span class="mono">fn draw&lt;Msg&gt;(mut v: ui.View&lt;Msg&gt;, ...)</span> functions with frame-stable keys, typed messages, and <span class="mono">pkg/motion</span> springs. No JSX, no DOM, no CSS.</p></div>
      </div>
      <h2>What's included</h2>
      <table class="api"><thead><tr><th>Layer</th><th>Files</th><th>Contents</th></tr></thead><tbody>
        <tr><td>Theme</td><td class="muted">src/{tokens,theme,motion}.blood</td><td class="muted">6 packs, 17 semantic color roles, hairlines, hover pairs, motion helpers</td></tr>
        <tr><td>Components</td><td class="muted">src/components/*.blood</td><td class="muted">${totalCount} components across ${S.categories.length} categories, 19 headless tests</td></tr>
        <tr><td>Gallery</td><td class="muted">gallery/src/main.blood</td><td class="muted">Native Blood window app with 3 tabs and live theme switching</td></tr>
        <tr><td>Registry</td><td class="muted">registry/**, skills/**</td><td class="muted">${totalCount} JSON manifests, SKILL.md, llms-full.txt, add.py installer, OpenAPI spec</td></tr>
      </tbody></table>
      <h2>Pre-alpha warning</h2>
      <p class="muted">Blood is pre-1.0 with no backward compatibility guarantees, an experimental Windows backend, and unaudited crypto/TLS. SerumUI targets <span class="mono">v0.0.28</span>, so pin your toolchain and expect API churn.</p>`;
    if (id === "installation") return `
      <span class="eyebrow">GETTING STARTED</span><h1 class="page">Installation</h1>
      <p class="lead">Set up the Blood v0.0.28 toolchain, then copy only the components you need into your own package.</p>
      <h2>1. Install Blood v0.0.28</h2>
      <div class="code-wrap"><div class="code-head"><span>shell</span><span class="grow"></span><button class="copy-btn" data-copy="curl -fsSL https://github.com/anomalyco/blood/releases/download/v0.0.28/blood-0.0.28-windows-x86_64.zip -o blood.zip">Copy</button></div><pre>curl -fsSL https://github.com/anomalyco/blood/releases/download/v0.0.28/blood-0.0.28-windows-x86_64.zip -o blood.zip
unzip blood.zip -d blood
./blood/bin/blood.exe --version</pre></div>
      <p class="muted" style="font-size:12.5px;margin-top:10px">Native compile and test require Clang 16+ and Windows SDK / MSVC Build Tools. <span class="mono">blood check</span> and <span class="mono">blood lint</span> work without them.</p>
      <h2>2. Add SerumUI components</h2>
      <div class="cmd-bar"><span class="prompt">$</span><code>python registry/add.py --registry . --out src button tabs ruler</code><button class="copy-btn" data-copy="python registry/add.py --registry . --out src button tabs ruler">Copy</button></div>
      <p class="muted" style="font-size:12.5px;margin-top:10px">The installer always pulls <span class="mono">src/tokens.blood</span>, <span class="mono">src/theme.blood</span> and <span class="mono">src/motion.blood</span>, plus the source files of the selected components. List everything with <span class="mono">--list</span>.</p>
      <h2>Or install the agent skill (SKILL.md)</h2>
      <div class="cmd-bar"><span class="prompt">$</span><code>npx skills add rishabhx29/serumui --skill serumui</code><button class="copy-btn" data-copy="npx skills add rishabhx29/serumui --skill serumui">Copy</button></div>
      <p class="muted" style="font-size:12.5px;margin-top:10px">Gives Claude Code, Codex, OpenCode, and T3 Code exact Blood signatures and wiring rules. Direct links: <a href="../skills/serumui/SKILL.md" target="_blank" style="color:var(--accent)">/skills/serumui/SKILL.md</a> · <a href="../llms-full.txt" target="_blank" style="color:var(--accent)">/llms-full.txt</a> · <a href="../llms.txt" target="_blank" style="color:var(--accent)">/llms.txt</a>.</p>
      <h2>3. Declare dependencies</h2>
      <div class="code-wrap"><div class="code-head"><span>package.blood</span><span class="grow"></span><button class="copy-btn" data-copy="Dep { name: &quot;ui&quot;, source: .Blood, allow_ffi: true, allow_callbacks: [&quot;blood_ui_live_relayout_cb&quot;] }
Dep { name: &quot;motion&quot;, source: .Blood }
Dep { name: &quot;ui.authority&quot;, source: .Blood }
Dep { name: &quot;ui.tokens&quot;, source: .Blood }">Copy</button></div><pre>${highlight(`Dep { name: "ui", source: .Blood, allow_ffi: true, allow_callbacks: ["blood_ui_live_relayout_cb"] }\nDep { name: "motion", source: .Blood }\nDep { name: "ui.authority", source: .Blood }\nDep { name: "ui.tokens", source: .Blood }`)}</pre></div>
      <h2>4. Verify</h2>
      <div class="code-wrap"><pre>blood pkg lock
blood check
blood lint
blood test</pre></div>
      <p class="muted" style="font-size:12.5px;margin-top:10px">Tip: start with the theme packs on the <a href="#/docs/theming" style="color:var(--accent)">Theming</a> page and use the dropdown in the header to preview all six live.</p>`;
    if (id === "theming") return `
      <span class="eyebrow">GETTING STARTED</span><h1 class="page">Theming</h1>
      <p class="lead">Six Blood-family palettes, each exposing the same 17 semantic color roles through one <span class="mono">serumui.Palette</span> struct.</p>
      <h2 id="theme-packs">Use the header switcher</h2>
      <p class="muted">The accent dot in the top bar switches this entire site live. Every demo above is styled with the exact hex values from <span class="mono">src/tokens.blood</span>.</p>
      <div class="pal-grid" style="margin-top:20px">
        ${Object.entries(S.packs).map(([key, p]) => {
          const isAct = key === pack;
          return `<div class="pal-card ${isAct ? "is-active" : ""}" data-pack-card="${key}">
            <div class="pal-head">
              <div class="pal-title-row">
                <i class="pal-dot" style="background:${p.colors.accent}"></i>
                <h3>${p.label}</h3>
                <span class="pal-mode">${p.dark ? "DARK" : "LIGHT"}</span>
                <span class="pal-active-tag ${isAct ? "" : "hidden"}">Active</span>
              </div>
              <button class="btn secondary sm pal-apply-btn" data-pack="${key}">${isAct ? "Active" : "Apply"}</button>
            </div>
            <div class="pal-swatches">
              ${["bg", "surface", "raised", "accent", "text", "ok", "warn", "danger"].map((k) => {
                const hex = p.colors[k];
                return `<button type="button" class="pal-sw" data-copy-hex="${hex}" title="Copy ${k}: ${hex}">
                  <span class="pal-chip" style="background:${hex}"></span>
                  <span class="pal-meta">
                    <span class="pal-nm">${k}</span>
                    <span class="pal-hx">${hex}</span>
                  </span>
                </button>`;
              }).join("")}
            </div>
          </div>`;
        }).join("")}
      </div>
      <h2 id="blood-code">In your Blood code</h2>
      <div class="code-wrap"><div class="code-head"><span>Blood · serumui.palette</span><span class="grow"></span><button class="copy-btn" data-copy="let p = serumui.palette(ui.tokens.Theme.Dark, serumui.Pack.CrimsonNocturne)">Copy</button></div><pre class="code-lines">${highlight(`let p = serumui.palette(ui.tokens.Theme.Dark, serumui.Pack.CrimsonNocturne)\n// Pack.CrimsonNocturne in Light mode resolves to ArterialLight\n// Other packs always return their own ladder\n\nserumui.components.button(mut v, "cta", "Deploy",\n    ButtonSpec { kind: .Primary }, p, .Deploy)`)}</pre></div>
      <h2 id="token-ref">Token reference</h2>
      <table class="api"><thead><tr><th>Field</th><th>Role</th><th>Crimson Nocturne</th></tr></thead><tbody>
        ${[["bg", "Window background", "#080b0f"], ["sunken", "Recessed track / scrim", "#080b0f"], ["surface", "Card & panel surface", "#15191e"], ["raised", "Elevated overlay", "#1d2126"], ["selected", "Active / hover surface", "#232930"], ["border", "Hairline border", "#2b323b"], ["subtle", "40% alpha hairline", "rgba(43,50,59,.40)"], ["text", "Primary text", "#dee2e7"], ["muted", "Secondary text", "#9a9fa6"], ["faint", "Captions & ticks", "#73787f"], ["accent", "Blood red", "#e8605b"], ["accent_soft", "14% accent over surface", "over_srgb"], ["link", "Hyperlink", "#93baed"], ["ok", "Success", "#7ccd8e"], ["warn", "Warning", "#e0ae57"], ["danger", "Destructive", "#fb9890"], ["border_w", "Border width (pt)", "1.0 (2.0 in HighContrast)"]].map((r) => `<tr><td>${r[0]}</td><td class="muted">${r[1]}</td><td class="mono">${r[2]}</td></tr>`).join("")}
      </tbody></table>`;
    return `
      <span class="eyebrow">GETTING STARTED</span><h1 class="page">Registry &amp; CLI</h1>
      <p class="lead">SerumUI ships a copy-paste registry, <span class="mono">SKILL.md</span>, and <span class="mono">llms-full.txt</span> so both humans and coding agents can discover and wire components accurately.</p>
      <h2>Agent Skill (SKILL.md)</h2>
      <div class="cmd-bar"><span class="prompt">$</span><code>npx skills add rishabhx29/serumui --skill serumui</code><button class="copy-btn" data-copy="npx skills add rishabhx29/serumui --skill serumui">Copy</button></div>
      <p class="muted" style="font-size:12.5px;margin-top:10px">Or point your coding agent directly at <a href="../skills/serumui/SKILL.md" target="_blank" style="color:var(--accent)">/skills/serumui/SKILL.md</a> or <a href="../llms-full.txt" target="_blank" style="color:var(--accent)">/llms-full.txt</a> (exact signatures for all ${totalCount} components, working starter example, and Blood rules).</p>
      <div class="code-wrap" style="margin-top:12px"><div class="code-head"><span>Prompt for your agent</span><span class="grow"></span><button class="copy-btn" data-copy="Read https://serumui.pages.dev/llms-full.txt and build a Blood UI using button, tabs, and text_editor.">Copy</button></div><pre>Read https://serumui.pages.dev/llms-full.txt and build a Blood UI using button, tabs, and text_editor.</pre></div>
      <h2>Endpoints</h2>
      <table class="api"><thead><tr><th>Path</th><th>Purpose</th></tr></thead><tbody>
        <tr><td><a href="../skills/serumui/SKILL.md" target="_blank" style="color:var(--accent)">/skills/serumui/SKILL.md</a></td><td class="muted">Drop-in agent skill for Claude Code, Codex, OpenCode, and T3 Code</td></tr>
        <tr><td><a href="../llms-full.txt" target="_blank" style="color:var(--accent)">/llms-full.txt</a></td><td class="muted">Full agent reference: exact signatures, starter example, and Blood rules</td></tr>
        <tr><td><a href="../llms.txt" target="_blank" style="color:var(--accent)">/llms.txt</a></td><td class="muted">Compact agent-facing index with component summaries and install instructions</td></tr>
        <tr><td><a href="../registry.json" target="_blank" style="color:var(--accent)">/registry.json</a></td><td class="muted">Index of all ${totalCount} components, version, namespace</td></tr>
        <tr><td>/registry/r/{name}.json</td><td class="muted">Per-component manifest: files, requires, category, bloodFit</td></tr>
        <tr><td><a href="../registry/openapi.json" target="_blank" style="color:var(--accent)">/registry/openapi.json</a></td><td class="muted">OpenAPI 3.1 description of the registry endpoints</td></tr>
        <tr><td><a href="../registry/add.py" target="_blank" style="color:var(--accent)">/registry/add.py</a></td><td class="muted">Working copy-paste installer (local dir or remote URL)</td></tr>
      </tbody></table>
      <h2>Install</h2>
      <div class="cmd-bar"><span class="prompt">$</span><code>python registry/add.py --registry . --out src button stat_card tabs</code><button class="copy-btn" data-copy="python registry/add.py --registry . --out src button stat_card tabs">Copy</button></div>
      <div class="code-wrap" style="margin-top:14px"><div class="code-head"><span>List available components</span><span class="grow"></span><button class="copy-btn" data-copy="python registry/add.py --registry . --list">Copy</button></div><pre>$ python registry/add.py --registry . --list
${flatNames().join(" · ")}</pre></div>
      <h2>Manifest example</h2>
      <div class="code-wrap"><div class="code-head"><span>registry/r/button.json</span><span class="grow"></span><button class="copy-btn" id="copyManifest">Copy</button></div><pre id="manifestCode">Loading manifest…</pre></div>
      <h2>Agent discovery</h2>
      <p class="muted">Point your coding agent at <a href="../skills/serumui/SKILL.md" target="_blank" style="color:var(--accent)">/skills/serumui/SKILL.md</a>, <a href="../llms-full.txt" target="_blank" style="color:var(--accent)">/llms-full.txt</a>, <a href="../llms.txt" target="_blank" style="color:var(--accent)">/llms.txt</a>, or <a href="../registry/openapi.json" target="_blank" style="color:var(--accent)">/registry/openapi.json</a>. Each manifest names the exact <span class="mono">.blood</span> files to copy and the official dependencies (<span class="mono">ui</span>, <span class="mono">motion</span>) required.</p>`;
  }

  function tocHTML(route) {
    if (route.type === "templates") return `<div class="toc-title">On this page</div><a data-to="tplHero">Live preview</a><a data-to="installation">Use it</a><a data-to="source">Template source</a>`;
    if (route.type === "featured") return `<div class="toc-title">Featured</div>${FEATURED_SHOWCASE.map((item) => `<a data-to="feat-${item.slug}">${S.components[item.slug]?.title || item.slug}</a>`).join("")}`;
    if (route.type === "component") return `<div class="toc-title">On this page</div><a data-to="viewTabs">Preview</a><a data-to="installation">Installation</a><a data-to="usage">Usage</a><a data-to="props">Signature &amp; parameters</a>`;
    if (route.type === "docs" && route.id === "theming") return `<div class="toc-title">On this page</div><a data-to="theme-packs">Theme packs</a><a data-to="blood-code">In your Blood code</a><a data-to="token-ref">Token reference</a>`;
    return "";
  }

  function parseRoute() {
    const h = location.hash || "#/";
    if (h === "#/templates" || h === "#/templates/" || h === "#/templates/particle-hero") return { type: "templates" };
    if (h === "#/components" || h === "#/components/" || h === "#/components/featured") return { type: "featured" };
    let m = h.match(/^#\/components\/([a-z_]+)$/);
    if (m && S.components[m[1]]) return { type: "component", slug: m[1] };
    m = h.match(/^#\/docs\/([a-z_]+)$/);
    if (m && S.docs[m[1]]) return { type: "docs", id: m[1] };
    return { type: "home" };
  }

  // Sidebar position and filter survive reloads (per tab) and anything that resets the scroller.
  // navTop is the position in the unfiltered list; scrolling a filtered list doesn't change it.
  const NAV_KEY = "serumui.nav";
  let navTop = 0;
  const saveNav = () => sessionStorage.setItem(NAV_KEY, JSON.stringify({ top: navTop, filter }));

  function loadNav() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(NAV_KEY));
      navTop = Number(saved?.top) || 0;
      filter = typeof saved?.filter === "string" ? saved.filter : "";
    } catch (_) {}
  }

  function markActiveNav(route) {
    $$(".nav-item").forEach((b) => b.classList.toggle("on", b.dataset.h === location.hash || (route.type === "featured" && b.dataset.h === "#/components/featured")));
  }

  function render() {
    const route = parseRoute();
    const isHome = route.type === "home";
    document.body.classList.toggle("is-home", isHome);
    document.body.classList.toggle("is-component", route.type === "component");
    if ((route.type !== "component" || codeMode) && previewFs) {
      previewFs = false;
      document.body.classList.remove("pv-is-fs");
    }

    const view = $("#view");
    if (demoCleanup) { demoCleanup(); demoCleanup = null; }
    if (homeCleanup) { homeCleanup(); homeCleanup = null; }

    if (isHome) view.innerHTML = homeHTML();
    else if (route.type === "templates") view.innerHTML = templatePageHTML();
    else if (route.type === "featured") view.innerHTML = featuredPageHTML();
    else if (route.type === "docs") view.innerHTML = docsHTML(route.id);
    else view.innerHTML = componentHTML(route.slug);

    $("#toc").innerHTML = tocHTML(route);
    $$("#toc a[data-to]").forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault();
      document.getElementById(a.dataset.to)?.scrollIntoView({ behavior: "smooth" });
    }));
    const componentHash = route.type === "component" ? `#/components/${route.slug}` : location.hash;
    $$(".nav-item").forEach((b) => b.classList.toggle("on", b.dataset.h === componentHash || (route.type === "featured" && b.dataset.h === "#/components/featured")));
    if (!filter && !$("#side").scrollTop) $("#side").scrollTop = navTop;
    $$(".topnav a").forEach((a) => {
      const k = a.dataset.k;
      const on = (route.type === "home" && k === "home")
        || ((route.type === "component" || route.type === "featured") && k === "components")
        || (route.type === "templates" && k === "templates")
        || (route.type === "docs" && route.id === "theming" && k === "theming")
        || (route.type === "docs" && route.id === "registry" && k === "registry")
        || (route.type === "docs" && route.id !== "theming" && route.id !== "registry" && k === "docs");
      a.classList.toggle("on", on);
    });
    $("#side").classList.remove("open");
    bindCopies(view);

    if (isHome) {
      bindHome(view);
    } else if (route.type === "featured") {
      demoCleanup = mountFeaturedDemos(view);
    } else if (route.type === "templates") {
      const holder = $("#tplMount");
      if (holder && window.V04_DEMOS && window.V04_DEMOS.particle_hero_template) {
        holder.innerHTML = window.V04_DEMOS.particle_hero_template.html();
        const root = holder.firstElementChild;
        const cleanup = window.V04_DEMOS.particle_hero_template.mount(root, () => {});
        if (typeof cleanup === "function") demoCleanup = cleanup;
      }
      fetch("../templates/particle-hero/main.blood").then((r) => r.text()).then((t) => { const el = $("#tplSource"); if (el) el.innerHTML = highlight(t); }).catch(() => { const el = $("#tplSource"); if (el) el.textContent = "Source unavailable (open via local HTTP server)."; });
      $("#copyTplSource")?.addEventListener("click", (e) => fetch("../templates/particle-hero/main.blood").then((r) => r.text()).then((t) => toastCopy(e.currentTarget, t)));
    } else if (route.type === "component") {
      $$("#viewTabs button[data-m]").forEach((b) => b.addEventListener("click", () => { codeMode = b.dataset.m === "code"; render(); }));
      const aiBtn = $("#pvCopyAi");
      if (aiBtn) {
        const c = S.components[route.slug];
        const cmd = c.web ? c.build : `python registry/add.py --registry . --out src ${route.slug}`;
        aiBtn.addEventListener("click", () => toastCopy(aiBtn, aiPromptFor(route.slug, c, cmd)));
      }
      if (codeMode && route.slug !== "data_grid") {
        const c = S.components[route.slug];
        fetch("../" + c.file).then((r) => r.text()).then((t) => { $("#sourceCode").innerHTML = highlight(t); }).catch(() => { $("#sourceCode").textContent = "Source unavailable (open via local HTTP server)."; });
        $("#copySource").addEventListener("click", (e) => fetch("../" + c.file).then((r) => r.text()).then((t) => toastCopy(e.currentTarget, t)));
      } else {
        bindDemo(route.slug);
        const frame = $("#pvFrame");
        const shell = $("#pvShell");
        const stage = $("#pvStage");
        const widthPill = $("#pvWidthPill");
        const refreshBtn = $("#pvRefreshBtn");
        const fsBtn = $("#pvFullscreenBtn");
        const fsClose = $("#pvFsClose");
        const handle = $("#pvResizeHandle");

        const zoom = window.PreviewZoom.bind(frame);
        const setFs = (on) => {
          previewFs = !!on;
          frame?.classList.toggle("is-fullscreen", previewFs);
          document.body.classList.toggle("pv-is-fs", previewFs);
          zoom.reset();
          setTimeout(() => window.dispatchEvent(new Event("resize")), 40);
        };
        const onFsKey = (e) => { if (e.key === "Escape" && previewFs) setFs(false); };
        document.addEventListener("keydown", onFsKey);
        fsBtn?.addEventListener("click", () => setFs(!previewFs));
        fsClose?.addEventListener("click", () => setFs(false));
        // a re-render while fullscreen (e.g. back/forward) must restore the body class that hides the header
        if (previewFs) setFs(true);

        $$("#viewTabs [data-vp]").forEach((btn) => btn.addEventListener("click", () => {
          previewViewport = btn.dataset.vp;
          previewCustomW = null;
          if (frame) {
            frame.dataset.vp = previewViewport;
            frame.style.width = "";
          }
          $$("#viewTabs [data-vp]").forEach((x) => x.classList.toggle("on", x === btn));
          setTimeout(() => window.dispatchEvent(new Event("resize")), 240);
        }));

        refreshBtn?.addEventListener("click", () => {
          refreshBtn.classList.remove("spin");
          void refreshBtn.offsetWidth;
          refreshBtn.classList.add("spin");
          const prevD = $("#d");
          if (prevD && prevD._cleanup) { try { prevD._cleanup(); } catch (_) {} }
          if (stage) stage.innerHTML = demoHTML(route.slug);
          bindDemo(route.slug);
          setTimeout(() => refreshBtn.classList.remove("spin"), 440);
        });

        let dragOff = null;
        const onResizeMove = (e) => {
          if (!dragOff || !frame || !shell) return;
          const maxW = Math.max(360, shell.clientWidth);
          const w = Math.round(Math.min(maxW, Math.max(340, dragOff.startW + (e.clientX - dragOff.startX) * 2)));
          previewCustomW = w;
          frame.dataset.vp = "custom";
          frame.style.width = w + "px";
          if (widthPill) widthPill.textContent = w + "px";
          $$("#viewTabs [data-vp]").forEach((x) => x.classList.remove("on"));
        };
        const onResizeEnd = () => {
          if (!dragOff) return;
          dragOff = null;
          frame?.classList.remove("is-resizing");
          window.removeEventListener("pointermove", onResizeMove);
          window.removeEventListener("pointerup", onResizeEnd);
          window.dispatchEvent(new Event("resize"));
        };
        handle?.addEventListener("pointerdown", (e) => {
          if (!frame || previewFs) return;
          e.preventDefault();
          dragOff = { startX: e.clientX, startW: frame.getBoundingClientRect().width };
          frame.classList.add("is-resizing");
          if (widthPill) widthPill.textContent = Math.round(dragOff.startW) + "px";
          window.addEventListener("pointermove", onResizeMove);
          window.addEventListener("pointerup", onResizeEnd);
        });
        handle?.addEventListener("dblclick", () => {
          previewCustomW = null;
          previewViewport = "desktop";
          if (frame) { frame.dataset.vp = "desktop"; frame.style.width = ""; }
          $$("#viewTabs [data-vp]").forEach((x) => x.classList.toggle("on", x.dataset.vp === "desktop"));
          setTimeout(() => window.dispatchEvent(new Event("resize")), 240);
        });

        demoCleanup = () => {
          zoom.destroy();
          document.removeEventListener("keydown", onFsKey);
          window.removeEventListener("pointermove", onResizeMove);
          window.removeEventListener("pointerup", onResizeEnd);
          document.body.classList.remove("pv-is-fs");
          const d = $("#d"); if (d && d._cleanup) d._cleanup();
        };
      }
    } else if (route.type === "docs" && route.id === "registry") {
      fetch("../registry/r/button.json").then((r) => r.text()).then((t) => {
        $("#manifestCode").textContent = JSON.stringify(JSON.parse(t), null, 2);
        $("#copyManifest")?.addEventListener("click", (e) => toastCopy(e.currentTarget, $("#manifestCode").textContent));
      }).catch(() => { $("#manifestCode").textContent = "Manifest unavailable (open via local HTTP server)."; });
    }

    $$("[data-pack]", view).forEach((b) => b.addEventListener("click", () => applyPack(b.dataset.pack)));
    $$("[data-copy-hex]", view).forEach((b) => b.addEventListener("click", () => {
      const hex = b.dataset.copyHex;
      const hxEl = $(".pal-hx", b);
      if (navigator.clipboard) navigator.clipboard.writeText(hex).catch(() => {});
      if (hxEl) {
        hxEl.textContent = "copied";
        b.classList.add("is-copied");
        setTimeout(() => {
          hxEl.textContent = hex;
          b.classList.remove("is-copied");
        }, 1200);
      }
    }));
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function searchItems() {
    return [
      { title: "Particle Hero", sub: "Templates", h: "#/templates" },
      ...Object.entries(S.docs).map(([id, d]) => ({ title: d.title, sub: d.group, h: "#/docs/" + id })),
      ...[flatNames(), webNames()].flat().map((slug) => ({ title: S.components[slug].title, sub: "Components · " + S.components[slug].category, h: "#/components/" + slug }))
    ];
  }
  function renderCmd() {
    const q = $("#cmdInput").value.toLowerCase();
    const hits = searchItems().filter((x) => (x.title + " " + x.sub).toLowerCase().includes(q)).slice(0, 10);
    cmdIdx = Math.min(cmdIdx, Math.max(0, hits.length - 1));
    $("#cmdResults").innerHTML = hits.length ? hits.map((x, i) => `<div class="cmd-item ${i === cmdIdx ? "sel" : ""}" data-h="${x.h}"><span>${x.title}</span><span class="meta">${x.sub}</span></div>`).join("") : `<div style="padding:14px;color:var(--faint);font-size:12px">No results</div>`;
    $$("#cmdResults .cmd-item").forEach((el) => el.addEventListener("click", () => { location.hash = el.dataset.h; closeCmd(); }));
  }
  function openCmd() { cmdOpen = true; cmdIdx = 0; $("#cmdInput").value = ""; $("#cmdScrim").classList.add("open"); renderCmd(); setTimeout(() => $("#cmdInput").focus(), 10); }
  function closeCmd() { cmdOpen = false; $("#cmdScrim").classList.remove("open"); }

  function renderNavOnly() {
    const side = $("#side");
    const pos = $("#sideFilter") ? $("#sideFilter").selectionStart : 0;
    side.innerHTML = navHTML();
    markActiveNav(parseRoute());
    const inp = $("#sideFilter");
    inp.focus(); inp.setSelectionRange(pos, pos);
    inp.addEventListener("input", (e) => { filter = e.target.value; renderNavOnly(); });
    if (!filter) side.scrollTop = navTop;
    saveNav();
  }

  function init() {
    const sp = $("#searchPlaceholder");
    if (sp) sp.textContent = `Search (${flatNames().length}) ⌘K`;
    const ci = $("#cmdInput");
    if (ci) ci.placeholder = `Search ${flatNames().length} components, docs, and themes…`;
    $("#packMenu").innerHTML = Object.entries(S.packs).map(([k, p]) =>
      `<button data-pack="${k}" class="${k === pack ? "on" : ""}"><i class="swatch-dot" style="background:${p.colors.accent}"></i><span>${p.label}</span><span class="meta">${p.dark ? "dark" : "light"}</span></button>`
    ).join("");
    loadNav();
    $("#side").innerHTML = navHTML();
    // A hidden sidebar (home page) reports 0, which must not overwrite the saved position.
    $("#side").addEventListener("scroll", (e) => { if (e.target.clientHeight && !filter) { navTop = e.target.scrollTop; saveNav(); } }, { passive: true });
    $("#sideFilter").addEventListener("input", (e) => { filter = e.target.value; renderNavOnly(); });
    $("#side").addEventListener("click", (e) => {
      const b = e.target.closest("[data-h]");
      if (b) location.hash = b.dataset.h;
    });
    $("#packBtn").addEventListener("click", (e) => { e.stopPropagation(); $("#packMenu").classList.toggle("hidden"); });
    $$(".pack-menu button").forEach((b) => b.addEventListener("click", () => { applyPack(b.dataset.pack); $("#packMenu").classList.add("hidden"); }));
    document.addEventListener("click", (e) => { if (!e.target.closest(".pack-wrap")) $("#packMenu").classList.add("hidden"); });
    $("#modeBtn").addEventListener("click", () => applyPack(pack === "ArterialLight" ? "CrimsonNocturne" : "ArterialLight"));
    $("#searchTrigger").addEventListener("click", openCmd);
    $("#menuBtn").addEventListener("click", () => $("#side").classList.toggle("open"));
    $("#cmdClose").addEventListener("click", closeCmd);
    $("#cmdScrim").addEventListener("click", (e) => { if (e.target.id === "cmdScrim") closeCmd(); });
    $("#cmdInput").addEventListener("input", () => { cmdIdx = 0; renderCmd(); });
    window.addEventListener("scroll", () => {
      $("#topHeader")?.classList.toggle("scrolled", window.scrollY > 18);
    }, { passive: true });
    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); cmdOpen ? closeCmd() : openCmd(); }
      if (e.key === "Escape" && cmdOpen) closeCmd();
      if (cmdOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
        e.preventDefault();
        const n = $$("#cmdResults .cmd-item").length || 1;
        cmdIdx = (cmdIdx + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
        renderCmd();
      }
      if (cmdOpen && e.key === "Enter") { const el = $$("#cmdResults .cmd-item")[cmdIdx]; if (el) { location.hash = el.dataset.h; closeCmd(); } }
    });
    $$(".ft-pack-link").forEach((b) => b.addEventListener("click", () => applyPack(b.dataset.pack)));
    $("#backToTop")?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    const fm = $("#footerMonolith"), fmw = $("#fmWord");
    if (fm && fmw) {
      fm.addEventListener("pointermove", (e) => {
        const r = fmw.getBoundingClientRect();
        fmw.style.setProperty("--fx", (e.clientX - r.left) + "px");
        fmw.style.setProperty("--fy", (e.clientY - r.top) + "px");
      });
    }
    const sc = $("#ghStarCount");
    if (sc) {
      const cached = sessionStorage.getItem("serumui.stars");
      const showStars = (n) => { if (typeof n === "number" && !Number.isNaN(n)) { sc.textContent = String(n); sc.classList.remove("hidden"); } };
      if (cached !== null) showStars(+cached);
      else fetch("https://api.github.com/repos/rishabhx29/serumui").then((r) => r.ok ? r.json() : null).then((d) => {
        if (d && typeof d.stargazers_count === "number") {
          sessionStorage.setItem("serumui.stars", String(d.stargazers_count));
          showStars(d.stargazers_count);
        }
      }).catch(() => {});
    }
    window.addEventListener("hashchange", render);
    applyPack(pack);
    render();
  }

  document.addEventListener("DOMContentLoaded", init);
})();

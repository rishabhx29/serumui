<div align="center">

<a href="https://serumbits.pages.dev">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="site/assets/icon-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="site/assets/icon-light.svg">
    <img src="site/assets/icon-dark.svg" alt="SerumUI mark" width="76" height="76">
  </picture>
</a>

# SerumUI

**Native, copy-paste UI component library and registry for the [Blood](https://blood-lang.org) programming language.**

151 components built on `pkg/ui` and `ui.kit` &middot; 6 Blood-family palettes &middot; Zero CSS dependencies

<br>

[![Blood v0.0.30](https://img.shields.io/badge/Blood-v0.0.30-e8605b?style=flat-square&labelColor=080b0f)](https://github.com/anomalyco/blood/releases/tag/v0.0.30)
[![Components](https://img.shields.io/badge/Components-151-dee2e7?style=flat-square&labelColor=080b0f)](https://serumbits.pages.dev/c/buttons/)
[![Palettes](https://img.shields.io/badge/Palettes-6-e8605b?style=flat-square&labelColor=080b0f)](https://serumbits.pages.dev/get-started/theming/)
[![License: MIT](https://img.shields.io/badge/License-MIT-7ccd8e?style=flat-square&labelColor=080b0f)](LICENSE)

<br>

[**Live Showcase**](https://serumbits.pages.dev) &nbsp;&middot;&nbsp;
[**Components**](https://serumbits.pages.dev/c/buttons/) &nbsp;&middot;&nbsp;
[**Docs**](https://serumbits.pages.dev/get-started/introduction/) &nbsp;&middot;&nbsp;
[**Palettes**](https://serumbits.pages.dev/get-started/theming/) &nbsp;&middot;&nbsp;
[**Templates**](https://serumbits.pages.dev/templates/) &nbsp;&middot;&nbsp;
[**`SKILL.md`**](https://serumbits.pages.dev/skills/serumui/SKILL.md) &nbsp;&middot;&nbsp;
[**`llms-full.txt`**](https://serumbits.pages.dev/llms-full.txt) &nbsp;&middot;&nbsp;
[**`llms.txt`**](https://serumbits.pages.dev/llms.txt) &nbsp;&middot;&nbsp;
[**Registry**](https://serumbits.pages.dev/get-started/registry/)

<br>

<a href="https://serumbits.pages.dev">
  <img src="site/og-image.png" alt="SerumUI interactive showcase preview" width="100%">
</a>

<br>

[![Listed on blood.so](https://blood.so/badges/rishabhx29--serumui.svg)](https://blood.so/project/rishabhx29--serumui/)
[![Listed on Built with Blood](https://builtwithblood.com/badge/rishabhx29/serumui)](https://builtwithblood.com/p/rishabhx29/serumui)
[![Listed on blood-apps.org](https://blood-apps.org/badges/rishabhx29/serumui.svg)](https://blood-apps.org/projects/rishabhx29/serumui)

</div>

---

## Overview

SerumUI brings the copy-paste component ownership model to native Blood applications. Every component is a typed `fn(mut v: ui.View<Msg>, ...)` draw helper written in pure Blood using `ui.Style` tracks and `pkg/motion` springs — no CSS, no DOM wrapper, and no runtime dependency on SerumUI.

- **Desktop:** renders natively on the GPU through Blood's `pkg/ui` backends.
- **Web:** runs through `ui.web` in WebAssembly with a lightweight DOM bridge for text input and accessibility.
- **Showcase:** [`serumbits.pages.dev`](https://serumbits.pages.dev) provides an interactive browser preview so you can inspect components, templates and shaders and swap palettes before compiling.

> **Compatibility:** SerumUI targets **Blood `v0.0.30`**. Blood is pre-1.0 software with breaking changes expected before 1.0, and Windows `pkg/ui` support remains experimental. Verify changes against headless scene tests (`blood test`), `ui.web`, and macOS/Linux CI.
>
> **Automatic upgrades:** a scheduled GitHub workflow checks for new Blood releases, updates `package.lock`, applies Blood's bundled `blood rewrite` migrations, syncs docs/registry/site, verifies with `blood check`/`blood test`, and opens (and merges when green) a PR — with an automated agent repair loop for breaking changes the rewrite rules miss. See [`docs/UPGRADING.md`](docs/UPGRADING.md) or run `python3 scripts/blood_upgrade.py --check` locally.

---

## Installation

### Option 1 — Add the package

```sh
blood pkg add github:rishabhx29/serumui
```

### Option 2 — Copy only what you need (`registry/add.py`)

Requires Python 3 and zero third-party packages.

```sh
blood pkg add ui --allow-ffi --allow-callback blood_ui_live_relayout_cb
blood pkg add motion
blood pkg add ui.authority
blood pkg add ui.tokens

# From a remote registry
python3 registry/add.py --registry https://serumbits.pages.dev --out ./src button tabs text_editor markdown_editor

# From a local checkout
python3 registry/add.py --registry . --out ./src button stat_card spotlight_card
python3 registry/add.py --list
```

### Option 3 — Install with a coding agent

Point OpenCode, Claude Code, Codex, or another coding agent at [`llms-full.txt`](https://serumbits.pages.dev/llms-full.txt) (exact signatures + working starter) or install the [`SKILL.md`](skills/serumui/SKILL.md) skill:

```text
Read https://serumbits.pages.dev/llms-full.txt and build a Blood UI using button, tabs, and text_editor.
```

```sh
npx skills add rishabhx29/serumui --skill serumui
```

---

## Usage

Pick one of the six `serumui.Pack` palettes and pass it into any component draw helper:

```blood
let p = serumui.palette(ui.tokens.Theme.Dark, .CrimsonNocturne)

serumui.components.button(
    mut v, "publish", "Publish",
    serumui.components.ButtonSpec { kind: .Primary, size: .Md },
    p, .Publish
)
```

For multiline editing, `text_editor` and `markdown_editor` bind directly to Blood's authoritative `ui.SharedDocument` and `View.editor` (`ui.EditorSpec`). Both take an `on_edit` callback that receives `ui.EditorChange` values; apply them in your host with `doc.apply_change(change)`:

```blood
serumui.components.text_editor(
    mut v, "notes", "Notes",
    s.doc, s.pane, s.text,
    serumui.components.TextEditorConfig.default(),
    p,
    .Edited
)
```

For dense application data, `data_grid` accepts typed cells and caller-owned state. The host
maps `DataGridAction` into its message type and applies a validated `.CommitEdit` to its source
rows. The component keeps search, compound typed filters, stable sorting, paging, selection,
basic editing, column chooser/pinning/auto-size, resize/reorder/visibility, CSV export, and responsive scrolling consistent.

```blood
let columns = [
    serumui.components.DataGridColumn {
        id: "name", label: "Name", width: 180.0, editable: true
    }
    serumui.components.DataGridColumn {
        id: "status", label: "Status", width: 120.0
    }
]

serumui.components.data_grid(
    mut v, "records", columns, s.rows, s.grid, p,
    |action| Msg.Grid(action.clone())
)
```

### Right-to-left layouts

Apply `serumui.rtl_style()` to a root container (or set `ui.Style { direction: .RightToLeft }`) to mirror the entire component tree. Rows, columns, padding, text alignment, grids, directional glyphs, and canvas-driven controls (sliders, scrub fields, sling/fuse buttons, gauges) follow the active direction. Code blocks, terminal output, and the physical `mechanical_keyboard` pin themselves to LTR so code and key geometry stay canonical; prose, toolbars, and UI chrome around them mirror normally. Localized copy is supplied by the host through the label/title arguments (or `View.describe_locale` for accessibility).

```blood
let root_style = v.style(serumui.rtl_style())
v.col("root", ui.Box { w: .Fill, h: .Fill, style: root_style }) { mut v =>
    serumui.components.tabs(mut v, "tabs", ["One", "Two"], 0u64, 240.0, p, |i| Msg.Tab(i))
}
```

---

## Component Catalog (151)

Interactive previews, live palette switching, and full `.blood` source are available on the [**live showcase**](https://serumbits.pages.dev) — browse by category, e.g. [Buttons](https://serumbits.pages.dev/c/buttons/), [Surfaces](https://serumbits.pages.dev/c/surfaces/), [Display](https://serumbits.pages.dev/c/display/), [Shaders](https://serumbits.pages.dev/c/shaders/).

| Category | Count | Components |
|---|---:|---|
| **Display** | 22 | `marquee`, `number_ticker`, `flip_words`, `code_block`, `ascii_glitch_ripple`, `animated_beam`, `typing_animation`, `animated_list`, `sparkles_text`, `ascii_art`, `text_hover_effect`, `container_text_flip`, `backlight`, `dither_grid`, `particle_field`, `code_diff`, `counter`, `key_reveal`, `split_flap_board`, `photo_dither`, `hypnotic_pattern`, `meta_balls` |
| **Surfaces** | 20 | `card`, `spotlight_card`, `glow_border`, `bento_grid`, `tilt_card`, `cards_block`, `comet_card`, `draggable_card`, `magic_card`, `glass_folder_cards`, `folder_stack`, `border_beam`, `pixel_card`, `profile_card`, `bounce_cards`, `decay_card`, `border_glow`, `sticker_peel`, `fluted_glass`, `electric_border` |
| **Navigation** | 15 | `ruler`, `tabs`, `stepper`, `floating_dock`, `spotlight_navbar`, `animated_accordion`, `file_tree`, `highlight_grid`, `hover_reveal_list`, `circle_menu`, `pill_nav`, `card_nav`, `staggered_menu`, `line_sidebar`, `gooey_menu` |
| **Feedback** | 10 | `equaliser`, `skeleton`, `toast`, `kinetic_loader`, `toast_stack`, `pulse_rings`, `empty_state`, `status_mark`, `call_chip`, `warm_tooltip` |
| **Buttons** | 12 | `button`, `shimmer_button`, `confirm_button`, `icon_button`, `magnetic_button`, `liquid_button`, `specular_button`, `fuse_button`, `pulse_heart`, `sling_button`, `fold_send`, `hold_button` |
| **Particles** | 7 | `particle_scene`, `particle_glyph`, `particle_cube`, `particle_sphere`, `particle_heart`, `particle_torus`, `dot_sphere_orb` |
| **Blocks** | 9 | `footer_four_grids`, `collapsible_sidebar`, `widget_grid`, `calendar_grid`, `terminal_window`, `hero_section`, `pricing_section`, `faq_section`, `footer_section` |
| **Inputs** | 10 | `switch_toggle`, `ai_composer`, `slide_to_confirm`, `text_editor`, `markdown_editor`, `elastic_slider`, `rubber_segment`, `scrub_field`, `glide_select`, `spring_check` |
| **Inputs & AI** | 4 | `agent_state_orb`, `crystal_prompt`, `agent_face`, `agent_trace` |
| **Data** | 5 | `plain_grid`, `data_grid`, `stat_card`, `sparkline`, `slosh_gauge` |
| **Indicators** | 2 | `status_dot`, `progress_bar` |
| **Overlays** | 2 | `command_palette`, `sheet` |
| **Badges** | 1 | `badge` |
| **Keyboard** | 1 | `mechanical_keyboard` |
| **Typography** | 1 | `kbd` |
| **Shaders** | 30 | `ghost_fibers`, `balatro`, `ferrofluid`, `galaxy`, `molten_metal`, `liquid_chrome`, `topography`, `crt_warp`, `holo_mosaic`, `radar`, `light_rays`, `light_tunnel`, `prismatic_burst`, `light_pillar`, `liquid_ether`, `prism`, `iridescence`, `silk`, `lightning`, `plasma_wave`, `magic_rings`, `dark_veil`, `grid_scan`, `acid_squares`, `heatwave`, `sliced_waves`, `pixel_blast`, `flux_lines`, `splash_cursor`, `aurora` |

---

## Theme Packs

All six packs share the exact `pkg/ui/tokens/theme.blood` ladder and expose the same semantic roles: `bg`, `sunken`, `surface`, `raised`, `overlay`, `selected`, `border`, `subtle`, `text`, `muted`, `faint`, `accent`, `accent_soft`, `link`, `ok`, `warn`, `danger`, and `border_w`.

| Pack | Mode | Background | Accent | Intended Use |
|---|---|---|---|---|
| `CrimsonNocturne` | Dark | `#080b0f` | `#e8605b` | Default Blood identity |
| `ArterialLight` | Light | `#ffffff` | `#c52b30` | Daylight desktop and editorial apps |
| `SlateLab` | Dark | `#0a0d12` | `#e8605b` | Developer tools and dense dashboards |
| `Ember` | Dark | `#100c0b` | `#f0663e` | Media and creative interfaces |
| `HighContrast` | Dark | `#000000` | `#ff6b63` | Accessibility-first (`2pt` borders) |
| `PlasmaNord` | Dark | `#0e1218` | `#d96b8a` | Calm long-session workflows |

---

## Registry Endpoints

| Resource | Description |
|---|---|
| [`/llms-full.txt`](https://serumbits.pages.dev/llms-full.txt) | Full agent reference: exact signatures for all 151 components, starter example, and Blood rules |
| [`/skills/serumui/SKILL.md`](https://serumbits.pages.dev/skills/serumui/SKILL.md) | Drop-in agent skill (`SKILL.md`) for Claude Code, Codex, OpenCode, and T3 Code |
| [`/llms.txt`](https://serumbits.pages.dev/llms.txt) | Compact agent-facing catalog and install guide |
| [`/registry.json`](https://serumbits.pages.dev/registry.json) | Full machine-readable index of all 151 components |
| [`/registry/r/{name}.json`](https://serumbits.pages.dev/registry/r/button.json) | Per-component manifest (`files`, `requires`, `bloodFit`, `inspiredBy`) |
| [`/registry/openapi.json`](https://serumbits.pages.dev/registry/openapi.json) | OpenAPI 3.1 schema for the registry |
| [`registry/add.py`](registry/add.py) | Zero-dependency Python copy-paste installer |

---

## Repository Structure

```text
serumui/
├── src/
│   ├── tokens.blood          # Six serumui.Pack definitions and semantic Palette roles
│   ├── theme.blood           # Theme helpers
│   ├── motion.blood          # Shared spring presets
│   └── components/           # 151 registry components across .blood files
├── gallery/                  # Native Blood gallery app (serum.gallery.main)
├── registry/
│   ├── add.py                # CLI installer
│   ├── openapi.json          # OpenAPI 3.1 spec
│   └── r/                    # Per-component JSON manifests
├── site/                     # Interactive web showcase deployed to Cloudflare Pages
├── registry.json             # Master registry index
├── llms.txt                  # Coding-agent index
└── package.blood             # Blood package manifest (name: "serumui")
```

---

## Local Development

Run the native Blood package checks and gallery:

```sh
blood check
blood test
blood run serum.gallery.main
```

Preview the interactive web showcase locally:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
# Open http://127.0.0.1:8765/site/
```

The deployed showcase lives at <https://serumbits.pages.dev/>.

See [DESIGN.md](DESIGN.md), [CONTRACT.md](CONTRACT.md), and [API-CONTRACT.md](API-CONTRACT.md) for design rules and exact `pkg/ui` signatures.

---

## Contributing

Issues and pull requests are welcome — whether fixing `pkg/ui` compatibility across Blood releases, proposing new components, or improving interactive previews.

1. Keep component signatures aligned with `CONTRACT.md` and `serumui.Palette`.
2. Add or update the corresponding manifest in `registry/r/` and entry in `registry.json`.
3. Include a concise description of how you verified the change (and note if `blood test` was not run locally).

---

## License

Released under the [MIT License](LICENSE) &copy; 2026 Rishabh Tripathi.

Interaction patterns adapted from MIT and Apache-2.0 open-source libraries are credited individually in each manifest's `inspiredBy` field.

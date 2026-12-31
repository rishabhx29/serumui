window.SERUM = {
  packs: {
    CrimsonNocturne:  { label: "Crimson Nocturne", dark: true, colors: { bg:"#080b0f", sunken:"#080b0f", surface:"#15191e", raised:"#1d2126", overlay:"#1d2126", selected:"#232930", border:"#2b323b", text:"#dee2e7", muted:"#9a9fa6", faint:"#73787f", accent:"#e8605b", link:"#93baed", ok:"#7ccd8e", warn:"#e0ae57", danger:"#fb9890", bw:"1px" } },
    ArterialLight:    { label: "Arterial Light", dark: false, colors: { bg:"#ffffff", sunken:"#f4f7fb", surface:"#ebeff4", raised:"#e2e7ed", overlay:"#e2e7ed", selected:"#d4dbe5", border:"#c3ccd8", text:"#1e2227", muted:"#4e5359", faint:"#73787f", accent:"#c52b30", link:"#215da5", ok:"#206b38", warn:"#7e4f04", danger:"#8e3e3a", bw:"1px" } },
    SlateLab:         { label: "Slate Lab", dark: true, colors: { bg:"#0a0d12", sunken:"#0a0d12", surface:"#141a22", raised:"#1b222c", overlay:"#1b222c", selected:"#252c36", border:"#323b47", text:"#e2e8f0", muted:"#9aa7b8", faint:"#6b7889", accent:"#e8605b", link:"#93baed", ok:"#7ccd8e", warn:"#e0ae57", danger:"#fb9890", bw:"1px" } },
    Ember:            { label: "Ember", dark: true, colors: { bg:"#100c0b", sunken:"#100c0b", surface:"#1c1513", raised:"#231a17", overlay:"#231a17", selected:"#2b211d", border:"#3a2c26", text:"#f0e6e0", muted:"#b5a39a", faint:"#827168", accent:"#f0663e", link:"#9ec0e8", ok:"#82c98f", warn:"#e8b35a", danger:"#f28f82", bw:"1px" } },
    HighContrast:     { label: "High contrast", dark: true, colors: { bg:"#000000", sunken:"#000000", surface:"#0d0d0d", raised:"#141414", overlay:"#141414", selected:"#1a1a1a", border:"#c8c8c8", text:"#ffffff", muted:"#d6d6d6", faint:"#a8a8a8", accent:"#ff6b63", link:"#9ecbff", ok:"#80ffa0", warn:"#ffd166", danger:"#ff9992", bw:"2px" } },
    PlasmaNord:       { label: "Plasma Nord", dark: true, colors: { bg:"#0e1218", sunken:"#0e1218", surface:"#19202a", raised:"#202834", overlay:"#202834", selected:"#28303c", border:"#374252", text:"#e4e9f0", muted:"#a0adbd", faint:"#718096", accent:"#d96b8a", link:"#88c0d0", ok:"#a3be8c", warn:"#ebcb8b", danger:"#bf616a", bw:"1px" } }
  },
  categories: [
    { id: "buttons", label: "Buttons", items: ["button", "shimmer_button", "confirm_button", "icon_button", "magnetic_button", "liquid_button", "specular_button", "fuse_button", "pulse_heart", "sling_button", "fold_send", "hold_button"] },
    { id: "display", label: "Display", items: ["badge", "status_dot", "kbd", "ruler", "equaliser", "progress_bar", "skeleton", "marquee", "number_ticker", "flip_words", "code_block", "ascii_glitch_ripple", "animated_beam", "typing_animation", "animated_list", "sparkles_text", "ascii_art", "text_hover_effect", "container_text_flip", "backlight", "dither_grid", "particle_field", "code_diff", "counter", "key_reveal", "split_flap_board", "photo_dither", "hypnotic_pattern", "meta_balls"] },
    { id: "particles", label: "Particles", items: ["particle_scene", "particle_glyph", "particle_cube", "particle_sphere", "particle_heart", "particle_torus", "dot_sphere_orb"] },
    { id: "surfaces", label: "Surfaces", items: ["card", "spotlight_card", "glow_border", "bento_grid", "tilt_card", "cards_block", "comet_card", "draggable_card", "magic_card", "glass_folder_cards", "folder_stack", "border_beam", "pixel_card", "profile_card", "bounce_cards", "decay_card", "border_glow", "sticker_peel", "fluted_glass", "electric_border"] },
    { id: "nav", label: "Navigation", items: ["tabs", "stepper", "command_palette", "floating_dock", "spotlight_navbar", "animated_accordion", "file_tree", "highlight_grid", "hover_reveal_list", "circle_menu", "pill_nav", "card_nav", "staggered_menu", "line_sidebar", "gooey_menu"] },
    { id: "feedback", label: "Feedback", items: ["toast", "sheet", "kinetic_loader", "toast_stack", "pulse_rings", "empty_state", "status_mark", "call_chip", "warm_tooltip"] },
    { id: "data", label: "Data", items: ["plain_grid", "data_grid", "stat_card", "sparkline", "slosh_gauge"] },
    { id: "inputs", label: "Inputs & AI", items: ["switch_toggle", "ai_composer", "slide_to_confirm", "text_editor", "markdown_editor", "agent_state_orb", "crystal_prompt", "elastic_slider", "rubber_segment", "scrub_field", "glide_select", "spring_check", "agent_face", "agent_trace"] },
    { id: "blocks", label: "Blocks", items: ["footer_four_grids", "collapsible_sidebar", "widget_grid", "calendar_grid", "terminal_window", "hero_section", "pricing_section", "faq_section", "footer_section"] },
    { id: "keyboard", label: "Keyboard", items: ["mechanical_keyboard"] },
    { id: "shaders", label: "Shaders", items: ["ghost_fibers", "balatro", "ferrofluid", "galaxy", "molten_metal", "liquid_chrome", "topography", "crt_warp", "holo_mosaic", "radar", "light_rays", "light_tunnel", "prismatic_burst", "light_pillar", "liquid_ether", "prism", "iridescence", "silk", "lightning", "plasma_wave", "magic_rings", "dark_veil", "grid_scan", "acid_squares", "heatwave", "sliced_waves", "pixel_blast", "flux_lines", "splash_cursor", "aurora"] }
  ],
  components: {
    button: {
      title: "Button", file: "src/components/button.blood", category: "Buttons", fit: "D",
      description: "Four tonal variants and three size metrics with hover/press pairs, focus rings, disabled state, and crimson accent fill.",
      signature: "pub fn button<Msg>(mut v: ui.View<Msg>, key: str, label: str, spec: ButtonSpec, p: serumui.Palette, move msg: Msg)",
      props: [
        ["key", "str", "Frame-stable identity for view reuse"],
        ["label", "str", "Button caption"],
        ["spec", "ButtonSpec", "kind, size, disabled, fill, radius"],
        ["p", "serumui.Palette", "Active Serum palette"],
        ["msg", "Msg", "Message emitted on activation"]
      ],
      usage: "serumui.components.button(\n    mut v, \"save\", \"Save changes\",\n    ButtonSpec { kind: .Primary, size: .Md },\n    p, .Save\n)"
    },
    shimmer_button: {
      title: "Shimmer button", file: "src/components/button.blood", category: "Buttons", fit: "A",
      description: "Primary CTA with a bounded animated light sweep. Uses animate: true and layout layers instead of CSS keyframes or shaders.",
      signature: "pub fn shimmer_button<Msg>(mut v: ui.View<Msg>, key: str, label: str, active: bool, p: serumui.Palette, move msg: Msg)",
      props: [
        ["key", "str", "Frame-stable identity"],
        ["label", "str", "Button caption"],
        ["active", "bool", "Enables the light sweep"],
        ["p", "serumui.Palette", "Active Serum palette"],
        ["msg", "Msg", "Message emitted on activation"]
      ],
      usage: "serumui.components.shimmer_button(\n    mut v, \"cta\", \"Deploy to Blood\",\n    true, p, .Deploy\n)"
    },
    confirm_button: {
      title: "Confirm button", file: "src/components/button.blood", category: "Buttons", fit: "D",
      description: "Two-stage destructive action: first click arms, second click confirms. Prevents accidental deletion without a modal dialog.",
      signature: "pub fn confirm_button<Msg>(mut v: ui.View<Msg>, key: str, label: str, armed: bool, p: serumui.Palette, move arm: Msg, move confirm: Msg)",
      props: [
        ["armed", "bool", "True shows danger styling and confirm label"],
        ["arm", "Msg", "Emitted on the first press"],
        ["confirm", "Msg", "Emitted on the second press"]
      ],
      usage: "serumui.components.confirm_button(\n    mut v, \"del\", \"Delete project\",\n    s.armed, p, .ArmDelete, .ConfirmDelete\n)"
    },
    icon_button: {
      title: "Icon button", file: "src/components/button.blood", category: "Buttons", fit: "D",
      description: "Compact square action button with an accessible label and symbol glyph, using the same ButtonSpec metrics.",
      signature: "pub fn icon_button<Msg>(mut v: ui.View<Msg>, key: str, label: str, symbol: str, spec: ButtonSpec, p: serumui.Palette, move msg: Msg)",
      props: [
        ["label", "str", "Accessibility description"],
        ["symbol", "str", "Glyph or short symbol"],
        ["spec", "ButtonSpec", "Variant and size"]
      ],
      usage: "serumui.components.icon_button(\n    mut v, \"add\", \"Add item\", \"+\",\n    ButtonSpec { kind: .Secondary },\n    p, .Add\n)"
    },
    badge: {
      title: "Badge", file: "src/components/badge.blood", category: "Display", fit: "D",
      description: "Capsule status label in six semantic tones: Accent, Neutral, Ok, Warn, Danger, Link.",
      signature: "pub fn badge<Msg>(mut v: ui.View<Msg>, key: str, label: str, tone: BadgeTone, p: serumui.Palette)",
      props: [
        ["label", "str", "Badge text"],
        ["tone", "BadgeTone", "Accent | Neutral | Ok | Warn | Danger | Link"]
      ],
      usage: "serumui.components.badge(\n    mut v, \"live\", \"v0.3.0\", .Accent, p\n)"
    },
    status_dot: {
      title: "Status dot", file: "src/components/badge.blood", category: "Display", fit: "D",
      description: "Low-noise live status indicator — a tone-colored dot paired with a short label, ideal for toolbars and status bars.",
      signature: "pub fn status_dot<Msg>(mut v: ui.View<Msg>, key: str, label: str, tone: BadgeTone, p: serumui.Palette)",
      props: [
        ["label", "str", "Status text"],
        ["tone", "BadgeTone", "Semantic color"]
      ],
      usage: "serumui.components.status_dot(\n    mut v, \"index\", \"Index ready\", .Ok, p\n)"
    },
    kbd: {
      title: "Kbd", file: "src/components/kbd.blood", category: "Display", fit: "D",
      description: "Keycap rendered in tabular monospace with a subtle bottom-edge border feel for shortcut hints.",
      signature: "pub fn kbd<Msg>(mut v: ui.View<Msg>, key: str, label: str, p: serumui.Palette)",
      props: [
        ["label", "str", "Key label, e.g. \"⌘ K\""]
      ],
      usage: "serumui.components.kbd(mut v, \"k1\", \"⌘ K\", p)"
    },
    ruler: {
      title: "Ruler", file: "src/components/ruler.blood", category: "Display", fit: "A",
      description: "Precision hairline track with clamped tick marks and a crimson progress fill.",
      signature: "pub fn ruler<Msg>(mut v: ui.View<Msg>, key: str, progress: f32, ticks: u64, p: serumui.Palette)",
      props: [
        ["progress", "f32", "Clamped to 0.0–1.0"],
        ["ticks", "u64", "Tick count, clamped to <= 64"]
      ],
      usage: "serumui.components.ruler(\n    mut v, \"progress\", s.progress, 24, p\n)"
    },
    equaliser: {
      title: "Equaliser", file: "src/components/equaliser.blood", category: "Display", fit: "A",
      description: "Five animated crimson bars from a fixed [f32; 5] level array, using v.spring_size() for smooth height transitions.",
      signature: "pub fn equaliser<Msg>(mut v: ui.View<Msg>, key: str, levels: [f32; 5], p: serumui.Palette)",
      props: [
        ["levels", "[f32; 5]", "Normalized bar heights"]
      ],
      usage: "serumui.components.equaliser(\n    mut v, \"eq\", [0.4, 0.9, 0.6, 1.0, 0.5], p\n)"
    },
    progress_bar: {
      title: "Progress bar", file: "src/components/progress.blood", category: "Display", fit: "D",
      description: "Hairline capsule track with a spring-sized accent fill and optional caption.",
      signature: "pub fn progress_bar<Msg>(mut v: ui.View<Msg>, key: str, progress: f32, label: str, p: serumui.Palette)",
      props: [
        ["progress", "f32", "Clamped to 0.0–1.0"],
        ["label", "str", "Optional caption, empty hides it"]
      ],
      usage: "serumui.components.progress_bar(\n    mut v, \"load\", 0.64, \"Indexing files\", p\n)"
    },
    skeleton: {
      title: "Skeleton", file: "src/components/progress.blood", category: "Display", fit: "D",
      description: "Pulsing placeholder rect using selected-surface tone and animate: true while content loads.",
      signature: "pub fn skeleton<Msg>(mut v: ui.View<Msg>, key: str, w: f32, h: f32, p: serumui.Palette)",
      props: [
        ["w, h", "f32", "Width and height in points, clamped positive"]
      ],
      usage: "serumui.components.skeleton(mut v, \"sk\", 220.0, 12.0, p)"
    },
    card: {
      title: "Card", file: "src/components/card.blood", category: "Surfaces", fit: "D",
      description: "Hairline-bordered surface with optional title/subtitle header and a closure-drawn body.",
      signature: "pub fn card<Msg>(mut v: ui.View<Msg>, key: str, title: str, subtitle: str, p: serumui.Palette, body: |mut ui.View<Msg>| -> ())",
      props: [
        ["title", "str", "Optional card heading"],
        ["subtitle", "str", "Optional secondary line"],
        ["body", "closure", "Receives mut ui.View<Msg> to draw nested content"]
      ],
      usage: "serumui.components.card(mut v, \"c\", \"Overview\", \"Last 24h\", p, |mut v| {\n    serumui.components.stat_card(mut v, \"s\", \"Builds\", \"1,284\", \"+12%\", true, p)\n})"
    },
    tabs: {
      title: "Tabs", file: "src/components/tabs.blood", category: "Navigation", fit: "D",
      description: "Segmented tab strip with a moving choice plate built from v.stack + v.spacer; selected state advertised via ui.SELECTED.",
      signature: "pub fn tabs<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], selected: u64, width: f32, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [
        ["labels", "[str]", "Tab captions"],
        ["selected", "u64", "Clamped active index"],
        ["width", "f32", "Total strip width in points"],
        ["pick", "closure", "Maps index to Msg"]
      ],
      usage: "serumui.components.tabs(\n    mut v, \"tabs\", [\"Primitives\", \"Composites\"],\n    s.tab, 320.0, p, .Tab\n)"
    },
    stepper: {
      title: "Stepper", file: "src/components/stepper.blood", category: "Navigation", fit: "D",
      description: "Horizontal progress steps with crimson completed circles, hairline connectors, and tabular step numbers.",
      signature: "pub fn stepper<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], current: u64, p: serumui.Palette)",
      props: [
        ["labels", "[str]", "Step captions"],
        ["current", "u64", "Clamped active step index"]
      ],
      usage: "serumui.components.stepper(\n    mut v, \"steps\", [\"Install\", \"Configure\", \"Ship\"], 1, p\n)"
    },
    command_palette: {
      title: "Command palette", file: "src/components/command.blood", category: "Navigation", fit: "A",
      description: "⌘K overlay with dimmed scrim, elevated panel, query area, selected-row accent bar, empty state, and Escape dismissal.",
      signature: "pub fn command_palette<Msg>(mut v: ui.View<Msg>, key: str, query: str, items: [str], selected: u64, p: serumui.Palette, pick: |u64| -> Msg, move close: Msg)",
      props: [
        ["query", "str", "Current search text (caller owns the TextField)"],
        ["items", "[str]", "Result labels"],
        ["selected", "u64", "Clamped highlighted row"],
        ["pick", "closure", "Maps chosen index to Msg"],
        ["close", "Msg", "Sent by scrim click or Escape"]
      ],
      usage: "serumui.components.command_palette(\n    mut v, \"cmd\", s.query, items, s.selected,\n    p, .Pick, .Close\n)"
    },
    toast: {
      title: "Toast", file: "src/components/toast.blood", category: "Feedback", fit: "D",
      description: "Compact feedback card with tone dot, title, detail line, and optional action button for undo flows.",
      signature: "pub fn toast<Msg>(mut v: ui.View<Msg>, key: str, title: str, detail: str, tone: BadgeTone, p: serumui.Palette, move action: Msg, action_label: str)",
      props: [
        ["title", "str", "Primary message"],
        ["detail", "str", "Secondary line"],
        ["tone", "BadgeTone", "Semantic tone"],
        ["action_label", "str", "Empty hides the action button"]
      ],
      usage: "serumui.components.toast(\n    mut v, \"t\", \"Component copied\", \"src/components/button.blood\",\n    .Ok, p, .Undo, \"Undo\"\n)"
    },
    sheet: {
      title: "Sheet", file: "src/components/sheet.blood", category: "Feedback", fit: "A",
      description: "Overlay sheet with click-to-dismiss scrim, elevated panel, title bar, and closure-drawn body.",
      signature: "pub fn sheet<Msg>(mut v: ui.View<Msg>, key: str, title: str, p: serumui.Palette, body: |mut ui.View<Msg>| -> (), move close: Msg)",
      props: [
        ["title", "str", "Sheet header"],
        ["body", "closure", "Nested view content"],
        ["close", "Msg", "Emitted on scrim or close button"]
      ],
      usage: "serumui.components.sheet(mut v, \"sheet\", \"Documentation\", p, |mut v| {\n    v.text(\"body\", \"Ready to ship.\")\n}, .CloseSheet)"
    },
    plain_grid: {
      title: "PlainGrid", file: "src/components/plain_grid.blood", category: "Data", fit: "D",
      description: "Hairline header and clickable rows over Vec<Vec<str>>, with crimson left accent on selection and bounds clamping. The `data_table` API remains as a compatibility alias.",
      signature: "pub fn plain_grid<Msg>(mut v: ui.View<Msg>, key: str, headers: [str], rows: Vec<Vec<str>>, selected: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [
        ["headers", "[str]", "Column names"],
        ["rows", "Vec<Vec<str>>", "Row data"],
        ["selected", "u64", "Clamped selected row"],
        ["pick", "closure", "Maps clicked row index to Msg"]
      ],
      usage: "serumui.components.plain_grid(\n    mut v, \"tbl\", headers, rows, s.selected, p, .Pick\n)"
    },
    data_grid: {
      title: "DataGrid", file: "src/components/data_grid.blood", category: "Data", fit: "D",
      description: "Controlled typed data grid with responsive wide/narrow layout, search, compound typed filters, stable sorting, pagination, selection, basic editing, column chooser/pinning/auto-size, row/column resize, reorder/visibility, and CSV export.",
      signature: "pub fn data_grid<Msg>(mut v: ui.View<Msg>, key: str, columns: [DataGridColumn], rows: Vec<DataGridRow>, state: DataGridState, p: serumui.Palette, on_action: |DataGridAction| -> Msg)",
      props: [
        ["v", "ui.View<Msg>", "Mutable borrowed view from the caller"],
        ["key", "str", "Stable component scope key"],
        ["columns", "[DataGridColumn]", "Stable IDs, labels, width and interaction capabilities"],
        ["rows", "Vec<DataGridRow>", "Typed cells with stable row IDs"],
        ["state", "DataGridState", "Caller-owned sort, typed filter, page, layout, selection and edit state"],
        ["p", "serumui.Palette", "Active SerumUI palette"],
        ["on_action", "|DataGridAction| -> Msg", "Maps each emitted action into the host message type"]
      ],
      usage: "@derive(Eq) enum Msg { Grid(DataGridAction) }\n\nstruct State {\n    rows: Vec<DataGridRow> = []\n    grid: DataGridState = DataGridState {}\n}\n\nfn grid_columns() -> [DataGridColumn] { [\n    DataGridColumn { id: \"name\", label: \"Record\", editable: true }\n    DataGridColumn { id: \"score\", label: \"Score\", format: .Plain }\n] }\n\nfn draw_grid(state: State, mut v: ui.View<Msg>, p: serumui.Palette) {\n    serumui.components.data_grid(\n        mut v, \"records\", grid_columns(), state.rows, state.grid, p,\n        |action| .Grid(action.clone())\n    )\n}\n\nfn update_grid(mut state: State, move action: DataGridAction) {\n    if action is .CommitEdit {\n        for row in mut state.rows {\n            if row.id == state.grid.edit_row {\n                let column = grid_columns()[state.grid.edit_column]\n                if data_grid_edit_value(column, row.cells[state.grid.edit_column], state.grid.edit_text) is .Some(value) {\n                    row.cells[state.grid.edit_column] = value\n                }\n                break\n            }\n        }\n    }\n    state.grid = data_grid_apply(\n        state.grid, action, state.rows, grid_columns()\n    )\n}"
    },
    stat_card: {
      title: "Stat card", file: "src/components/statcard.blood", category: "Data", fit: "D",
      description: "KPI surface with muted 11.5pt label, 24pt tabular value, and an ok/danger delta pill.",
      signature: "pub fn stat_card<Msg>(mut v: ui.View<Msg>, key: str, label: str, value: str, delta: str, positive: bool, p: serumui.Palette)",
      props: [
        ["label", "str", "Metric name"],
        ["value", "str", "Formatted big number"],
        ["delta", "str", "Change label, e.g. \"+12.4%\""],
        ["positive", "bool", "Selects ok vs danger tone"]
      ],
      usage: "serumui.components.stat_card(\n    mut v, \"kpi\", \"Active installs\", \"1,284\", \"+12.4%\", true, p\n)"
    },
    sparkline: {
      title: "Sparkline", file: "src/components/sparkline.blood", category: "Data", fit: "A",
      description: "Compact bounded bar sparkline (max 48 bars) normalized from [f32]; future upgrade path is v.canvas.",
      signature: "pub fn sparkline<Msg>(mut v: ui.View<Msg>, key: str, values: [f32], w: f32, h: f32, p: serumui.Palette)",
      props: [
        ["values", "[f32]", "Series values"],
        ["w, h", "f32", "Width and height in points, clamped positive"]
      ],
      usage: "serumui.components.sparkline(\n    mut v, \"spark\", [3.0, 5.0, 4.0, 8.0], 260.0, 56.0, p\n)"
    },
    magnetic_button: {
      title: "Magnetic button", file: "src/components/magnetic_button.blood", category: "Buttons", fit: "A",
      description: "Hover-magnetic crimson CTA with animated scale and a spacer-driven arrow that slides on hover.",
      signature: "pub fn magnetic_button<Msg>(mut v: ui.View<Msg>, key: str, label: str, hovered: bool, p: serumui.Palette, move msg: Msg)",
      props: [
        ["hovered", "bool", "Drives the 1.045 scale spring"],
        ["msg", "Msg", "Message emitted on activation"]
      ],
      usage: "serumui.components.magnetic_button(\n    mut v, \"cta\", \"Get started\",\n    s.hovered, p, .Start\n)"
    },
    marquee: {
      title: "Marquee", file: "src/components/marquee.blood", category: "Display", fit: "A",
      description: "Phase-driven horizontal strip with decorative separators and animated offset — the caller ticks phase on a timer.",
      signature: "pub fn marquee<Msg>(mut v: ui.View<Msg>, key: str, items: [str], phase: f32, width: f32, p: serumui.Palette)",
      props: [
        ["items", "[str]", "Marquee labels"],
        ["phase", "f32", "Clamped 0.0–1.0 scroll offset"],
        ["width", "f32", "Clamped positive viewport width"]
      ],
      usage: "serumui.components.marquee(\n    mut v, \"strip\", [\"Native\", \"Fast\", \"Blood\"],\n    s.phase, 520.0, p\n)"
    },
    number_ticker: {
      title: "Number ticker", file: "src/components/number_ticker.blood", category: "Display", fit: "A",
      description: "Animated tabular-monospace counter with crimson accent bar and muted caption — pair with cmds.after for count-up.",
      signature: "pub fn number_ticker<Msg>(mut v: ui.View<Msg>, key: str, value: u64, label: str, p: serumui.Palette)",
      props: [
        ["value", "u64", "Current numeric value"],
        ["label", "str", "Caption above the number"]
      ],
      usage: "serumui.components.number_ticker(\n    mut v, \"installs\", s.count, \"Active installs\", p\n)"
    },
    flip_words: {
      title: "Flip words", file: "src/components/flip_words.blood", category: "Display", fit: "A",
      description: "Rotating headline word with fade-enter transition and a crimson caret; caller advances index on a tick.",
      signature: "pub fn flip_words<Msg>(mut v: ui.View<Msg>, key: str, prefix: str, words: [str], index: u64, p: serumui.Palette)",
      props: [
        ["prefix", "str", "Static leading text"],
        ["words", "[str]", "Words to cycle"],
        ["index", "u64", "Active word, wrapped modulo length"]
      ],
      usage: "serumui.components.flip_words(\n    mut v, \"hero\", \"Built for \",\n    [\"Blood\", \"Speed\", \"Native\"], s.tick, p\n)"
    },
    code_block: {
      title: "Code block", file: "src/components/code_block.blood", category: "Display", fit: "D",
      description: "Monospaced code surface with language pill, faint line numbers, and a copy action message.",
      signature: "pub fn code_block<Msg>(mut v: ui.View<Msg>, key: str, lang: str, lines: [str], p: serumui.Palette, move copy: Msg)",
      props: [
        ["lang", "str", "Language pill"],
        ["lines", "[str]", "Up to 24 source lines"],
        ["copy", "Msg", "Emitted by the copy button"]
      ],
      usage: "serumui.components.code_block(\n    mut v, \"snippet\", \"blood\", lines, p, .Copy\n)"
    },
    spotlight_card: {
      title: "Spotlight card", file: "src/components/spotlight_card.blood", category: "Surfaces", fit: "A",
      description: "Layered surface with a conditional accent wash, fade-enter glow and a soft spotlight.",
      signature: "pub fn spotlight_card<Msg>(mut v: ui.View<Msg>, key: str, title: str, subtitle: str, lit: bool, p: serumui.Palette, body: |mut ui.View<Msg>| -> ())",
      props: [
        ["lit", "bool", "Activates the crimson glow layer"],
        ["body", "closure", "Nested draw closure"]
      ],
      usage: "serumui.components.spotlight_card(\n    mut v, \"sp\", \"Spotlight\", \"Hover to illuminate\",\n    true, p, |mut v| { ... }\n)"
    },
    glow_border: {
      title: "Glow border", file: "src/components/glow_border.blood", category: "Surfaces", fit: "A",
      description: "Accent hairline border with an animated light capsule sweeping along the top edge.",
      signature: "pub fn glow_border<Msg>(mut v: ui.View<Msg>, key: str, title: str, p: serumui.Palette, body: |mut ui.View<Msg>| -> ())",
      props: [
        ["title", "str", "Card heading"],
        ["body", "closure", "Nested draw closure"]
      ],
      usage: "serumui.components.glow_border(\n    mut v, \"gb\", \"Release notes\", p, |mut v| { ... }\n)"
    },
    floating_dock: {
      title: "Floating dock", file: "src/components/floating_dock.blood", category: "Navigation", fit: "A",
      description: "Elevated capsule dock with a spring-magnified active item and a crimson indicator dot.",
      signature: "pub fn floating_dock<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], active: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [
        ["labels", "[str]", "Dock item names"],
        ["active", "u64", "Clamped active index, scaled to 1.12"],
        ["pick", "closure", "Maps clicked item to Msg"]
      ],
      usage: "serumui.components.floating_dock(\n    mut v, \"dock\", [\"Home\", \"Search\", \"Inbox\", \"Settings\"],\n    s.dock, p, .Dock\n)"
    },
    spotlight_navbar: {
      title: "Spotlight navbar", file: "src/components/spotlight_navbar.blood", category: "Navigation", fit: "A",
      description: "Top navigation bar with a sliding choice plate and crimson underline, built on layered layout primitives.",
      signature: "pub fn spotlight_navbar<Msg>(mut v: ui.View<Msg>, key: str, brand: str, labels: [str], active: u64, width: f32, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [
        ["brand", "str", "Left brand text"],
        ["labels", "[str]", "Nav items"],
        ["width", "f32", "Clamped positive width"],
        ["active", "u64", "Clamped active index"]
      ],
      usage: "serumui.components.spotlight_navbar(\n    mut v, \"nav\", \"Serum\", [\"Docs\", \"Components\", \"Registry\"],\n    s.nav, 520.0, p, .Nav\n)"
    },
    animated_accordion: {
      title: "Animated accordion", file: "src/components/animated_accordion.blood", category: "Navigation", fit: "A",
      description: "Clickable disclosure rows with +/− markers and a fade-enter detail panel in the active accent tone.",
      signature: "pub fn animated_accordion<Msg>(mut v: ui.View<Msg>, key: str, titles: [str], details: [str], expanded: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [
        ["titles", "[str]", "Row headings"],
        ["details", "[str]", "Expanded body text"],
        ["expanded", "u64", "Currently open row"]
      ],
      usage: "serumui.components.animated_accordion(\n    mut v, \"faq\", qs, answers, s.open, p, .Expand\n)"
    },
    file_tree: {
      title: "File tree", file: "src/components/file_tree.blood", category: "Navigation", fit: "D",
      description: "Indented path tree with depth-based markers and a crimson selection bar for native file/explorer panes.",
      signature: "pub fn file_tree<Msg>(mut v: ui.View<Msg>, key: str, paths: [str], selected: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [
        ["paths", "[str]", "Slash-separated paths"],
        ["selected", "u64", "Clamped active row"],
        ["pick", "closure", "Maps clicked row to Msg"]
      ],
      usage: "serumui.components.file_tree(\n    mut v, \"tree\", paths, s.selected, p, .Pick\n)"
    },
    kinetic_loader: {
      title: "Kinetic loader", file: "src/components/kinetic_loader.blood", category: "Feedback", fit: "A",
      description: "Three staggered bars whose opacity and height step with tick.",
      signature: "pub fn kinetic_loader<Msg>(mut v: ui.View<Msg>, key: str, label: str, tick: u64, p: serumui.Palette)",
      props: [
        ["label", "str", "Loading caption"],
        ["tick", "u64", "Frame counter driving the stagger"]
      ],
      usage: "serumui.components.kinetic_loader(\n    mut v, \"load\", \"Compiling Blood\", s.tick, p\n)"
    },
    switch_toggle: {
      title: "Switch toggle", file: "src/components/switch_toggle.blood", category: "Inputs & AI", fit: "D",
      description: "Spring-translated knob in a crimson/selected capsule track with an accessible label.",
      signature: "pub fn switch_toggle<Msg>(mut v: ui.View<Msg>, key: str, label: str, on: bool, p: serumui.Palette, move msg: Msg)",
      props: [
        ["label", "str", "Caption beside the switch"],
        ["on", "bool", "Knob position and track tone"],
        ["msg", "Msg", "Emitted on click"]
      ],
      usage: "serumui.components.switch_toggle(\n    mut v, \"semantic\", \"Semantic index\", s.on, p, .Toggle\n)"
    },
    ai_composer: {
      title: "AI composer", file: "src/components/ai_composer.blood", category: "Inputs & AI", fit: "A",
      description: "Prompt composer surface with placeholder, model pill, and a ready-gated crimson send button — 2026's fastest-growing UI pattern.",
      signature: "pub fn ai_composer<Msg>(mut v: ui.View<Msg>, key: str, placeholder: str, model: str, ready: bool, p: serumui.Palette, move send: Msg)",
      props: [
        ["placeholder", "str", "Prompt hint"],
        ["model", "str", "Model chip label"],
        ["ready", "bool", "Enables the send action"],
        ["send", "Msg", "Emitted on send"]
      ],
      usage: "serumui.components.ai_composer(\n    mut v, \"prompt\", \"Ask your workspace…\",\n    \"serum-mini\", s.ready, p, .Send\n)"
    },
    liquid_button: {
      title: "Liquid button", file: "src/components/liquid_button.blood", category: "Buttons", fit: "A",
      description: "Organic ink-blob layers that shift with phase and recoil on press.",
      signature: "pub fn liquid_button<Msg>(mut v: ui.View<Msg>, key: str, label: str, phase: u64, pressed: bool, p: serumui.Palette, move msg: Msg)",
      props: [
        ["phase", "u64", "Drives organic ink-blob displacement"],
        ["pressed", "bool", "Scale recoil on press"],
        ["msg", "Msg", "Emitted on activation"]
      ],
      usage: "serumui.components.liquid_button(\n    mut v, \"liquid\", \"Create\",\n    s.tick, s.pressed, p, .Create\n)"
    },
    ascii_glitch_ripple: {
      title: "ASCII glitch ripple", file: "src/components/ascii_glitch_ripple.blood", category: "Display", fit: "A",
      description: "Deterministic character-scramble wave that ripples across text when active, with crimson wave characters.",
      signature: "pub fn ascii_glitch_ripple<Msg>(mut v: ui.View<Msg>, key: str, text: str, tick: u64, active: bool, p: serumui.Palette)",
      props: [
        ["text", "str", "Source headline"],
        ["tick", "u64", "Wave position"],
        ["active", "bool", "Enables scramble"]
      ],
      usage: "serumui.components.ascii_glitch_ripple(\n    mut v, \"glitch\", \"BLOOD NATIVE UI\",\n    s.tick, s.hovered, p\n)"
    },
    highlight_grid: {
      title: "Highlight grid", file: "src/components/highlight_grid.blood", category: "Navigation", fit: "A",
      description: "Grid of cells with a crimson highlight plate that glides behind the active cell via v.stack + v.spacer.",
      signature: "pub fn highlight_grid<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], active: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [
        ["labels", "[str]", "Cell captions"],
        ["active", "u64", "Clamped highlighted cell"],
        ["pick", "closure", "Maps clicked cell to Msg"]
      ],
      usage: "serumui.components.highlight_grid(\n    mut v, \"grid\", [\"UI\", \"Motion\", \"Data\", \"AI\"],\n    s.cell, p, .Cell\n)"
    },
    animated_beam: {
      title: "Animated beam", file: "src/components/animated_beam.blood", category: "Display", fit: "A",
      description: "Connects two labeled endpoints with a hairline track and a traveling crimson light dot driven by phase.",
      signature: "pub fn animated_beam<Msg>(mut v: ui.View<Msg>, key: str, from: str, to: str, phase: f32, p: serumui.Palette)",
      props: [
        ["from, to", "str", "Endpoint labels"],
        ["phase", "f32", "Clamped 0..1 beam position"]
      ],
      usage: "serumui.components.animated_beam(\n    mut v, \"beam\", \"Source\", \"Indexed\",\n    s.phase, p\n)"
    },
    typing_animation: {
      title: "Typing animation", file: "src/components/typing_animation.blood", category: "Display", fit: "A",
      description: "UTF-8 safe character-by-character reveal of text with a blinking crimson caret.",
      signature: "pub fn typing_animation<Msg>(mut v: ui.View<Msg>, key: str, text: str, chars: u64, p: serumui.Palette)",
      props: [
        ["text", "str", "Full phrase"],
        ["chars", "u64", "Visible character count, boundary-clamped"]
      ],
      usage: "serumui.components.typing_animation(\n    mut v, \"type\", \"Compiled in 42 ms\", s.chars, p\n)"
    },
    animated_list: {
      title: "Animated list", file: "src/components/animated_list.blood", category: "Display", fit: "A",
      description: "Event feed where each row staggers in with fade-enter and a crimson index dot as reveal grows.",
      signature: "pub fn animated_list<Msg>(mut v: ui.View<Msg>, key: str, items: [str], reveal: u64, p: serumui.Palette)",
      props: [
        ["items", "[str]", "Feed entries"],
        ["reveal", "u64", "Number of visible rows"]
      ],
      usage: "serumui.components.animated_list(\n    mut v, \"events\", [\"Indexed 128 files\", \"Ready\"], s.reveal, p\n)"
    },
    sparkles_text: {
      title: "Sparkles text", file: "src/components/sparkles_text.blood", category: "Display", fit: "A",
      description: "Semibold headline with three orbiting crimson sparkle rects whose offsets step with tick.",
      signature: "pub fn sparkles_text<Msg>(mut v: ui.View<Msg>, key: str, text: str, tick: u64, p: serumui.Palette)",
      props: [
        ["text", "str", "Headline"],
        ["tick", "u64", "Sparkle animation phase"]
      ],
      usage: "serumui.components.sparkles_text(\n    mut v, \"spark\", \"Serum v0.3\", s.tick, p\n)"
    },
    slide_to_confirm: {
      title: "Slide to confirm", file: "src/components/slide_to_confirm.blood", category: "Inputs & AI", fit: "A",
      description: "Drag-to-confirm knob with a crimson fill track and a confirm message — high-confidence destructive actions.",
      signature: "pub fn slide_to_confirm<Msg>(mut v: ui.View<Msg>, key: str, label: str, progress: f32, p: serumui.Palette, move confirm: Msg)",
      props: [
        ["progress", "f32", "Clamped 0..1 knob travel"],
        ["confirm", "Msg", "Emitted by the knob"]
      ],
      usage: "serumui.components.slide_to_confirm(\n    mut v, \"slide\", \"Slide to publish\", s.progress, p, .Publish\n)"
    },
    bento_grid: {
      title: "Bento grid", file: "src/components/bento_grid.blood", category: "Surfaces", fit: "A",
      description: "Two-column staggered feature cells with optional spotlight-washed accented panels.",
      signature: "pub fn bento_grid<Msg>(mut v: ui.View<Msg>, key: str, titles: [str], subtitles: [str], accented: [bool], p: serumui.Palette, pick: |u64| -> Msg)",
      props: [
        ["titles, subtitles", "[str]", "Parallel cell copy"],
        ["accented", "[bool]", "Spotlight highlight flags"],
        ["pick", "closure", "Maps clicked cell to Msg"]
      ],
      usage: "serumui.components.bento_grid(\n    mut v, \"bento\", titles, subs, accented, p, .Cell\n)"
    },
    hover_reveal_list: {
      title: "Hover reveal list", file: "src/components/hover_reveal_list.blood", category: "Navigation", fit: "A",
      description: "Clickable row list paired with an elevated fade-enter preview panel for the active item.",
      signature: "pub fn hover_reveal_list<Msg>(mut v: ui.View<Msg>, key: str, items: [str], active: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [
        ["items", "[str]", "Row labels"],
        ["active", "u64", "Clamped previewed row"],
        ["pick", "closure", "Maps clicked row to Msg"]
      ],
      usage: "serumui.components.hover_reveal_list(\n    mut v, \"list\", projects, s.active, p, .Pick\n)"
    },
    toast_stack: {
      title: "Toast stack", file: "src/components/toast_stack.blood", category: "Feedback", fit: "A",
      description: "Up to three layered notification cards with depth scale, opacity falloff, and crimson tone dots.",
      signature: "pub fn toast_stack<Msg>(mut v: ui.View<Msg>, key: str, titles: [str], p: serumui.Palette)",
      props: [
        ["titles", "[str]", "Up to 3 stacked messages"]
      ],
      usage: "serumui.components.toast_stack(\n    mut v, \"stack\", [\"Saved\", \"Indexed\", \"Ready\"], p\n)"
    },
    pulse_rings: {
      title: "Pulse rings", file: "src/components/pulse_rings.blood", category: "Feedback", fit: "A",
      description: "Concentric accent rings expanding from a center dot on a tick counter using scale and opacity.",
      signature: "pub fn pulse_rings<Msg>(mut v: ui.View<Msg>, key: str, tick: u64, p: serumui.Palette)",
      props: [
        ["tick", "u64", "Drives the 3-phase expansion"]
      ],
      usage: "serumui.components.pulse_rings(mut v, \"pulse\", s.tick, p)"
    },
    tilt_card: {
      title: "Tilt card", file: "src/components/tilt_card.blood", category: "Surfaces", fit: "A",
      description: "Perspective depth card: perspective card where title, artwork and buttons lift on separate depth layers with spring tilt and glare.",
      signature: "pub fn tilt_card<Msg>(mut v: ui.View<Msg>, key: str, title: str, subtitle: str, tilt: u64, p: serumui.Palette, body: |mut ui.View<Msg>| -> ())",
      props: [
        ["tilt", "u64", "Direction phase (mod 4)"],
        ["body", "closure", "Nested draw content"]
      ],
      usage: "serumui.components.tilt_card(mut v, \"tilt\", \"Native 3D\", \"Hover me\", s.tilt, p, |mut v| { ... })"
    },
    ascii_art: {
      title: "ASCII art", file: "src/components/ascii_art.blood", category: "Display", fit: "A",
      description: "Luminance-sampled character art: image-luminance character art with standard/blocks/binary charsets and fade, typewriter or matrix reveal.",
      signature: "pub fn ascii_art<Msg>(mut v: ui.View<Msg>, key: str, rows: [str], tick: u64, p: serumui.Palette)",
      props: [
        ["rows", "[str]", "ASCII lines"],
        ["tick", "u64", "Wave phase"]
      ],
      usage: "serumui.components.ascii_art(mut v, \"art\", rows, s.tick, p)"
    },
    cards_block: {
      title: "Cards block", file: "src/components/cards_block.blood", category: "Surfaces", fit: "D",
      description: "Scenic media cards: rich media cards (Content Card and Background Overlay Card) with author meta, scenic backdrop and hover darken/swap.",
      signature: "pub fn cards_block<Msg>(mut v: ui.View<Msg>, key: str, titles: [str], bodies: [str], p: serumui.Palette)",
      props: [
        ["titles, bodies", "[str]", "Parallel card copy (up to 3)"]
      ],
      usage: "serumui.components.cards_block(mut v, \"features\", titles, bodies, p)"
    },
    text_hover_effect: {
      title: "Text hover effect", file: "src/components/text_hover_effect.blood", category: "Display", fit: "A",
      description: "Outlined display text: large outlined display text with draw-in stroke and a cursor-following rainbow gradient reveal mask.",
      signature: "pub fn text_hover_effect<Msg>(mut v: ui.View<Msg>, key: str, text: str, hover_index: u64, p: serumui.Palette)",
      props: [
        ["text", "str", "Headline"],
        ["hover_index", "u64", "Wave center character"]
      ],
      usage: "serumui.components.text_hover_effect(mut v, \"hover\", \"SERUM\", s.hover, p)"
    },
    comet_card: {
      title: "Comet card", file: "src/components/comet_card.blood", category: "Surfaces", fit: "A",
      description: "Spring-tilt glare card: spring-physics pointer tilt, 20px depth translation, scale lift and radial glare with deep layered shadows.",
      signature: "pub fn comet_card<Msg>(mut v: ui.View<Msg>, key: str, title: str, tick: u64, p: serumui.Palette, body: |mut ui.View<Msg>| -> ())",
      props: [
        ["tick", "u64", "Streak phase"],
        ["body", "closure", "Nested draw content"]
      ],
      usage: "serumui.components.comet_card(mut v, \"comet\", \"Release\", s.tick, p, |mut v| { ... })"
    },
    container_text_flip: {
      title: "Container text flip", file: "src/components/container_text_flip.blood", category: "Display", fit: "A",
      description: "Width-spring word pill: pill container whose width springs to fit cycling words with staggered per-letter blur-in transitions.",
      signature: "pub fn container_text_flip<Msg>(mut v: ui.View<Msg>, key: str, front: str, back: str, progress: f32, p: serumui.Palette)",
      props: [
        ["front, back", "str", "Two faces"],
        ["progress", "f32", "Clamped 0..1 flip"]
      ],
      usage: "serumui.components.container_text_flip(mut v, \"flip\", \"Blood\", \"Native\", s.flip, p)"
    },
    draggable_card: {
      title: "Draggable card", file: "src/components/draggable_card.blood", category: "Surfaces", fit: "A",
      description: "Tiltable polaroid cards: tiltable polaroid cards with pointer 3D lean, drag velocity fling, spring settle, bounds bounce and glare.",
      signature: "pub fn draggable_card<Msg>(mut v: ui.View<Msg>, key: str, title: str, dx: f32, dy: f32, p: serumui.Palette)",
      props: [
        ["dx, dy", "f32", "Clamped pointer offsets in points"]
      ],
      usage: "serumui.components.draggable_card(mut v, \"drag\", \"Move me\", s.dx, s.dy, p)"
    },
    footer_four_grids: {
      title: "Footer four grids", file: "src/components/footer_four_grids.blood", category: "Blocks", fit: "D",
      description: "Four-column footer: logo and tagline beside four link columns, horizontal divider and copyright bar.",
      signature: "pub fn footer_four_grids<Msg>(mut v: ui.View<Msg>, key: str, brand: str, groups: [str], links: [str], p: serumui.Palette)",
      props: [
        ["brand", "str", "Brand wordmark"],
        ["groups, links", "[str]", "Up to 3 groups x 3 links"]
      ],
      usage: "serumui.components.footer_four_grids(mut v, \"footer\", \"Serum\", groups, links, p)"
    },
    backlight: {
      title: "Backlight", file: "src/components/backlight.blood", category: "Display", fit: "A",
      description: "Ambient media backlight: ambient bias lighting — a blurred, saturated glow cast behind media, with adjustable blur and intensity.",
      signature: "pub fn backlight<Msg>(mut v: ui.View<Msg>, key: str, label: str, intensity: f32, p: serumui.Palette)",
      props: [
        ["label", "str", "Centered content"],
        ["intensity", "f32", "Clamped 0..1 glow strength"]
      ],
      usage: "serumui.components.backlight(mut v, \"glow\", \"Blood Native\", 0.8, p)"
    },
    dither_grid: {
      title: "Dither grid", file: "src/components/dither_grid.blood", category: "Display", fit: "A",
      description: "Ordered-dither field: Bayer-matrix ordered dither of an evolving field (horizon, glow, aurora) with pointer illumination.",
      signature: "pub fn dither_grid<Msg>(mut v: ui.View<Msg>, key: str, cols: u64, rows: u64, tick: u64, p: serumui.Palette)",
      props: [
        ["cols, rows", "u64", "Clamped so cols*rows <= 144"],
        ["tick", "u64", "Pattern phase"]
      ],
      usage: "serumui.components.dither_grid(mut v, \"dither\", 16, 9, s.tick, p)"
    },
    particle_field: {
      title: "Particle field", file: "src/components/particle_field.blood", category: "Display", fit: "A",
      description: "Depth-projected particle field: polar-orbiting particles with upward drift and 3D perspective FOV scaling.",
      signature: "pub fn particle_field<Msg>(mut v: ui.View<Msg>, key: str, count: u64, tick: u64, p: serumui.Palette)",
      props: [
        ["count", "u64", "Clamped <= 48"],
        ["tick", "u64", "Drift phase"]
      ],
      usage: "serumui.components.particle_field(mut v, \"particles\", 36, s.tick, p)"
    },
    magic_card: {
      title: "Magic card", file: "src/components/magic_card.blood", category: "Surfaces", fit: "A",
      description: "Spotlight-border card: cursor-following radial gradient border and interior spotlight wash, plus blurred trailing orb mode.",
      signature: "pub fn magic_card<Msg>(mut v: ui.View<Msg>, key: str, title: str, glow_x: f32, glow_y: f32, p: serumui.Palette, body: |mut ui.View<Msg>| -> ())",
      props: [
        ["glow_x, glow_y", "f32", "Clamped 0..1 pointer position"],
        ["body", "closure", "Nested draw content"]
      ],
      usage: "serumui.components.magic_card(mut v, \"magic\", \"Border glow\", s.gx, s.gy, p, |mut v| { ... })"
    },
    glass_folder_cards: {
      title: "Glass folder cards", file: "src/components/glass_folder_cards.blood", category: "Surfaces", fit: "A",
      description: "Frosted glass folder cards: frosted-glass folders that lean toward the pointer, fan out clickable files when opened and accept drop-in additions.",
      signature: "pub fn glass_folder_cards<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], active: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [
        ["labels", "[str]", "Up to 4 tab names"],
        ["active", "u64", "Clamped active tab"]
      ],
      usage: "serumui.components.glass_folder_cards(mut v, \"folders\", labels, s.active, p, .Pick)"
    },
    collapsible_sidebar: {
      title: "Collapsible sidebar", file: "src/components/collapsible_sidebar.blood", category: "Blocks", fit: "A",
      description: "Collapsible dashboard sidebar: expands from a 60px icon rail to a 300px labeled sidebar on hover beside a dashboard shell.",
      signature: "pub fn collapsible_sidebar<Msg>(mut v: ui.View<Msg>, key: str, items: [str], active: u64, expanded: bool, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [
        ["items", "[str]", "Nav entries"],
        ["expanded", "bool", "Show label column"],
        ["active", "u64", "Clamped active row"]
      ],
      usage: "serumui.components.collapsible_sidebar(mut v, \"side\", items, s.active, s.expanded, p, .Pick)"
    },
    widget_grid: {
      title: "Widget grid", file: "src/components/widget_grid.blood", category: "Blocks", fit: "A",
      description: "Metric dashboard bento with sm/wide widgets, drag-to-rearrange and automatic spring layout reflow.",
      signature: "pub fn widget_grid<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], dragged: u64, dx: f32, dy: f32, p: serumui.Palette)",
      props: [
        ["labels", "[str]", "Up to 4 widget titles"],
        ["dragged", "u64", "Lifted tile index"],
        ["dx, dy", "f32", "Clamped offsets"]
      ],
      usage: "serumui.components.widget_grid(mut v, \"widgets\", labels, s.dragged, s.dx, s.dy, p)"
    },
    calendar_grid: {
      title: "Calendar grid", file: "src/components/calendar_grid.blood", category: "Blocks", fit: "A",
      description: "Frosted glass day strip: frosted glass panel over vivid wallpaper with a horizontally scrolling day strip and gliding selection pill.",
      signature: "pub fn calendar_grid<Msg>(mut v: ui.View<Msg>, key: str, month: str, days: u64, selected: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [
        ["month", "str", "Header label"],
        ["days", "u64", "Clamped <= 31"],
        ["selected", "u64", "1-based selected day"]
      ],
      usage: "serumui.components.calendar_grid(mut v, \"cal\", \"December 2026\", 31, s.day, p, .Day)"
    },
    folder_stack: {
      title: "Folder stack", file: "src/components/folder_stack.blood", category: "Surfaces", fit: "A",
      description: "Layered 3D folder: manila back, tab and shine-coated front panel that opens in 3D on hover to fan out project cards.",
      signature: "pub fn folder_stack<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], active: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [
        ["labels", "[str]", "Up to 4 folder names"],
        ["active", "u64", "Clamped active tab"]
      ],
      usage: "serumui.components.folder_stack(mut v, \"stack\", labels, s.active, p, .Pick)"
    },
    border_beam: {
      title: "Border beam", file: "src/components/border_beam.blood", category: "Surfaces", fit: "A",
      description: "Traveling border beam: traveling, hue-shifting colorful glow around the border of a card or chat composer, with mono/colorful modes.",
      signature: "pub fn border_beam<Msg>(mut v: ui.View<Msg>, key: str, title: str, phase: f32, p: serumui.Palette, body: |mut ui.View<Msg>| -> ())",
      props: [
        ["phase", "f32", "Clamped 0..1 perimeter position"],
        ["body", "closure", "Nested draw content"]
      ],
      usage: "serumui.components.border_beam(mut v, \"beam\", \"Deploy\", s.phase, p, |mut v| { ... })"
    },
    circle_menu: {
      title: "Circle menu", file: "src/components/circle_menu.blood", category: "Navigation", fit: "A",
      description: "Circular icon menu: central +/× trigger that spring-expands circular icon items around a 360° orbit with staggered motion and hover labels.",
      signature: "pub fn circle_menu<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], active: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [
        ["labels", "[str]", "Up to 8 satellite labels"],
        ["active", "u64", "Clamped active item"]
      ],
      usage: "serumui.components.circle_menu(mut v, \"radial\", labels, s.active, p, .Pick)"
    },
    terminal_window: {
      title: "Terminal window", file: "src/components/terminal_window.blood", category: "Blocks", fit: "D",
      description: "macOS-style terminal window with traffic-light chrome, typewriter command entry, colored output and blinking cursor.",
      signature: "pub fn terminal_window<Msg>(mut v: ui.View<Msg>, key: str, lines: [str], p: serumui.Palette)",
      props: [
        ["lines", "[str]", "Up to 24 terminal lines"]
      ],
      usage: "serumui.components.terminal_window(mut v, \"term\", [\"$ blood check\", \"ok: check\"], p)"
    },
    code_diff: {
      title: "Code diff", file: "src/components/code_diff.blood", category: "Display", fit: "D",
      description: "GitHub-style code diff with dual line-number gutters, green/red line bands, syntax tinting and collapsible hunks.",
      signature: "pub fn code_diff<Msg>(mut v: ui.View<Msg>, key: str, lines: [str], p: serumui.Palette)",
      props: [
        ["lines", "[str]", "Up to 24 diff lines"]
      ],
      usage: "serumui.components.code_diff(mut v, \"diff\", [\"- let mut x\", \"+ let x\"], p)"
    },
    empty_state: {
      title: "Empty state", file: "src/components/empty_state.blood", category: "Feedback", fit: "D",
      description: "Empty state card with accent icon tile, supporting copy, primary/secondary actions and an animated empty-to-populated transition.",
      signature: "pub fn empty_state<Msg>(mut v: ui.View<Msg>, key: str, title: str, detail: str, p: serumui.Palette, move action: Msg, action_label: str)",
      props: [
        ["title, detail", "str", "Empty-state copy"],
        ["action_label", "str", "Empty hides the button"]
      ],
      usage: "serumui.components.empty_state(mut v, \"empty\", \"No projects\", \"Create one to start\", p, .New, \"New\")"
    },
    mechanical_keyboard: {
      title: "Mechanical keyboard", file: "src/components/mechanical_keyboard.blood", category: "Keyboard", fit: "A",
      description: "Interactive 75% sculpted mechanical keyboard from Velokey with tapered Keychron-style keycaps, live colorway switching, physical key sync, and synthesized switch audio.",
      signature: "pub fn mechanical_keyboard<Msg>(mut v: ui.View<Msg>, key: str, active_code: str, theme: KeyboardTheme, p: serumui.Palette, on_key: |str| -> Msg)",
      props: [
        ["active_code", "str", "Currently pressed key code (e.g. KeyA, Space, Escape)"],
        ["theme", "KeyboardTheme", "Classic, Crimson, Dolch, or Scarlet colorway"],
        ["on_key", "|str| -> Msg", "Callback emitted on key press"]
      ],
      usage: "serumui.components.mechanical_keyboard(mut v, \"kb\", s.active_key, .Crimson, p, .KeyPress)"
    },
    particle_scene: {
      title: "Particle scene", file: "src/components/particle_scene.blood", category: "Particles", fit: "A",
      description: "Particle world scene: a flock of particles morphs through five forms (blood drop, cube, sphere, heart, torus) over a nebula horizon with orbit rings, pulse rings and drifting embers.",
      signature: "pub fn particle_scene<Msg>(mut v: ui.View<Msg>, key: str, shape: u64, phase: f32, tick: u64, burst: f32, p: serumui.Palette)",
      props: [
        ["shape", "u64", "Active form: 0 blood drop, 1 cube, 2 sphere, 3 heart, 4 torus (clamped)"],
        ["phase", "f32", "Journey progress 0..1 (clamped) driving the orbit arc"],
        ["tick", "u64", "Frame counter at 60 ticks per second"],
        ["burst", "f32", "Energy pulse 0..1 — expands the flock, adds rings and embers"]
      ],
      usage: "serumui.components.particle_scene(mut v, \"scene\", s.shape, s.phase, s.tick, s.burst, p)"
    },
    particle_glyph: {
      title: "Particle glyph", file: "src/components/particle_glyph.blood", category: "Particles", fit: "A",
      description: "Particle blood drop: a smooth sculptural 3D blood drop formed from a shimmering liquid particle flock, with orbit rings, embers and a burst pulse.",
      signature: "pub fn particle_glyph<Msg>(mut v: ui.View<Msg>, key: str, tick: u64, burst: f32, p: serumui.Palette)",
      props: [
        ["tick", "u64", "Frame counter at 60 ticks per second"],
        ["burst", "f32", "Energy pulse 0..1 — expands the flock and brightens particles"]
      ],
      usage: "serumui.components.particle_glyph(mut v, \"glyph\", s.tick, s.burst, p)"
    },
    particle_cube: {
      title: "Particle cube", file: "src/components/particle_cube.blood", category: "Particles", fit: "A",
      description: "Particle cube: a rounded cube flock sampled across six faces, slowly turning in perspective with orbit rings, embers and a burst pulse.",
      signature: "pub fn particle_cube<Msg>(mut v: ui.View<Msg>, key: str, tick: u64, burst: f32, p: serumui.Palette)",
      props: [
        ["tick", "u64", "Frame counter at 60 ticks per second"],
        ["burst", "f32", "Energy pulse 0..1 — expands the flock and brightens particles"]
      ],
      usage: "serumui.components.particle_cube(mut v, \"cube\", s.tick, s.burst, p)"
    },
    particle_sphere: {
      title: "Particle sphere", file: "src/components/particle_sphere.blood", category: "Particles", fit: "A",
      description: "Particle sphere: a luminous orb flock on a Fibonacci lattice, slowly orbiting with depth-scaled particles, orbit rings, embers and a burst pulse.",
      signature: "pub fn particle_sphere<Msg>(mut v: ui.View<Msg>, key: str, tick: u64, burst: f32, p: serumui.Palette)",
      props: [
        ["tick", "u64", "Frame counter at 60 ticks per second"],
        ["burst", "f32", "Energy pulse 0..1 — expands the flock and brightens particles"]
      ],
      usage: "serumui.components.particle_sphere(mut v, \"sphere\", s.tick, s.burst, p)"
    },
    particle_heart: {
      title: "Particle heart", file: "src/components/particle_heart.blood", category: "Particles", fit: "A",
      description: "Particle heart-tree: a parametric heart canopy with a light interior fill over a sparse trunk and two branches, drifting gently in perspective.",
      signature: "pub fn particle_heart<Msg>(mut v: ui.View<Msg>, key: str, tick: u64, burst: f32, p: serumui.Palette)",
      props: [
        ["tick", "u64", "Frame counter at 60 ticks per second"],
        ["burst", "f32", "Energy pulse 0..1 — expands the flock and brightens particles"]
      ],
      usage: "serumui.components.particle_heart(mut v, \"heart\", s.tick, s.burst, p)"
    },
    particle_torus: {
      title: "Particle torus", file: "src/components/particle_torus.blood", category: "Particles", fit: "A",
      description: "Particle torus: a tilted particle ring — the loop that closes the five-shape journey — with orbit rings, embers and a burst pulse.",
      signature: "pub fn particle_torus<Msg>(mut v: ui.View<Msg>, key: str, tick: u64, burst: f32, p: serumui.Palette)",
      props: [
        ["tick", "u64", "Frame counter at 60 ticks per second"],
        ["burst", "f32", "Energy pulse 0..1 — expands the flock and brightens particles"]
      ],
      usage: "serumui.components.particle_torus(mut v, \"torus\", s.tick, s.burst, p)"
    },
    text_editor: {
      title: "Text editor", file: "src/components/text_editor.blood", category: "Inputs & AI", fit: "D",
      description: "Multiline native text editor built directly on Blood v0.0.28 ui.SharedDocument and View.editor_in_styled, with header chrome, mono/text mode, read-only badge and UTF-8 line/char stats.",
      signature: "pub fn text_editor<Msg>(mut v: ui.View<Msg>, key: str, label: str, doc: ui.SharedDocument, owner: ui.authority.Owner, text: str, cfg: TextEditorConfig, p: serumui.Palette)",
      props: [
        ["doc, owner", "SharedDocument, Owner", "Authoritative document and mounted pane owner from pkg/ui/editor.blood"],
        ["text", "str", "Committed text mirror used for live line and character counts"],
        ["cfg", "TextEditorConfig", "title, height, mono, show_stats, read_only"]
      ],
      usage: "serumui.components.text_editor(mut v, \"notes\", \"Notes\", s.doc, s.pane, s.text, TextEditorConfig.default(), p)"
    },
    markdown_editor: {
      title: "Markdown editor", file: "src/components/markdown_editor.blood", category: "Inputs & AI", fit: "D",
      description: "Native markdown editor with formatting toolbar (Heading, Bold, Italic, Code, Quote, List, Link), Write/Split/Preview modes and a pure-Blood live preview renderer.",
      signature: "pub fn markdown_editor<Msg>(mut v: ui.View<Msg>, key: str, title: str, doc: ui.SharedDocument, owner: ui.authority.Owner, preview_lines: [str], mode: MarkdownMode, height: f32, p: serumui.Palette, on_mode: |MarkdownMode| -> Msg, on_action: |MarkdownAction| -> Msg)",
      props: [
        ["mode", "MarkdownMode", "Write, Split, or Preview layout"],
        ["preview_lines", "[str]", "Bounded line slice rendered by markdown_preview (up to 64 rows)"],
        ["on_action", "|MarkdownAction| -> Msg", "Toolbar action emitted so the host commits ui.doc.Edit"]
      ],
      usage: "serumui.components.markdown_editor(mut v, \"md\", \"README.md\", s.doc, s.pane, s.lines, s.mode, 300.0, p, .SetMode, .Format)"
    },
    galaxy: {
      title: "Galaxy", file: "src/components/galaxy.blood", category: "Shaders", fit: "W",
      description: "Endless flight through a twinkling starfield with warp jumps, cursor repulsion and Serum-synced star palettes.",
      signature: "pub fn galaxy<Msg>(mut v: ui.View<Msg>, key: str, density: f32, warp: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["density", "f32", "Star layer density 0..1"],
        ["warp", "f32", "Warp jump streak strength 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.galaxy(\n    mut v, \"galaxy\", 0.7, 0.4, s.tick, p\n)"
    },
    light_tunnel: {
      title: "Light tunnel", file: "src/components/light_tunnel.blood", category: "Shaders", fit: "W",
      description: "Swirling fibre-optic tunnel where comets of light race into depth, steered by the cursor.",
      signature: "pub fn light_tunnel<Msg>(mut v: ui.View<Msg>, key: str, speed: f32, glow: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["speed", "f32", "Flight speed 0..1"],
        ["glow", "f32", "Comet luminance 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.light_tunnel(\n    mut v, \"tunnel\", 0.6, 0.8, s.tick, p\n)"
    },
    prismatic_burst: {
      title: "Prismatic burst", file: "src/components/prismatic_burst.blood", category: "Shaders", fit: "W",
      description: "Burst of prismatic light rays that leans toward the cursor and sends a wave of light outward on click.",
      signature: "pub fn prismatic_burst<Msg>(mut v: ui.View<Msg>, key: str, rays: u64, intensity: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["rays", "u64", "Ray fan count"],
        ["intensity", "f32", "Spectral brightness 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.prismatic_burst(\n    mut v, \"burst\", 12u64, 0.8, s.tick, p\n)"
    },
    light_pillar: {
      title: "Light pillar", file: "src/components/light_pillar.blood", category: "Shaders", fit: "W",
      description: "Swirling pillar of volumetric light that leans toward the cursor and surges on click.",
      signature: "pub fn light_pillar<Msg>(mut v: ui.View<Msg>, key: str, width: f32, glow: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["width", "f32", "Column radius 0..1"],
        ["glow", "f32", "Aura intensity 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.light_pillar(\n    mut v, \"pillar\", 0.5, 0.7, s.tick, p\n)"
    },
    liquid_ether: {
      title: "Liquid ether", file: "src/components/liquid_ether.blood", category: "Shaders", fit: "W",
      description: "Interactive glowing fluid simulation that swirls under the cursor, colored by flow velocity.",
      signature: "pub fn liquid_ether<Msg>(mut v: ui.View<Msg>, key: str, force: f32, viscosity: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["force", "f32", "Cursor impulse 0..1"],
        ["viscosity", "f32", "Fluid damping 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.liquid_ether(\n    mut v, \"ether\", 0.7, 0.3, s.tick, p\n)"
    },
    prism: {
      title: "Prism", file: "src/components/prism.blood", category: "Shaders", fit: "W",
      description: "Rotating spectral glass prism with volumetric dispersion, interactive tilt and live Serum tinting.",
      signature: "pub fn prism<Msg>(mut v: ui.View<Msg>, key: str, scale: f32, glow: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["scale", "f32", "Prism scale 0..1"],
        ["glow", "f32", "Dispersion bloom 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.prism(\n    mut v, \"prism\", 0.8, 0.75, s.tick, p\n)"
    },
    iridescence: {
      title: "Iridescence", file: "src/components/iridescence.blood", category: "Shaders", fit: "W",
      description: "Liquid iridescent surface with shifting pearlescent folds you can stir with the cursor.",
      signature: "pub fn iridescence<Msg>(mut v: ui.View<Msg>, key: str, amplitude: f32, speed: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["amplitude", "f32", "Fold distortion 0..1"],
        ["speed", "f32", "Phase speed 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.iridescence(\n    mut v, \"irid\", 0.5, 0.6, s.tick, p\n)"
    },
    silk: {
      title: "Silk", file: "src/components/silk.blood", category: "Shaders", fit: "W",
      description: "Flowing satin folds with glossy specular highlights that turn toward the cursor and ripple on click.",
      signature: "pub fn silk<Msg>(mut v: ui.View<Msg>, key: str, sheen: f32, speed: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["sheen", "f32", "Specular highlight 0..1"],
        ["speed", "f32", "Drift speed 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.silk(\n    mut v, \"silk\", 0.8, 0.5, s.tick, p\n)"
    },
    lightning: {
      title: "Lightning", file: "src/components/lightning.blood", category: "Shaders", fit: "W",
      description: "Crackling branching lightning arcs that bend toward the cursor and strike wherever you click.",
      signature: "pub fn lightning<Msg>(mut v: ui.View<Msg>, key: str, intensity: f32, branches: u64, tick: u64, p: serumui.Palette)",
      props: [
        ["intensity", "f32", "Arc energy 0..1"],
        ["branches", "u64", "Fork count"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.lightning(\n    mut v, \"bolt\", 0.85, 6u64, s.tick, p\n)"
    },
    plasma_wave: {
      title: "Plasma wave", file: "src/components/plasma_wave.blood", category: "Shaders", fit: "W",
      description: "Two ribbons of luminous plasma curling through each other with soft glow and white-hot cores.",
      signature: "pub fn plasma_wave<Msg>(mut v: ui.View<Msg>, key: str, speed: f32, amplitude: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["speed", "f32", "Ribbon drift 0..1"],
        ["amplitude", "f32", "Wave sweep 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.plasma_wave(\n    mut v, \"pwave\", 0.6, 0.7, s.tick, p\n)"
    },
    magic_rings: {
      title: "Magic rings", file: "src/components/magic_rings.blood", category: "Shaders", fit: "W",
      description: "Glowing concentric rings pulsing outward in a wave, swelling toward the cursor and flaring on click.",
      signature: "pub fn magic_rings<Msg>(mut v: ui.View<Msg>, key: str, rings: u64, pulse: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["rings", "u64", "Ring count"],
        ["pulse", "f32", "Expansion energy 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.magic_rings(\n    mut v, \"mrings\", 8u64, 0.6, s.tick, p\n)"
    },
    dark_veil: {
      title: "Dark veil", file: "src/components/dark_veil.blood", category: "Shaders", fit: "W",
      description: "Silky neural veil of light drifting in the dark and bending smoothly around the cursor.",
      signature: "pub fn dark_veil<Msg>(mut v: ui.View<Msg>, key: str, warp: f32, speed: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["warp", "f32", "Field warp 0..1"],
        ["speed", "f32", "Flow speed 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.dark_veil(\n    mut v, \"dveil\", 0.7, 0.5, s.tick, p\n)"
    },
    grid_scan: {
      title: "Grid scan", file: "src/components/grid_scan.blood", category: "Shaders", fit: "W",
      description: "3D perspective grid corridor swept by a glowing scanning beam that tracks your view.",
      signature: "pub fn grid_scan<Msg>(mut v: ui.View<Msg>, key: str, depth: f32, scan_pos: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["depth", "f32", "Corridor depth 0..1"],
        ["scan_pos", "f32", "Scan sweep 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.grid_scan(\n    mut v, \"gscan\", 0.7, 0.5, s.tick, p\n)"
    },
    acid_squares: {
      title: "Acid squares", file: "src/components/acid_squares.blood", category: "Shaders", fit: "W",
      description: "Rolling field of glossy bevelled squares rippling under two drifting colored studio lights.",
      signature: "pub fn acid_squares<Msg>(mut v: ui.View<Msg>, key: str, density: u64, wave: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["density", "u64", "Grid density"],
        ["wave", "f32", "Height amplitude 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.acid_squares(\n    mut v, \"acid\", 8u64, 0.7, s.tick, p\n)"
    },
    heatwave: {
      title: "Heatwave", file: "src/components/heatwave.blood", category: "Shaders", fit: "W",
      description: "Arcs of rising thermal shimmer warming around the cursor and radiating a heat wave on click.",
      signature: "pub fn heatwave<Msg>(mut v: ui.View<Msg>, key: str, heat: f32, arcs: u64, tick: u64, p: serumui.Palette)",
      props: [
        ["heat", "f32", "Thermal glow 0..1"],
        ["arcs", "u64", "Arc count"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.heatwave(\n    mut v, \"heat\", 0.8, 10u64, s.tick, p\n)"
    },
    sliced_waves: {
      title: "Sliced waves", file: "src/components/sliced_waves.blood", category: "Shaders", fit: "W",
      description: "Waves of colored light sliced into glowing 3D bars with depth-of-field focus following the cursor.",
      signature: "pub fn sliced_waves<Msg>(mut v: ui.View<Msg>, key: str, slices: u64, amplitude: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["slices", "u64", "Bar slice count"],
        ["amplitude", "f32", "Wave lift 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.sliced_waves(\n    mut v, \"swaves\", 14u64, 0.65, s.tick, p\n)"
    },
    pixel_blast: {
      title: "Pixel blast", file: "src/components/pixel_blast.blood", category: "Shaders", fit: "W",
      description: "Dithered pixel clouds that drift, shimmer and ripple under the cursor with an optional perspective floor.",
      signature: "pub fn pixel_blast<Msg>(mut v: ui.View<Msg>, key: str, pixel_size: f32, density: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["pixel_size", "f32", "Block scale 0..1"],
        ["density", "f32", "Cloud density 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.pixel_blast(\n    mut v, \"pblast\", 0.5, 0.7, s.tick, p\n)"
    },
    flux_lines: {
      title: "Flux lines", file: "src/components/flux_lines.blood", category: "Shaders", fit: "W",
      description: "Glowing field lines tracing a churning magnetic fluid, curled and revealed by the cursor magnet.",
      signature: "pub fn flux_lines<Msg>(mut v: ui.View<Msg>, key: str, curl: f32, lines: u64, tick: u64, p: serumui.Palette)",
      props: [
        ["curl", "f32", "Magnetic curl 0..1"],
        ["lines", "u64", "Field line count"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.flux_lines(\n    mut v, \"flux\", 0.6, 12u64, s.tick, p\n)"
    },
    splash_cursor: {
      title: "Splash cursor", file: "src/components/splash_cursor.blood", category: "Shaders", fit: "W",
      description: "Real-time Navier-Stokes ink fluid simulation that trails the cursor and bursts into colorful splashes on click.",
      signature: "pub fn splash_cursor<Msg>(mut v: ui.View<Msg>, key: str, swirl: f32, radius: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["swirl", "f32", "Vorticity curl 0..1"],
        ["radius", "f32", "Splat radius 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.splash_cursor(\n    mut v, \"splash\", 0.8, 0.5, s.tick, p\n)"
    },
    ghost_fibers: {
      title: "Ghost fibers", file: "src/components/ghost_fibers.blood", category: "Shaders", fit: "W",
      description: "Layered ribbons of fine glowing fibers that twist, fold and drift through soft depth of field.",
      signature: "pub fn ghost_fibers<Msg>(mut v: ui.View<Msg>, key: str, ribbons: u64, depth: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["ribbons", "u64", "Fiber strand count"],
        ["depth", "f32", "Depth focus spread 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.ghost_fibers(\n    mut v, \"ghost\", 10u64, 0.7, s.tick, p\n)"
    },
    aurora: {
      title: "Aurora", file: "src/components/aurora.blood", category: "Shaders", fit: "W",
      description: "Flowing aurora borealis shader adapted from React Bits (awesomebits.vercel.app) with cursor drift, WebGL2 simplex ribbons, and live Serum palette tinting.",
      signature: "pub fn aurora<Msg>(mut v: ui.View<Msg>, key: str, amplitude: f32, blend: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["amplitude", "f32", "Ribbon wave height 0..1"],
        ["blend", "f32", "Softness between sky and glow 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.aurora(\n    mut v, \"aurora\", 0.7, 0.5, s.tick, p\n)"
    },
    balatro: {
      title: "Balatro", file: "src/components/balatro.blood", category: "Shaders", fit: "W",
      description: "Swirling Balatro-inspired paint shader with crisp pixelation, cursor-stirred vortices and click whirlpools, mapped to Serum's active palette.",
      signature: "pub fn balatro<Msg>(mut v: ui.View<Msg>, key: str, swirl: f32, pixel_size: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["swirl", "f32", "Vortex twist strength 0..1"],
        ["pixel_size", "f32", "Pixel block granularity"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.balatro(\n    mut v, \"balatro\", 0.6, 4.0, s.tick, p\n)"
    },
    ferrofluid: {
      title: "Ferrofluid", file: "src/components/ferrofluid.blood", category: "Shaders", fit: "W",
      description: "Glossy sea of magnetic fluid where swells of spikes roll in and the pointer raises a reactive crown, with a native canvas spike-wave approximation.",
      signature: "pub fn ferrofluid<Msg>(mut v: ui.View<Msg>, key: str, intensity: f32, spikes: u64, tick: u64, p: serumui.Palette)",
      props: [
        ["intensity", "f32", "Magnetic field strength 0..1"],
        ["spikes", "u64", "Spike count (clamped safely)"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.ferrofluid(\n    mut v, \"ferro\", 0.8, 12u64, s.tick, p\n)"
    },
    molten_metal: {
      title: "Molten metal", file: "src/components/molten_metal.blood", category: "Shaders", fit: "W",
      description: "Swirling caustic filaments with white-hot cores that heat up under the cursor and flare on click, driven by active Serum tokens.",
      signature: "pub fn molten_metal<Msg>(mut v: ui.View<Msg>, key: str, heat: f32, flow: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["heat", "f32", "Core luminance intensity 0..1"],
        ["flow", "f32", "Filament advection speed 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.molten_metal(\n    mut v, \"molten\", 0.75, 0.5, s.tick, p\n)"
    },
    liquid_chrome: {
      title: "Liquid chrome", file: "src/components/liquid_chrome.blood", category: "Shaders", fit: "W",
      description: "Metallic chrome ribbons swirling through a dark pool with interactive cursor ripples and specular Serum palette highlights.",
      signature: "pub fn liquid_chrome<Msg>(mut v: ui.View<Msg>, key: str, speed: f32, amplitude: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["speed", "f32", "Flow speed 0..1"],
        ["amplitude", "f32", "Wave distortion 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.liquid_chrome(\n    mut v, \"chrome\", 0.5, 0.6, s.tick, p\n)"
    },
    topography: {
      title: "Topography", file: "src/components/topography.blood", category: "Shaders", fit: "W",
      description: "3D terrain drawn in glowing contour lines that rises under the cursor and radiates light pulses on click.",
      signature: "pub fn topography<Msg>(mut v: ui.View<Msg>, key: str, elevation: f32, levels: u64, tick: u64, p: serumui.Palette)",
      props: [
        ["elevation", "f32", "Ridge height 0..1"],
        ["levels", "u64", "Contour line count"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.topography(\n    mut v, \"topo\", 0.7, 8u64, s.tick, p\n)"
    },
    crt_warp: {
      title: "CRT warp", file: "src/components/crt_warp.blood", category: "Shaders", fit: "W",
      description: "Blocky plasma glowing on a curved CRT with scanlines, phosphor aperture mask, afterglow and pointer distortion.",
      signature: "pub fn crt_warp<Msg>(mut v: ui.View<Msg>, key: str, curvature: f32, scanlines: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["curvature", "f32", "Tube barrel warp 0..1"],
        ["scanlines", "f32", "Scanline contrast 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.crt_warp(\n    mut v, \"crt\", 0.4, 0.7, s.tick, p\n)"
    },
    holo_mosaic: {
      title: "Holo mosaic", file: "src/components/holo_mosaic.blood", category: "Shaders", fit: "W",
      description: "Holographic tiles splitting light into sweeping spectrum flashes with glitter and click waves, bound to the active Serum palette.",
      signature: "pub fn holo_mosaic<Msg>(mut v: ui.View<Msg>, key: str, tiles: u64, shimmer: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["tiles", "u64", "Mosaic density"],
        ["shimmer", "f32", "Spectral glint intensity 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.holo_mosaic(\n    mut v, \"holo\", 24u64, 0.8, s.tick, p\n)"
    },
    light_rays: {
      title: "Light rays", file: "src/components/light_rays.blood", category: "Shaders", fit: "W",
      description: "Volumetric light shafts with atmospheric haze and pointer steering, rendered via WebGL2 with a native canvas ray-fan fallback.",
      signature: "pub fn light_rays<Msg>(mut v: ui.View<Msg>, key: str, spread: f32, intensity: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["spread", "f32", "Beam cone width 0..1"],
        ["intensity", "f32", "Ray brightness 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.light_rays(\n    mut v, \"rays\", 0.6, 0.8, s.tick, p\n)"
    },
    radar: {
      title: "Radar", file: "src/components/radar.blood", category: "Shaders", fit: "W",
      description: "Phosphor radar scope whose rotating sweep leaves an afterglow trail and illuminates moving contacts.",
      signature: "pub fn radar<Msg>(mut v: ui.View<Msg>, key: str, sweep_speed: f32, contacts: u64, tick: u64, p: serumui.Palette)",
      props: [
        ["sweep_speed", "f32", "Sweep rotation speed 0..1"],
        ["contacts", "u64", "Active target blips"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.radar(\n    mut v, \"radar\", 0.5, 6u64, s.tick, p\n)"
    },
    meta_balls: {
      title: "Meta balls", file: "src/components/meta_balls.blood", category: "Display", fit: "W",
      description: "Liquid metaballs that merge, stretch and pinch apart with a cursor-driven blob, themed from the active Serum palette.",
      signature: "pub fn meta_balls<Msg>(mut v: ui.View<Msg>, key: str, count: u64, merge: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["count", "u64", "Blob count"],
        ["merge", "f32", "Metaball threshold blend 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.meta_balls(\n    mut v, \"meta\", 5u64, 0.7, s.tick, p\n)"
    },
    electric_border: {
      title: "Electric border", file: "src/components/electric_border.blood", category: "Surfaces", fit: "A",
      description: "Crackling electric arcs that trace a card outline, surge near the cursor and leap off in sparks.",
      signature: "pub fn electric_border<Msg>(mut v: ui.View<Msg>, key: str, label: str, chaos: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["label", "str", "Card caption"],
        ["chaos", "f32", "Arc turbulence 0..1"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.electric_border(\n    mut v, \"eb\", \"High voltage\", 0.5, s.tick, p\n)"
    },
    hold_button: {
      title: "Hold button", file: "src/components/hold_button.blood", category: "Buttons", fit: "A",
      description: "Hold-to-confirm button whose liquid fill rises while pressed, snaps back if released early, and locks into a confirmed state.",
      signature: "pub fn hold_button<Msg>(mut v: ui.View<Msg>, key: str, label: str, progress: f32, done: bool, p: serumui.Palette, move msg: Msg)",
      props: [
        ["label", "str", "Action caption"],
        ["progress", "f32", "Fill ratio 0..1"],
        ["done", "bool", "Confirmed state"],
        ["msg", "Msg", "Message on confirm"]
      ],
      usage: "serumui.components.hold_button(\n    mut v, \"hb\", \"Hold to purge\", s.fill, s.done, p, .Purge\n)"
    },
    slosh_gauge: {
      title: "Slosh gauge", file: "src/components/slosh_gauge.blood", category: "Data", fit: "A",
      description: "Calibrated vertical level meter with a sloshing liquid surface that responds smoothly to drag velocity and tilt.",
      signature: "pub fn slosh_gauge<Msg>(mut v: ui.View<Msg>, key: str, label: str, level: f32, tilt: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["label", "str", "Metric label"],
        ["level", "f32", "Fill level 0..1"],
        ["tilt", "f32", "Meniscus slosh angle"],
        ["tick", "u64", "Frame clock"]
      ],
      usage: "serumui.components.slosh_gauge(\n    mut v, \"sg\", \"Load\", 0.62, 0.2, s.tick, p\n)"
    },
    agent_trace: {
      title: "Agent trace", file: "src/components/agent_trace.blood", category: "Inputs & AI", fit: "D",
      description: "Live reasoning trace with current step, running timer and fold to 'Thought for Ns', plus a tool-call status card and human-in-the-loop verification gate.",
      signature: "pub fn agent_trace<Msg>(mut v: ui.View<Msg>, key: str, status: u64, label: str, seconds: f32, expanded: bool, p: serumui.Palette)",
      props: [
        ["status", "u64", "0 thinking, 1 verifying, 2 done, 3 stopped"],
        ["label", "str", "Current reasoning step"],
        ["seconds", "f32", "Elapsed reasoning time"],
        ["expanded", "bool", "Show the trace rows"]
      ],
      usage: "serumui.components.agent_trace(\n    mut v, \"trace\", 0u64, \"Reading the calendar\",\n    2.4, true, p\n)"
    },
    hypnotic_pattern: {
      title: "Hypnotic pattern", file: "src/components/hypnotic_pattern.blood", category: "Display", fit: "D",
      description: "Seamless 60 FPS op-art tile loop with six kaleidoscopic styles — lotus bloom, moiré rings, pinwheel, warped checker, wave lattice and starburst rays — coloured from the active Serum tokens.",
      signature: "pub fn hypnotic_pattern<Msg>(mut v: ui.View<Msg>, key: str, style: u64, tiles: u64, tick: u64, p: serumui.Palette)",
      props: [
        ["style", "u64", "0 lotus, 1 moiré, 2 spiral, 3 checker, 4 lattice, 5 rays"],
        ["tiles", "u64", "Tile repetitions"],
        ["tick", "u64", "Loop clock"]
      ],
      usage: "serumui.components.hypnotic_pattern(\n    mut v, \"tile\", 0u64, 2u64,\n    s.tick, p\n)"
    },
    photo_dither: {
      title: "Photo dither", file: "src/components/photo_dither.blood", category: "Display", fit: "D",
      description: "Real Bayer 8×8 ordered dithering, Atkinson and Floyd–Steinberg error diffusion, rotated CMYK halftone screens, duotone and ASCII on live image input, all mapped to the active Serum ramp.",
      signature: "pub fn photo_dither<Msg>(mut v: ui.View<Msg>, key: str, mode: u64, cell: u64, level: f32, p: serumui.Palette)",
      props: [
        ["mode", "u64", "0 Bayer, 1 Atkinson, 2 Floyd, 3 halftone, 4 duotone, 5 ASCII"],
        ["cell", "u64", "Sample cell size"],
        ["level", "f32", "Contrast / threshold bias"]
      ],
      usage: "serumui.components.photo_dither(\n    mut v, \"dither\", 1u64, 3u64,\n    1.15, p\n)"
    },
    dot_sphere_orb: {
      title: "Dot sphere orb", file: "src/components/dot_sphere_orb.blood", category: "Particles", fit: "W",
      description: "Thousands of tiny dots arranged in latitudinal bands on a rotating sphere, with voice amplitude, band breathing and state-driven accent highlights.",
      signature: "pub fn dot_sphere_orb<Msg>(mut v: ui.View<Msg>, key: str, state: u64, amplitude: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["state", "u64", "0 idle, 1 listening, 2 thinking, 3 speaking, 4 working"],
        ["amplitude", "f32", "Voice ripple strength 0..1"],
        ["tick", "u64", "Rotation clock"]
      ],
      usage: "serumui.components.dot_sphere_orb(\n    mut v, \"orb\", 3u64, s.amp,\n    s.tick, p\n)"
    },
    split_flap_board: {
      title: "Split-flap board", file: "src/components/split_flap_board.blood", category: "Display", fit: "D",
      description: "Mechanical departure-board glyphs that split on a horizontal hinge — the old top flap falls away, then the new bottom flap swings into place with a shadow.",
      signature: "pub fn split_flap_board<Msg>(mut v: ui.View<Msg>, key: str, text: str, flip: f32, accent: bool, p: serumui.Palette)",
      props: [
        ["text", "str", "Row of characters"],
        ["flip", "f32", "0..1 flap transition progress"],
        ["accent", "bool", "Highlight the active row"]
      ],
      usage: "serumui.components.split_flap_board(\n    mut v, \"board\", \"SERUM 0.0.25\",\n    s.flip, true, p\n)"
    },
    fluted_glass: {
      title: "Fluted glass", file: "src/components/fluted_glass.blood", category: "Surfaces", fit: "W",
      description: "WebGL2 reeded-glass pane that refracts media through vertical cylindrical flutes with lenticular echoes, specular rib crests and a pointer-driven leading edge.",
      signature: "pub fn fluted_glass<Msg>(mut v: ui.View<Msg>, key: str, ribs: u64, cover: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["ribs", "u64", "Flute count across the pane"],
        ["cover", "f32", "0..1 pane coverage"],
        ["tick", "u64", "Caustic drift clock"]
      ],
      usage: "serumui.components.fluted_glass(\n    mut v, \"glass\", 24u64, 0.7,\n    s.tick, p\n)"
    },
    sticker_peel: {
      title: "Sticker peel", file: "src/components/sticker_peel.blood", category: "Surfaces", fit: "A",
      description: "Die-cut sticker with a thick paper border and soft shadow that curls back toward the pointer on hover and detaches on click.",
      signature: "pub fn sticker_peel<Msg>(mut v: ui.View<Msg>, key: str, label: str, peel: f32, detached: bool, round: bool, p: serumui.Palette)",
      props: [
        ["label", "str", "Sticker face caption"],
        ["peel", "f32", "0..1 corner curl"],
        ["detached", "bool", "Pulled-off state"],
        ["round", "bool", "Circular die-cut"]
      ],
      usage: "serumui.components.sticker_peel(\n    mut v, \"sticker\", \"SERUM\",\n    s.peel, s.detached, true, p\n)"
    },
    gooey_menu: {
      title: "Gooey menu", file: "src/components/gooey_menu.blood", category: "Navigation", fit: "A",
      description: "Liquid dropdown where a pill morphs and fuses with a dropping panel through a metaball threshold, with spring physics and staggered option rows.",
      signature: "pub fn gooey_menu<Msg>(mut v: ui.View<Msg>, key: str, selected: u64, progress: f32, expanded: bool, p: serumui.Palette)",
      props: [
        ["selected", "u64", "Selected option index"],
        ["progress", "f32", "0..1 drop and merge progress"],
        ["expanded", "bool", "Show option rows"]
      ],
      usage: "serumui.components.gooey_menu(\n    mut v, \"menu\", s.selected,\n    s.progress, s.open, p\n)"
    },
    crystal_prompt: {
      title: "Crystal prompt", file: "src/components/crystal_prompt.blood", category: "Inputs & AI", fit: "A",
      description: "AI prompt composer with an edge-to-edge pixel-crystal lattice along the bottom that ripples organically and rises into a magnetic spire toward pointer hover, with model selector, attachments and voice toggle.",
      signature: "pub fn crystal_prompt<Msg>(mut v: ui.View<Msg>, key: str, text: str, model: str, listening: bool, hover_x: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["text", "str", "Current prompt text"],
        ["model", "str", "Active model chip"],
        ["listening", "bool", "Voice listening state"],
        ["hover_x", "f32", "Normalized pointer X for the crystal spire"],
        ["tick", "u64", "Wave animation clock"]
      ],
      usage: "serumui.components.crystal_prompt(\n    mut v, \"prompt\", s.text, \"Auto\",\n    true, s.hover_x, s.tick, p\n)"
    },
    agent_face: {
      title: "Agent face", file: "src/components/agent_face.blood", category: "Inputs & AI", fit: "A",
      description: "A black lacquer pebble with glowing eyes and a colour rim light that shifts across idle, listening, thinking, searching, creating and speaking states.",
      signature: "pub fn agent_face<Msg>(mut v: ui.View<Msg>, key: str, state: u64, gaze_x: f32, gaze_y: f32, level: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["state", "u64", "Expression 0..5"],
        ["gaze_x", "f32", "Horizontal eye/head turn -1..1"],
        ["gaze_y", "f32", "Vertical eye/head turn -1..1"],
        ["level", "f32", "Voice amplitude 0..1"],
        ["tick", "u64", "Ambient clock"]
      ],
      usage: "serumui.components.agent_face(\n    mut v, \"face\", 1u64, s.gaze_x, s.gaze_y,\n    s.level, s.tick, p\n)"
    },
    agent_state_orb: {
      title: "Agent state orb", file: "src/components/agent_state_orb.blood", category: "Inputs & AI", fit: "A",
      description: "One dotted indicator for every agent action — 196 depth-sorted dots morph between nine formations (thinking, listening, speaking, searching, working, planning, building, analyzing, processing) with a staggered ripple.",
      signature: "pub fn agent_state_orb<Msg>(mut v: ui.View<Msg>, key: str, action: u64, from: u64, morph: f32, tick: u64, p: serumui.Palette)",
      props: [
        ["action", "u64", "Target formation 0..8"],
        ["from", "u64", "Previous formation for the morph"],
        ["morph", "f32", "0..1 morph progress"],
        ["tick", "u64", "Ambient motion clock"]
      ],
      usage: "serumui.components.agent_state_orb(\n    mut v, \"orb\", 0u64, 3u64, s.morph,\n    s.tick, p\n)"
    },
    specular_button: {
      title: "Specular button", file: "src/components/specular_button.blood", category: "Buttons", fit: "A",
      description: "Pointer-tracked glass button whose rim catches a moving specular highlight, with an inner glass wash, press travel and a clean reduced-motion state.",
      signature: "pub fn specular_button<Msg>(mut v: ui.View<Msg>, key: str, label: str, glow: f32, p: serumui.Palette, move msg: Msg)",
      props: [
        ["label", "str", "Button caption"],
        ["glow", "f32", "Pointer-driven highlight intensity 0..1"],
        ["msg", "Msg", "Message emitted on press"]
      ],
      usage: "serumui.components.specular_button(\n    mut v, \"deploy\", \"Deploy to production\", s.glow, p, .Deploy\n)"
    },
    fuse_button: {
      title: "Fuse button", file: "src/components/fuse_button.blood", category: "Buttons", fit: "A",
      description: "Two-step action button: the first press lights a burning fuse along the rim, then the label swaps to Done with an Undo window that re-arms if clicked.",
      signature: "pub fn fuse_button<Msg>(mut v: ui.View<Msg>, key: str, label: str, progress: f32, done: bool, p: serumui.Palette, move arm: Msg, move undo: Msg)",
      props: [
        ["label", "str", "Idle action caption"],
        ["progress", "f32", "Fuse burn progress 0..1"],
        ["done", "bool", "Completed state showing Undo"],
        ["arm, undo", "Msg", "First press and undo messages"]
      ],
      usage: "serumui.components.fuse_button(\n    mut v, \"erase\", \"Erase workspace\", s.fuse, s.done, p, .ArmErase, .UndoErase\n)"
    },
    pulse_heart: {
      title: "Pulse heart", file: "src/components/pulse_heart.blood", category: "Buttons", fit: "A",
      description: "Like button with a damped heart pulse on press, a ring of burst dots, a 3D flip and a rolling count that springs to the new total.",
      signature: "pub fn pulse_heart<Msg>(mut v: ui.View<Msg>, key: str, count: u32, liked: bool, p: serumui.Palette, move toggle: Msg)",
      props: [
        ["count", "u32", "Current like total"],
        ["liked", "bool", "Highlighted state"],
        ["toggle", "Msg", "Message emitted on press"]
      ],
      usage: "serumui.components.pulse_heart(\n    mut v, \"like\", s.likes, s.liked, p, .ToggleLike\n)"
    },
    sling_button: {
      title: "Sling button", file: "src/components/sling_button.blood", category: "Buttons", fit: "A",
      description: "Send button you pull back like a slingshot: drag past the threshold, release to fire the arrow with spring recoil, or let it snap home below threshold.",
      signature: "pub fn sling_button<Msg>(mut v: ui.View<Msg>, key: str, label: str, pull: f32, fired: bool, p: serumui.Palette, move send: Msg)",
      props: [
        ["pull", "f32", "Pull-back stretch 0..1"],
        ["fired", "bool", "Arrow released state"],
        ["send", "Msg", "Message emitted when the sling fires"]
      ],
      usage: "serumui.components.sling_button(\n    mut v, \"send\", \"Send brief\", s.pull, s.fired, p, .Send\n)"
    },
    fold_send: {
      title: "Fold send", file: "src/components/fold_send.blood", category: "Buttons", fit: "A",
      description: "Paper-plane send button: press to fold the message, fly the plane along an arc, then settle into Sent with an automatic retry state on failure.",
      signature: "pub fn fold_send<Msg>(mut v: ui.View<Msg>, key: str, label: str, stage: u32, p: serumui.Palette, move send: Msg)",
      props: [
        ["label", "str", "Idle button caption"],
        ["stage", "u32", "0 idle, 1 folding, 2 flying, 3 sent, 4 retry"],
        ["send", "Msg", "Message emitted when send or retry is pressed"]
      ],
      usage: "serumui.components.fold_send(\n    mut v, \"brief\", \"Send brief\", s.stage, p, .SendBrief\n)"
    },
    border_glow: {
      title: "Border glow", file: "src/components/border_glow.blood", category: "Surfaces", fit: "A",
      description: "Card whose border lights up under a pointer-tracked radial glow, with an iris edge highlight, a soft interior wash and an accent ring on press.",
      signature: "pub fn border_glow<Msg>(mut v: ui.View<Msg>, key: str, title: str, focus: f32, p: serumui.Palette)",
      props: [
        ["title", "str", "Card heading"],
        ["focus", "f32", "Glow intensity 0..1"],
        ["p", "serumui.Palette", "Active Serum palette"]
      ],
      usage: "serumui.components.border_glow(\n    mut v, \"glow-card\", \"Edge-lit surface\", s.focus, p\n)"
    },
    pixel_card: {
      title: "Pixel card", file: "src/components/pixel_card.blood", category: "Surfaces", fit: "A",
      description: "Card whose surface dissolves into a grid of canvas pixels on hover, revealing an accent-tinted underlay, then reassembles with per-cell spring timing.",
      signature: "pub fn pixel_card<Msg>(mut v: ui.View<Msg>, key: str, label: str, active: bool, p: serumui.Palette)",
      props: [
        ["label", "str", "Card caption"],
        ["active", "bool", "True dissolves the pixel grid"],
        ["p", "serumui.Palette", "Active Serum palette"]
      ],
      usage: "serumui.components.pixel_card(\n    mut v, \"pixels\", \"Pixel surface\", s.hover, p\n)"
    },
    profile_card: {
      title: "Profile card", file: "src/components/profile_card.blood", category: "Surfaces", fit: "A",
      description: "3D tilt profile card with a holographic foil sweep, pointer-tracked glare, dynamic highlight and an inline SVG portrait.",
      signature: "pub fn profile_card<Msg>(mut v: ui.View<Msg>, key: str, name: str, role: str, tiltX: f32, tiltY: f32, p: serumui.Palette)",
      props: [
        ["name, role", "str", "Identity shown on the card"],
        ["tiltX, tiltY", "f32", "Pointer tilt in -1..1"],
        ["p", "serumui.Palette", "Active Serum palette"]
      ],
      usage: "serumui.components.profile_card(\n    mut v, \"profile\", \"Noor Adeyemi\", \"Design engineer\", s.tx, s.ty, p\n)"
    },
    bounce_cards: {
      title: "Bounce cards", file: "src/components/bounce_cards.blood", category: "Surfaces", fit: "A",
      description: "A fan of stacked cards that springs apart on hover or press, each rotating and lifting on its own spring, with inline SVG artwork and captions.",
      signature: "pub fn bounce_cards<Msg>(mut v: ui.View<Msg>, key: str, spread: f32, pressed: bool, p: serumui.Palette, move toggle: Msg)",
      props: [
        ["spread", "f32", "Fan-open progress 0..1"],
        ["pressed", "bool", "Held state"],
        ["toggle", "Msg", "Message emitted on press"]
      ],
      usage: "serumui.components.bounce_cards(\n    mut v, \"fan\", s.spread, s.pressed, p, .ToggleFan\n)"
    },
    decay_card: {
      title: "Decay card", file: "src/components/decay_card.blood", category: "Surfaces", fit: "W",
      description: "WebGL2 card whose poster artwork tears and melts under a noise turbulence field, with pointer-driven decay and procedural poster art.",
      signature: "pub fn decay_card<Msg>(mut v: ui.View<Msg>, key: str, title: str, decay: f32, p: serumui.Palette)",
      props: [
        ["title", "str", "Card heading"],
        ["decay", "f32", "Decay amount 0..1"],
        ["p", "serumui.Palette", "Active Serum palette"]
      ],
      usage: "serumui.components.decay_card(\n    mut v, \"decay\", \"Nothing lasts\", s.decay, p\n)"
    },
    pill_nav: {
      title: "Pill nav", file: "src/components/pill_nav.blood", category: "Navigation", fit: "A",
      description: "Floating pill navigation with a spring-driven active pill, hover label roll, mobile overlay and scroll-reactive blending.",
      signature: "pub fn pill_nav<Msg>(mut v: ui.View<Msg>, key: str, active: u32, p: serumui.Palette, select: |u32| -> Msg)",
      props: [
        ["active", "u32", "Index of the active link"],
        ["select", "|u32| -> Msg", "Message constructor for the chosen link"]
      ],
      usage: "serumui.components.pill_nav(\n    mut v, \"pill-nav\", s.tab, p, .PickTab\n)"
    },
    card_nav: {
      title: "Card nav", file: "src/components/card_nav.blood", category: "Navigation", fit: "A",
      description: "Top navigation that expands into a card of link sections, with staggered link reveal, a rotating menu button and scroll collapse.",
      signature: "pub fn card_nav<Msg>(mut v: ui.View<Msg>, key: str, open: bool, p: serumui.Palette, move toggle: Msg)",
      props: [
        ["open", "bool", "Expanded card state"],
        ["toggle", "Msg", "Message emitted by the menu button"]
      ],
      usage: "serumui.components.card_nav(\n    mut v, \"card-nav\", s.menuOpen, p, .ToggleMenu\n)"
    },
    staggered_menu: {
      title: "Staggered menu", file: "src/components/staggered_menu.blood", category: "Navigation", fit: "A",
      description: "Full-screen staggered menu: panels slide in sequence, links rise one by one and a social strip follows. WAAPI-driven with a reduced-motion fallback.",
      signature: "pub fn staggered_menu<Msg>(mut v: ui.View<Msg>, key: str, open: bool, p: serumui.Palette, move toggle: Msg)",
      props: [
        ["open", "bool", "Menu visible state"],
        ["toggle", "Msg", "Message emitted by the menu toggle"]
      ],
      usage: "serumui.components.staggered_menu(\n    mut v, \"menu\", s.open, p, .ToggleMenu\n)"
    },
    line_sidebar: {
      title: "Line sidebar", file: "src/components/line_sidebar.blood", category: "Navigation", fit: "A",
      description: "Sidebar list with a single accent line that travels between active items, stretching on hover and snapping on select.",
      signature: "pub fn line_sidebar<Msg>(mut v: ui.View<Msg>, key: str, active: u32, p: serumui.Palette, select: |u32| -> Msg)",
      props: [
        ["active", "u32", "Index of the selected row"],
        ["select", "|u32| -> Msg", "Message constructor for the chosen row"]
      ],
      usage: "serumui.components.line_sidebar(\n    mut v, \"side-nav\", s.section, p, .PickSection\n)"
    },
    elastic_slider: {
      title: "Elastic slider", file: "src/components/elastic_slider.blood", category: "Inputs & AI", fit: "A",
      description: "Range slider with an elastic thumb and rubber-band track: drag past either end to stretch, release to snap, with a live value readout.",
      signature: "pub fn elastic_slider<Msg>(mut v: ui.View<Msg>, key: str, value: f32, p: serumui.Palette, change: |f32| -> Msg)",
      props: [
        ["value", "f32", "Current value 0..1"],
        ["change", "|f32| -> Msg", "Message constructor for the new value"]
      ],
      usage: "serumui.components.elastic_slider(\n    mut v, \"volume\", s.volume, p, .SetVolume\n)"
    },
    rubber_segment: {
      title: "Rubber segment", file: "src/components/rubber_segment.blood", category: "Inputs & AI", fit: "A",
      description: "Segmented control whose active indicator stretches toward the pointer like rubber and springs into place on select.",
      signature: "pub fn rubber_segment<Msg>(mut v: ui.View<Msg>, key: str, options: [str], active: u32, p: serumui.Palette, select: |u32| -> Msg)",
      props: [
        ["options", "[str]", "Segment labels (2 to 4)"],
        ["active", "u32", "Selected index"],
        ["select", "|u32| -> Msg", "Message constructor for the chosen segment"]
      ],
      usage: "serumui.components.rubber_segment(\n    mut v, \"density\", [\"Comfortable\", \"Compact\", \"Dense\"], s.density, p, .SetDensity\n)"
    },
    scrub_field: {
      title: "Scrub field", file: "src/components/scrub_field.blood", category: "Inputs & AI", fit: "A",
      description: "Number input you drag horizontally to scrub: pointer velocity tilts the value, arrow keys step, and the readout decays back to rest.",
      signature: "pub fn scrub_field<Msg>(mut v: ui.View<Msg>, key: str, label: str, value: f32, p: serumui.Palette, change: |f32| -> Msg)",
      props: [
        ["label", "str", "Field label"],
        ["value", "f32", "Current number"],
        ["change", "|f32| -> Msg", "Message constructor for the new value"]
      ],
      usage: "serumui.components.scrub_field(\n    mut v, \"radius\", \"Corner radius\", s.radius, p, .SetRadius\n)"
    },
    glide_select: {
      title: "Glide select", file: "src/components/glide_select.blood", category: "Inputs & AI", fit: "A",
      description: "Custom select with a gliding highlighted row, spring popover, type-ahead and full keyboard navigation.",
      signature: "pub fn glide_select<Msg>(mut v: ui.View<Msg>, key: str, options: [str], active: u32, open: bool, p: serumui.Palette, select: |u32| -> Msg, move toggle: Msg)",
      props: [
        ["options", "[str]", "Option labels"],
        ["active", "u32", "Selected index"],
        ["open", "bool", "Popover state"],
        ["select, toggle", "Msgs", "Select and open/close messages"]
      ],
      usage: "serumui.components.glide_select(\n    mut v, \"region\", [\"Frankfurt\", \"Virginia\", \"Singapore\"], s.region, s.open, p, .SetRegion, .ToggleRegion\n)"
    },
    spring_check: {
      title: "Spring check", file: "src/components/spring_check.blood", category: "Inputs & AI", fit: "A",
      description: "Checkbox with a spring-drawn tick, press squish and a subtle accent ring; supports checked, mixed and disabled states.",
      signature: "pub fn spring_check<Msg>(mut v: ui.View<Msg>, key: str, label: str, checked: bool, p: serumui.Palette, move toggle: Msg)",
      props: [
        ["label", "str", "Checkbox caption"],
        ["checked", "bool", "Checked state"],
        ["toggle", "Msg", "Message emitted on toggle"]
      ],
      usage: "serumui.components.spring_check(\n    mut v, \"terms\", \"Email me on new drops\", s.checked, p, .ToggleTerms\n)"
    },
    counter: {
      title: "Counter", file: "src/components/counter.blood", category: "Display", fit: "A",
      description: "Odometer-style number where each digit is a ten-numeral strip driven by a damped spring, with motion blur, width interpolation for appearing digits and locale grouping.",
      signature: "pub fn counter<Msg>(mut v: ui.View<Msg>, key: str, value: i64, bump: f32, p: serumui.Palette)",
      props: [
        ["value", "i64", "Displayed integer"],
        ["bump", "f32", "Extra roll energy 0..1"],
        ["p", "serumui.Palette", "Active Serum palette"]
      ],
      usage: "serumui.components.counter(\n    mut v, \"requests\", s.requests, s.bump, p\n)"
    },
    key_reveal: {
      title: "Key reveal", file: "src/components/key_reveal.blood", category: "Display", fit: "A",
      description: "Secret field that masks its middle run with dots and reveals character by character on hold or toggle, with a five-second countdown ring and copy feedback.",
      signature: "pub fn key_reveal<Msg>(mut v: ui.View<Msg>, key: str, secret: str, revealed: bool, p: serumui.Palette, move toggle: Msg)",
      props: [
        ["secret", "str", "Full secret value"],
        ["revealed", "bool", "True shows the masked run"],
        ["toggle", "Msg", "Message emitted by the eye button"]
      ],
      usage: "serumui.components.key_reveal(\n    mut v, \"api-key\", s.key, s.revealed, p, .ToggleReveal\n)"
    },
    status_mark: {
      title: "Status mark", file: "src/components/status_mark.blood", category: "Feedback", fit: "A",
      description: "Single glyph for five task states: dashed pending ring, spinning or progress-tracked running arc, check or cross completion, with an optional strike-through label.",
      signature: "pub fn status_mark<Msg>(mut v: ui.View<Msg>, key: str, status: u32, progress: f32, label: str, p: serumui.Palette)",
      props: [
        ["status", "u32", "0 pending, 1 running, 2 done, 3 failed, 4 cancelled"],
        ["progress", "f32", "Determinate progress 0..1 for running"],
        ["label", "str", "Optional state label"],
        ["p", "serumui.Palette", "Active Serum palette"]
      ],
      usage: "serumui.components.status_mark(\n    mut v, \"deploy\", s.state, s.progress, \"Deploying\", p\n)"
    },
    call_chip: {
      title: "Call chip", file: "src/components/call_chip.blood", category: "Feedback", fit: "A",
      description: "Compact tool-call pill: icon rolls between tool, check and retry, fill tracks expected duration, green wash or red error shake, and the error chip becomes the retry button.",
      signature: "pub fn call_chip<Msg>(mut v: ui.View<Msg>, key: str, tool: str, arg: str, status: u32, ms: u32, p: serumui.Palette, move retry: Msg)",
      props: [
        ["tool, arg", "str", "Tool name and argument line"],
        ["status", "u32", "0 idle, 1 running, 2 done, 3 error"],
        ["ms", "u32", "Elapsed milliseconds"],
        ["retry", "Msg", "Message emitted when the error chip is pressed"]
      ],
      usage: "serumui.components.call_chip(\n    mut v, \"call\", \"bash\", \"npm test\", s.state, s.ms, p, .RetryCall\n)"
    },
    warm_tooltip: {
      title: "Warm tooltip", file: "src/components/warm_tooltip.blood", category: "Feedback", fit: "A",
      description: "Group-aware tooltip with a cold fuse delay, warm window for instant swaps, glide between anchors and lean into travel; keyboard and touch long-press supported.",
      signature: "pub fn warm_tooltip<Msg>(mut v: ui.View<Msg>, key: str, label: str, side: u32, p: serumui.Palette)",
      props: [
        ["label", "str", "Tooltip text"],
        ["side", "u32", "0 top, 1 right, 2 bottom, 3 left"],
        ["p", "serumui.Palette", "Active Serum palette"]
      ],
      usage: "serumui.components.warm_tooltip(\n    mut v, \"tip\", \"Align left\", 0, p\n)"
    },
    hero_section: {
      title: "Hero section", file: "src/components/hero_section.blood", category: "Blocks", fit: "D",
      description: "Original SerumUI hero: editorial headline with serif accent swash, install command copy, stat strip and a three-tile component tray.",
      signature: "pub fn hero_section<Msg>(mut v: ui.View<Msg>, key: str, title: str, sub: str, p: serumui.Palette, move primary: Msg, move secondary: Msg)",
      props: [
        ["title, sub", "str", "Headline and supporting line"],
        ["primary, secondary", "Msg", "Call-to-action messages"]
      ],
      usage: "serumui.components.hero_section(\n    mut v, \"hero\", \"Components with a pulse.\", \"128 native components.\", p, .Explore, .Palettes\n)"
    },
    pricing_section: {
      title: "Pricing section", file: "src/components/pricing_section.blood", category: "Blocks", fit: "D",
      description: "Original SerumUI pricing block: three tiers, monthly and yearly toggle with tweened prices, highlighted Pro plan and trust notes.",
      signature: "pub fn pricing_section<Msg>(mut v: ui.View<Msg>, key: str, yearly: bool, p: serumui.Palette, move toggle: Msg, choose: |u32| -> Msg)",
      props: [
        ["yearly", "bool", "Yearly billing state"],
        ["toggle", "Msg", "Message emitted by the billing toggle"],
        ["choose", "|u32| -> Msg", "Plan selection constructor"]
      ],
      usage: "serumui.components.pricing_section(\n    mut v, \"pricing\", s.yearly, p, .ToggleBilling, .ChoosePlan\n)"
    },
    faq_section: {
      title: "FAQ section", file: "src/components/faq_section.blood", category: "Blocks", fit: "D",
      description: "Original SerumUI FAQ: sticky intro card and single-open accordion with animated grid rows, rotating plus icons and arrow-key roving.",
      signature: "pub fn faq_section<Msg>(mut v: ui.View<Msg>, key: str, open: u32, p: serumui.Palette, toggle: |u32| -> Msg)",
      props: [
        ["open", "u32", "Index of the open question, or 999 for none"],
        ["toggle", "|u32| -> Msg", "Message constructor for the pressed question"]
      ],
      usage: "serumui.components.faq_section(\n    mut v, \"faq\", s.openFaq, p, .ToggleFaq\n)"
    },
    footer_section: {
      title: "Footer section", file: "src/components/footer_section.blood", category: "Blocks", fit: "D",
      description: "Original SerumUI footer: brand column with status pill, three link columns, validated newsletter form, giant wordmark and social bar.",
      signature: "pub fn footer_section<Msg>(mut v: ui.View<Msg>, key: str, subscribed: bool, p: serumui.Palette, move subscribe: Msg)",
      props: [
        ["subscribed", "bool", "Shows the confirmation state"],
        ["subscribe", "Msg", "Message emitted by the newsletter form"]
      ],
      usage: "serumui.components.footer_section(\n    mut v, \"footer\", s.subscribed, p, .Subscribe\n)"
    },
    silk_field: {
      title: "Silk field", file: "gpu/src/silk_field.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "Folds of lit satin in your palette colours, with stretched highlights, soft fold shadows and bloom. The cloth parts around the pointer and ripples where you click.",
      signature: "pub fn Silk.frame(s: Silk, css_w: f32, css_h: f32, dpr: f32) -> Vec<u8>",
      props: [
        ["css_w, css_h", "f32", "Canvas size in CSS pixels"],
        ["dpr", "f32", "Device pixel ratio. The browser host caps it at 2"],
        ["field.base, accent, light", "Tint", "Palette colours, set with silk_tint(handle, slot, rgb)"],
        ["field.advance", "(f32, Pointer)", "Moves time and the eased pointer on by one frame"],
        ["field.pulse", "(f32, f32)", "Starts a ripple at a point, 0..1 with y up. Four can run at once"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { mount } from \"./gpu/serum-gpu.js\";\n\nconst view = await mount(canvas, {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  prefix: \"silk\",\n  tints: [\"var(--bg)\", \"var(--accent)\", \"var(--text)\"]\n});\nview.pulse();\nview.dispose();"
    },
    relic_scene: {
      title: "Relic scene", file: "gpu/src/relic_scene.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "Ruby glass, car-paint lacquer or polished metal in a photo studio of area lights, with soft shadows, a polished floor and bloom. Drag to turn the camera, click to scatter the beads.",
      signature: "pub fn Relic.frame(r: Relic, css_w: f32, css_h: f32, dpr: f32) -> Vec<u8>",
      props: [
        ["select", "(u32)", "Shows the drop (0), knot (1), cube (2) or ring (3), growing and shrinking on springs"],
        ["scatter", "()", "Throws the beads outwards"],
        ["orbit.turn", "(f32, f32, f32)", "Turns the camera by yaw and pitch in radians over a time, and keeps the speed"],
        ["Scene.add", "(u32, math.Mat4, Material)", "Places a mesh. Each mesh becomes one instanced draw"],
        ["Material", "struct", "color, rough, metal and glow"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { mount } from \"./gpu/serum-gpu.js\";\n\nconst view = await mount(canvas, {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  prefix: \"relic\",\n  tints: [\"var(--bg)\", \"var(--accent)\", \"var(--text)\"]\n});\nview.select(1);\nview.dispose();"
    },
    warp_carousel: {
      title: "Warp carousel", file: "gpu/src/warp_carousel.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "Cards that turn over as they pass, seen through a lens that melts the outer ones into streaks of split colour. Drag or throw it, click beside the card, use the arrow keys, or let it play. You paint the cards on any canvas.",
      signature: "pub fn Warp.step(mut w: Warp, count: f32)",
      props: [
        ["cards", "u32", "How many images there are, 4 to 12"],
        ["glow", "[Tint; 12]", "The colour each card lights above and below itself"],
        ["autoplay", "bool", "Turns two cards at a time until someone takes over"],
        ["calm", "bool", "Cross-fades instead of turning. The browser host sets it for reduced motion"],
        ["index", "() -> u32", "The card in front, or the one a turn is heading for"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { mount } from \"./gpu/serum-gpu.js\";\n\nconst view = await mount(canvas, {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  prefix: \"warp\",\n  tints: [\"var(--bg)\"],\n  images: cardCanvases,\n  setup: (call) => call(\"cards\", cardCanvases.length),\n  onIndex: (i) => {}\n});\nview.step(1);\nview.dispose();"
    },
    chrome_arcs: {
      title: "Chrome arcs", file: "gpu/src/chrome_arcs.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "Glossy black rings sweep outward, each catching a streak of blood-red light that burns white where it turns. The light follows the pointer. Switch to Chrome for amber and blue.",
      signature: "pub fn Arcs.advance(mut a: Arcs, dt: f32, p: Pointer)",
      props: [
        ["blood", "bool", "Palette colours, or the amber and blue of bare chrome"],
        ["speed", "f32", "1 moves a ring every ten seconds, 0 stands still"],
        ["rings", "f32", "Ring density. 2 draws twice as many"],
        ["strength", "f32", "How bright the streaks burn"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { mount } from \"./gpu/serum-gpu.js\";\n\nconst view = await mount(canvas, {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  prefix: \"arcs\",\n  tints: [\"var(--bg)\", \"var(--accent)\", \"var(--text)\"],\n  setup: (call) => call(\"tune\", 1, 1, 1)\n});\nview.select(0);\nview.dispose();"
    },
    ink_field: {
      title: "Ink field", file: "gpu/src/ink_field.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "Ink drifting through dark water in the palette colours. The pointer stirs it, and every click drops more ink and sends out a wave.",
      signature: "pub fn Ink.advance(mut k: Ink, dt: f32, p: Pointer)",
      props: [
        ["field", "Field", "The clock, the eased pointer, the click waves and the palette"],
        ["storm", "bool", "Draws the ink storm instead of the water"],
        ["stir", "f32", "How disturbed the water is, from 0 to 1. Pointer movement raises it"],
        ["strike", "(x: f32, y: f32)", "Drops ink at a place in 0..1 with y up"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { mount } from \"./gpu/serum-gpu.js\";\n\nconst view = await mount(canvas, {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  prefix: \"ink\",\n  tints: [\"var(--bg)\", \"var(--accent)\", \"var(--text)\"]\n});\nview.pulse(0.5, 0.5);\nview.dispose();"
    },
    ink_storm: {
      title: "Ink storm", file: "gpu/src/ink_storm.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "Fog, rain and lightning printed in four flat colours as a pattern of dots. Click to call a strike and its shock wave. The pointer carries a lantern.",
      signature: "pub fn Ink.strike(mut k: Ink, x: f32, y: f32)",
      props: [
        ["storm", "bool", "Must be true. False draws the ink field"],
        ["flash", "Pulse", "Where the lightning is, and seconds since it struck. It never flashes more than twice a second"],
        ["wait", "f32", "Seconds until the next strike that comes by itself"],
        ["strikes", "u32", "How many there have been"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { mount } from \"./gpu/serum-gpu.js\";\n\nconst view = await mount(canvas, {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  prefix: \"ink\",\n  tints: [\"var(--bg)\", \"var(--accent)\", \"var(--text)\"],\n  setup: (call) => call(\"select\", 1)\n});\nview.pulse(0.5, 0.5);\nview.dispose();"
    },
    eclipse: {
      title: "Eclipse", file: "gpu/src/eclipse.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "A black hole wrapped in an engraved disk of blood, with cells drifting out of it. Hold to feed it, or let the page scroll you through the hole and out onto its next colour.",
      signature: "pub fn Eclipse.advance(mut e: Eclipse, dt: f32, p: Pointer)",
      props: [
        ["scrub", "0..1", "How far the camera has fallen. 0 looks on from outside, 1 is all the way through"],
        ["door", "Tint", "The colour on the far side of the hole. Give it your next section's background"],
        ["hold", "bool", "The hole swallows faster while the pointer is held"],
        ["place", "(x: f32, y: f32)", "Where the hole sits on the canvas"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { mount } from \"./gpu/serum-gpu.js\";\n\nconst view = await mount(canvas, {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  prefix: \"eclipse\",\n  // base, accent, light, and the colour behind the hole\n  tints: [\"#080506\", \"#d3121f\", \"#f3ece4\", \"#e9e1d6\"]\n});\naddEventListener(\"scroll\", () => view.send(\"scrub\", scrollY / innerHeight / 4));\nview.dispose();"
    },
    blood_flood: {
      title: "Blood flood", file: "gpu/src/blood_flood.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "Blood pours down a staircase, and when it has run off, your words are printed on the steps. It plays by itself, on click, or along with the scroll.",
      signature: "pub fn Flood.advance(mut b: Flood, dt: f32, p: Pointer)",
      props: [
        ["faces", "u32", "How many lines of words there are. They go on a tread, a riser, a tread and so on"],
        ["scrub", "0..1", "Moves the flood yourself. It stops playing by itself from then on"],
        ["start", "()", "Sends another flood down"],
        ["floodWords", "(words, { font, weight, size })", "The browser helper that paints your lines into the picture the shader prints"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { mount } from \"./gpu/serum-gpu.js\";\nimport { floodWords } from \"./gpu/flood-words.js\";\n\nconst words = [\"PRINTED\", \"IN BLOOD\"];\nawait document.fonts.load(\"900 40px Archivo\");\nconst view = await mount(canvas, {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  prefix: \"flood\",\n  tints: [\"var(--bg)\", \"var(--accent)\", \"var(--text)\"],\n  images: [floodWords(words)],\n  setup: (call) => call(\"faces\", words.length)\n});\nview.pulse(0.5, 0.5);\nview.dispose();"
    },
    blood_glass: {
      title: "Blood glass", file: "gpu/src/blood_glass.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "A glass button half full of blood. It sloshes as the pointer sweeps past, and every press makes it run over and drip. Underneath it is a normal button, so the keyboard and screen readers work.",
      signature: "pub fn Glass.advance(mut g: Glass, dt: f32, p: Pointer)",
      props: [
        ["drop", "f32", "How far below the button the drips can fall, in pixels"],
        ["tints", "[Tint; 3]", "Page, blood and highlight colours"],
        ["pulse", "(x: f32, y: f32)", "Spills over at a place along the button, 0..1"],
        ["sway", "(push: f32)", "Tilts the blood. The spring brings it back"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { bloodGlass } from \"./gpu/blood-glass.js\";\n\n// <link rel=\"stylesheet\" href=\"./gpu/blood-glass.css\">\n// <button type=\"button\"><span>Press me</span></button>\nconst glass = await bloodGlass(document.querySelector(\"button\"), {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  tints: [\"var(--bg)\", \"var(--accent)\", \"#f3ece4\"],\n  drop: 260\n});\nglass?.remove();"
    },
    blood_vials: {
      title: "Blood vials", file: "gpu/src/blood_vials.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "A bar chart in glass. Every value is a vial that fills or drains to its level and sloshes on the way, with an etched line for the target.",
      signature: "pub fn Vials.set(mut v: Vials, i: u32, level: f32, mark: f32)",
      props: [
        ["count", "u32", "How many vials there are, 1 to 12"],
        ["level", "(i: u32, level: f32, mark: f32)", "Sends a vial to a level and sets its line, both 0..1. A mark of 0 draws no line"],
        ["hot", "u32", "Lights one vial, for hover, focus or selection"],
        ["shape", "(top, foot, half_w, left, right)", "Places the row in CSS pixels, to line up with your labels. Without it the row fills the canvas"],
        ["pulse", "(x: f32, y: f32)", "Knocks the vial at a place across the canvas, 0..1"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { mount } from \"./gpu/serum-gpu.js\";\n\nconst values = [0.62, 0.8, 0.28];\nconst view = await mount(canvas, {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  prefix: \"vials\",\n  transparent: true,\n  tints: [\"var(--bg)\", \"var(--accent)\", \"#f6e9e2\"],\n  setup: (call) => call(\"count\", values.length)\n});\nvalues.forEach((value, i) => view.send(\"level\", i, value, 0.4));\nview.dispose();"
    },
    lens_carousel: {
      title: "Lens carousel", file: "gpu/src/lens_carousel.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "A row of pictures behind one big tilted lens. Its rim swirls them, splits their colours and glows. Drag, throw or use the arrow keys. Click a picture and the lens melts away while it opens alone.",
      signature: "pub fn Lens.advance(mut l: Lens, dt: f32, p: Pointer)",
      props: [
        ["cards", "{ title, image }[]", "1 to 16 pictures, cropped to 3:4"],
        ["tints", "[page, rim, light]", "Any CSS colours"],
        ["Lens.step", "(f32)", "Moves by whole pictures"],
        ["Lens.open, close", "()", "Opens the picture in front, or puts it back"],
        ["Lens.state", "u32", "The picture in front, and whether it is open or pointed at"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { lensCarousel } from \"./gpu/lens-carousel.js\";\n\nconst view = await lensCarousel(document.querySelector(\"#stage\"), {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  cards: [{ title: \"Eclipse\", image: \"/eclipse.webp\" }, /* up to 16 */],\n  tints: [\"#ffffff\", \"#009dff\", \"#ffffff\"]\n});\nview.step(1);\nview.remove();"
    },
    pulse_reel: {
      title: "Pulse reel", file: "gpu/src/pulse_reel.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "A row of pictures that rides a heartbeat. Every beat runs along a glowing trace and lifts each picture as it passes. Throw the row and the heart races, then calms down.",
      signature: "pub fn Reel.advance(mut r: Reel, dt: f32, p: Pointer)",
      props: [
        ["cards", "{ title, text, image }[]", "1 to 16 pictures with a name and up to two lines of text"],
        ["tints", "[page, trace, light]", "Any CSS colours"],
        ["ink, soft", "color", "The names, and the text under the pictures"],
        ["Reel.beat", "(f32)", "Sends one more beat, 1 is a normal one"],
        ["Reel.rate", "f32", "Beats a minute right now"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { pulseReel } from \"./gpu/pulse-reel.js\";\n\nconst view = await pulseReel(document.querySelector(\"#stage\"), {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  cards: [{ title: \"Eclipse\", text: \"A black hole in blood.\", image: \"/eclipse.webp\" }],\n  tints: [\"#0a0708\", \"#e02424\", \"#f6ece6\"]\n});\nview.step(1);\nview.remove();"
    },
    blood_deck: {
      title: "Blood deck", file: "gpu/src/blood_deck.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "Pages stand in a pool of blood that mirrors them. The front one tips over, bends like paper, slaps down, sends rings across the pool and sinks. Go back and it is pulled out again.",
      signature: "pub fn Deck.advance(mut d: Deck, dt: f32, p: Pointer)",
      props: [
        ["cards", "{ title, image }[]", "1 to 16 pages, cropped to 16:10"],
        ["tints", "[page, blood, light]", "Any CSS colours"],
        ["row.step", "(f32)", "Turns whole pages. Negative goes back"],
        ["Deck.ring", "(f32, f32, f32)", "Drops something on the pool"],
        ["deck_curve", "(f32, f32)", "The bend of a page part of the way down"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { bloodDeck } from \"./gpu/blood-deck.js\";\n\nconst view = await bloodDeck(document.querySelector(\"#stage\"), {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  cards: [{ title: \"Eclipse\", image: \"/eclipse.webp\" }, /* up to 16 */],\n  tints: [\"#0a0708\", \"#e02424\", \"#f6ece6\"]\n});\nview.step(1);\nview.remove();"
    },
    moon_dial: {
      title: "Moon dial", file: "gpu/src/moon_dial.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "Pictures stand round the rim of a blood moon and turn past like the numbers of a clock. Every one has its own phase, the moon lights the one in front, and a click on it brings an eclipse.",
      signature: "pub fn Dial.advance(mut d: Dial, dt: f32, p: Pointer)",
      props: [
        ["cards", "{ title, text, image }[]", "1 to 16 pictures, cropped to 16:10"],
        ["tints", "[page, moon, light]", "Any CSS colours"],
        ["row.step", "(f32)", "Turns by whole pictures. Negative goes back"],
        ["Dial.tap", "(f32, f32)", "Brings a picture forward, or darkens the moon"],
        ["Dial.plan", "()", "Where the hub, the moon and the ring are"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { moonDial } from \"./gpu/moon-dial.js\";\n\nconst view = await moonDial(document.querySelector(\"#stage\"), {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  cards: [{ title: \"Eclipse\", text: \"A black hole\", image: \"/eclipse.webp\" }, /* up to 16 */],\n  tints: [\"#0a0708\", \"#c4101d\", \"#f6ece6\"]\n});\nview.step(1);\nview.remove();"
    },
    blood_mixer: {
      title: "Blood mixer", file: "gpu/src/blood_mixer.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "A colour picker you mix in. Drops of pigment lie in a glass dish whose every place is a colour. Pull them about, or let one go on another and the two run together. Several drops make a gradient.",
      signature: "pub fn Mixer.advance(mut m: Mixer, dt: f32, p: Pointer)",
      props: [
        ["colors", "string[]", "Up to 5 hex colours to begin with"],
        ["tints", "[page, accent, light]", "The page, the controls and the light on the glass"],
        ["onChange", "({ css, colors, picked })", "Hears of every change"],
        ["Mixer.put", "(u32)", "Gives the picked drop a colour"],
        ["Mixer.shade", "(u32) -> u32", "One of eleven steps from light to dark"],
        ["Lab.shown", "() -> Lab", "The nearest colour a screen can show, in OKLab"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { bloodMixer } from \"./gpu/blood-mixer.js\";\n\nconst view = await bloodMixer(document.querySelector(\"#stage\"), {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  colors: [\"#c4101d\", \"#6d28d9\"],\n  onChange: ({ css }) => { document.body.style.background = css; }\n});\nview.value();\nview.remove();"
    },
    vein_player: {
      title: "Vein player", file: "gpu/src/vein_player.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "A video player whose time line is a vein. Blood cells run along it as fast as the film plays and it swells under the pointer. Pause and the colour drains out of the picture. Play and it rises again.",
      signature: "pub fn Vein.advance(mut v: Vein, dt: f32, p: Pointer)",
      props: [
        ["src", "string", "A film from the same origin, or one that allows CORS"],
        ["rates", "number[]", "Speeds to choose from"],
        ["autoplay", "bool", "Starts by itself, muted"],
        ["tints", "[page, blood, light]", "Any CSS colours"],
        ["Vein.set_time", "(f32, f32)", "Where the film is and how long it is"],
        ["Vein.touch", "(f32, bool)", "Swells the vein at a place"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { veinPlayer } from \"./gpu/vein-player.js\";\n\nconst view = await veinPlayer(document.querySelector(\"#stage\"), {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  src: \"/film.webm\",\n  title: \"My film\"\n});\nview.toggle();\nview.remove();"
    },
    clot_code: {
      title: "Clot code", file: "gpu/src/clot_code.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "Blood cells drift loose in a dish until you call them, then clot into a QR code that really scans. They come in four ways, and a click knocks them aside for a moment. The encoder is written in Blood too.",
      signature: "pub fn qr_code(text: [u8]) -> Option<Qr>",
      props: [
        ["text", "string", "Up to 213 bytes"],
        ["arrival", "\"clot\" | \"beat\" | \"drip\" | \"vein\"", "How the cells come"],
        ["tints", "[page, blood, plate]", "Keep the plate light and the blood dark"],
        ["onReady", "(bool)", "Hears when the code can be scanned"],
        ["Code.show", "(bool)", "Calls the cells together, or lets them go"],
        ["qr_code", "([u8]) -> Option<Qr>", "The code alone, without the drawing"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { clotCode } from \"./gpu/clot-code.js\";\n\nconst view = await clotCode(document.querySelector(\"#stage\"), {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  text: \"https://example.com\",\n  arrival: \"clot\"\n});\nview.show();\nview.setText(\"https://example.com/other\");\nview.remove();"
    },
    mitosis_row: {
      title: "Mitosis row", file: "gpu/src/mitosis.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "A row of pictures that are born as round cells. Each hangs on to the next by a neck of plasma, pinches off, and grows into a picture as you pull the row along.",
      signature: "pub fn Mitosis.body(m: Mitosis, card: i32) -> Option<Body>",
      props: [
        ["cards", "{ title, text, image }[]", "1 to 16 pictures, cropped to 50:47"],
        ["tints", "[page, cells, light]", "Any CSS colours"],
        ["row.step", "(f32)", "Moves by whole pictures. Negative goes back"],
        ["Mitosis.tap", "(f32, f32)", "Grows a cell and shakes the row"],
        ["Mitosis.body", "(i32) -> Option<Body>", "Where a cell is, and how round"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { mitosisRow } from \"./gpu/mitosis-row.js\";\n\nconst view = await mitosisRow(document.querySelector(\"#stage\"), {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  cards: [{ title: \"Red dunes\", text: \"The last light\", image: \"/dunes.webp\" }, /* up to 16 */],\n  tints: [\"#0a0708\", \"#c4101d\", \"#f6ece6\"]\n});\nview.step(1);\nview.remove();"
    },
    circulation: {
      title: "Circulation", file: "gpu/src/circulation.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "A beating heart that shows what is connected to what. It draws blood in from the left and drives it out to the right. Cut a vessel and it runs dry until you heal it.",
      signature: "pub fn Circulation.join(mut c: Circulation, left: u32, right: u32)",
      props: [
        ["from, to", "{ title, icon }[]", "Places on the left and right, 8 in all. The icon is path data on a 24 by 24 grid"],
        ["tints", "[page, blood, light]", "Any CSS colours"],
        ["onChange", "(place, open)", "Hears when a vessel is cut or healed"],
        ["set", "(number, boolean)", "Opens or cuts one from code, to show a live connection"],
        ["Circulation.rate", "f32", "Beats a minute right now"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { circulation } from \"./gpu/circulation.js\";\n\nconst view = await circulation(document.querySelector(\"#stage\"), {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  from: [{ title: \"Mail\", icon: \"M3 6h18v12H3z M3 7l9 7 9-7\" }],\n  to: [{ title: \"Calendar\", icon: \"M4 6h16v14H4z M4 10.5h16\" }],\n  onChange: (place, open) => console.log(place.title, open)\n});\nview.set(0, false);\nview.remove();"
    },
    drip_plan: {
      title: "Drip plan", file: "gpu/src/drip_plan.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "A task list fed by a drip. Blood runs down the tube as tasks get done, and each has a vessel that fills, sloshes while it is worked on and clots when it is stuck. A task that waits for another refuses to start.",
      signature: "pub fn DripPlan.turn(mut d: DripPlan, i: u32) -> bool",
      props: [
        ["tasks", "{ id, title, text, status, needs, parts }[]", "32 with their parts. A task with parts takes its status from them"],
        ["status", "\"waiting\" | \"working\" | \"done\" | \"stuck\"", "Where a task stands"],
        ["tints", "[page, blood, light]", "Any CSS colours"],
        ["onChange", "({ title, status }[])", "Hears every status after a click"],
        ["DripPlan.blocked", "(u64) -> bool", "Whether something else must be done first"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { dripPlan } from \"./gpu/drip-plan.js\";\n\nconst view = await dripPlan(document.querySelector(\"#stage\"), {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  tasks: [\n    { id: \"brief\", title: \"Write the brief\", status: \"done\" },\n    { id: \"build\", title: \"Build it\", needs: [\"brief\"], parts: [{ title: \"First cut\", status: \"working\" }] }\n  ]\n});\nview.step(1);\nview.remove();"
    },
    double_helix: {
      title: "Double helix", file: "gpu/src/double_helix.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "Two strands of curved pictures wind round each other like DNA, with light running along the rungs. Drag to turn it. Click a picture and the rungs tear open to let it out.",
      signature: "pub fn Helix.advance(mut x: Helix, dt: f32, p: Pointer)",
      props: [
        ["cards", "{ title, image }[]", "2 to 16 pictures, cropped to 16:10"],
        ["tints", "[page, accent, light]", "The page and the two colours of the rungs"],
        ["Helix.step", "(f32)", "Climbs by whole pictures"],
        ["Helix.focus, close", "()", "Brings the picture in front out, or puts it back"],
        ["Helix.under", "(f32, f32)", "The nearest picture under a point"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { doubleHelix } from \"./gpu/double-helix.js\";\n\nconst view = await doubleHelix(document.querySelector(\"#stage\"), {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  cards: [{ title: \"Eclipse\", image: \"/eclipse.webp\" }, /* up to 16 */],\n  tints: [\"#0a0708\", \"#e02424\", \"#f6ece6\"]\n});\nview.step(1);\nview.remove();"
    },
    blood_library: {
      title: "Blood library", file: "gpu/src/blood_library.blood", category: "Shader components", fit: "GPU", web: "site/gpu",
      description: "A shelf of books. Click one and it comes out, turns to its cover and falls open. Loose leaves follow, and the first lines write themselves in blood.",
      signature: "pub fn Shelf.advance(mut s: Shelf, dt: f32, p: Pointer)",
      props: [
        ["books", "{ title, author, year, text, color, thick }[]", "1 to 16 books. thick is the thickness over the height"],
        ["tints", "[page, accent, light]", "Any CSS colours"],
        ["ink, foil", "color", "The writing, and the lettering on the covers"],
        ["Shelf.take", "(u32)", "Takes a book out. The one that was out goes back"],
        ["Shelf.put_back", "()", "Closes the open book and puts it back"]
      ],
      build: "blood build serumui.gpu.silk_open --emit cdylib --target wasm32-unknown-unknown --opt 2 -o site/gpu/serum_gpu.wasm",
      usage: "import { bloodLibrary } from \"./gpu/blood-library.js\";\n\nconst view = await bloodLibrary(document.querySelector(\"#stage\"), {\n  wasm: \"./gpu/serum_gpu.wasm\",\n  books: [{\n    title: \"Carmilla\", author: \"Sheridan Le Fanu\", year: 1872, color: \"#4b2a45\", thick: 0.11,\n    text: \"In Styria, we, though by no means magnificent people, inhabit a castle, or schloss.\"\n  }]\n});\nview.select(0);\nview.remove();"
    },
    timeline_reveal: {
      title: "Timeline", file: "motion/src/timeline.blood", category: "Motion", fit: "Blood", web: "site/motion",
      description: "Tweens on one clock, placed against each other. Overlap them, stagger a list, repeat, yoyo, reverse mid-flight or scrub to any time.",
      signature: "pub fn Timeline.add(mut t: Timeline, track: u32, initial: f32, to: f32, duration: f32, ease: motion.Ease, at: At) -> f32",
      props: [
        ["track", "u32", "What the tween drives. One track is one number, such as an opacity"],
        ["initial, to", "f32", "First and last value"],
        ["ease", "motion.Ease", "Any curve from Blood's motion package"],
        ["at", "At", "After the end, with the previous tween, or at a fixed time"],
        ["returns", "f32", "The start time in seconds"]
      ],
      build: "blood build serumui.motion.tl_open --emit cdylib --target wasm32-unknown-unknown --opt z -o site/motion/serum_motion.wasm",
      usage: "import { loadMotion } from \"./motion/serum-motion.js\";\n\nconst motion = await loadMotion(\"./motion/serum_motion.wasm\");\nmotion.timeline()\n  .to(title, { y: [40, 0], opacity: [0, 1] }, { ease: \"expoOut\" })\n  .to(cards, { scale: [0.9, 1] }, { at: \"-=0.3\", stagger: 0.06 })\n  .play();"
    },
    smooth_scroll: {
      title: "Smooth scroll", file: "motion/src/scroll.blood", category: "Motion", fit: "Blood", web: "site/motion",
      description: "Wheel steps move a target and the page glides after it, at the same pace on any screen. Touch, keyboard and the scrollbar stay native.",
      signature: "pub fn Scroll.advance(mut s: Scroll, dt: f32) -> bool",
      props: [
        ["wheel", "(f32)", "Adds a wheel step in pixels and cancels a running glide"],
        ["glide_to", "(f32, f32, motion.Ease)", "Glides to a position in a number of seconds"],
        ["sync", "(f32)", "Takes over a position the browser set itself"],
        ["rate", "f32", "How quickly the gap closes. Higher is tighter"],
        ["velocity", "f32", "Pixels per second, positive when moving down"]
      ],
      build: "blood build serumui.motion.tl_open --emit cdylib --target wasm32-unknown-unknown --opt z -o site/motion/serum_motion.wasm",
      usage: "import { loadMotion } from \"./motion/serum-motion.js\";\n\nconst motion = await loadMotion(\"./motion/serum_motion.wasm\");\nconst page = motion.scroll(element, {\n  onUpdate: ({ offset, velocity, progress }) => {}\n});\npage.to(section, { duration: 1.1 });"
    },
    drag_snap: {
      title: "Drag and snap", file: "motion/src/drag.blood", category: "Motion", fit: "Blood", web: "site/motion",
      description: "Dragging that resists past the edges, can be thrown, and springs to the snap point it was heading for. Grab it again in mid-flight and it does not jump.",
      signature: "pub fn Axis.release(mut a: Axis, idle: f32)",
      props: [
        ["lo, hi", "f32", "Bounds it can rest in"],
        ["snaps", "Vec<f32>", "Places it settles on. Empty rests anywhere in bounds"],
        ["spring", "motion.Spring", "How it settles: duration and bounce"],
        ["idle", "f32", "Seconds the hand was still before letting go, so a held release does not throw"]
      ],
      build: "blood build serumui.motion.tl_open --emit cdylib --target wasm32-unknown-unknown --opt z -o site/motion/serum_motion.wasm",
      usage: "import { loadMotion } from \"./motion/serum-motion.js\";\n\nconst motion = await loadMotion(\"./motion/serum_motion.wasm\");\nmotion.drag(track, {\n  x: { min: -800, max: 0, snap: [0, -400, -800] },\n  onRest: (x) => {}\n});"
    },
    layout_shuffle: {
      title: "Layout", file: "motion/src/layout.blood", category: "Motion", fit: "Blood", web: "site/motion",
      description: "Reorder, resize or switch a layout and each item springs from its old box to its new one. Change it again halfway and nothing jumps.",
      signature: "pub fn Layout.place(mut l: Layout, id: u32, b: Box)",
      props: [
        ["id", "u32", "The item"],
        ["b", "Box", "Where the item now belongs"],
        ["shift", "(u32) -> Option<Shift>", "How to draw an item now: move, then scale from the top left corner"],
        ["settle", "()", "Skips the animation, for reduced motion or a resize"]
      ],
      build: "blood build serumui.motion.tl_open --emit cdylib --target wasm32-unknown-unknown --opt z -o site/motion/serum_motion.wasm",
      usage: "import { loadMotion } from \"./motion/serum-motion.js\";\n\nconst motion = await loadMotion(\"./motion/serum_motion.wasm\");\nconst grid = motion.layout(element);\ngrid.change(() => element.append(element.firstElementChild));"
    }
  },
  // Browser-only pieces from the separate serumui.gpu and serumui.motion packages. Kept out of
  // `categories` so counts and the copy-paste registry stay native-only.
  web: [
    { id: "gpu", label: "Shader components", items: ["silk_field", "relic_scene", "warp_carousel", "chrome_arcs", "ink_field", "ink_storm", "eclipse", "blood_flood", "blood_glass", "blood_vials", "lens_carousel", "pulse_reel", "blood_deck", "double_helix", "blood_library","moon_dial","blood_mixer","vein_player","clot_code", "mitosis_row", "circulation", "drip_plan"] },
    { id: "motion", label: "Motion", items: ["timeline_reveal", "smooth_scroll", "drag_snap", "layout_shuffle"] }
  ],
  docs: {
    introduction: { title: "Introduction", group: "Getting started" },
    installation: { title: "Installation", group: "Getting started" },
    theming:      { title: "Theming", group: "Getting started" },
    registry:     { title: "Registry & CLI", group: "Getting started" }
  }
};

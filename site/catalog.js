window.SERUM = {
  packs: {
    CrimsonNocturne: { label: "Crimson Nocturne", dark: true, colors: { bg:"#080b0f", sunken:"#080b0f", surface:"#15191e", raised:"#1d2126", overlay:"#1d2126", selected:"#232930", border:"#2b323b", text:"#dee2e7", muted:"#9a9fa6", faint:"#73787f", accent:"#e8605b", link:"#93baed", ok:"#7ccd8e", warn:"#e0ae57", danger:"#fb9890", bw:"1px" } },
    ArterialLight:   { label: "Arterial Light",   dark: false, colors: { bg:"#ffffff", sunken:"#f4f7fb", surface:"#ebeff4", raised:"#e2e7ed", overlay:"#e2e7ed", selected:"#d4dbe5", border:"#c3ccd8", text:"#1e2227", muted:"#4e5359", faint:"#73787f", accent:"#c52b30", link:"#215da5", ok:"#206b38", warn:"#7e4f04", danger:"#8e3e3a", bw:"1px" } },
    SlateLab:        { label: "Slate Lab",        dark: true, colors: { bg:"#0a0d12", sunken:"#0a0d12", surface:"#141a22", raised:"#1b222c", overlay:"#1b222c", selected:"#252c36", border:"#323b47", text:"#e2e8f0", muted:"#9aa7b8", faint:"#6b7889", accent:"#e8605b", link:"#93baed", ok:"#7ccd8e", warn:"#e0ae57", danger:"#fb9890", bw:"1px" } },
    Ember:           { label: "Ember",            dark: true, colors: { bg:"#100c0b", sunken:"#100c0b", surface:"#1c1513", raised:"#231a17", overlay:"#231a17", selected:"#2b211d", border:"#3a2c26", text:"#f0e6e0", muted:"#b5a39a", faint:"#827168", accent:"#f0663e", link:"#9ec0e8", ok:"#82c98f", warn:"#e8b35a", danger:"#f28f82", bw:"1px" } },
    HighContrast:    { label: "High contrast",     dark: true, colors: { bg:"#000000", sunken:"#000000", surface:"#0d0d0d", raised:"#141414", overlay:"#141414", selected:"#1a1a1a", border:"#c8c8c8", text:"#ffffff", muted:"#d6d6d6", faint:"#a8a8a8", accent:"#ff6b63", link:"#9ecbff", ok:"#80ffa0", warn:"#ffd166", danger:"#ff9992", bw:"2px" } },
    PlasmaNord:      { label: "Plasma Nord",      dark: true, colors: { bg:"#0e1218", sunken:"#0e1218", surface:"#19202a", raised:"#202834", overlay:"#202834", selected:"#28303c", border:"#374252", text:"#e4e9f0", muted:"#a0adbd", faint:"#718096", accent:"#d96b8a", link:"#88c0d0", ok:"#a3be8c", warn:"#ebcb8b", danger:"#bf616a", bw:"1px" } }
  },
  categories: [
    { id: "buttons",  label: "Buttons",      items: ["button","shimmer_button","confirm_button","icon_button","magnetic_button","liquid_button"] },
    { id: "display",  label: "Display",      items: ["badge","status_dot","kbd","ruler","equaliser","progress_bar","skeleton","marquee","number_ticker","flip_words","code_block","ascii_glitch_ripple","animated_beam","typing_animation","animated_list","sparkles_text","ascii_art","text_hover_effect","container_text_flip","backlight","dither_grid","particle_field","code_diff"] },
    { id: "particles", label: "Particles",   items: ["particle_scene","particle_glyph","particle_cube","particle_sphere","particle_heart","particle_torus"] },
    { id: "surfaces", label: "Surfaces",     items: ["card","spotlight_card","glow_border","bento_grid","tilt_card","cards_block","comet_card","draggable_card","magic_card","glass_folder_cards","folder_stack","border_beam"] },
    { id: "nav",      label: "Navigation",   items: ["tabs","stepper","command_palette","floating_dock","spotlight_navbar","animated_accordion","file_tree","highlight_grid","hover_reveal_list","circle_menu"] },
    { id: "feedback", label: "Feedback",     items: ["toast","sheet","kinetic_loader","toast_stack","pulse_rings","empty_state"] },
    { id: "data",     label: "Data",         items: ["plain_grid","data_grid","stat_card","sparkline"] },
    { id: "inputs",   label: "Inputs & AI",  items: ["switch_toggle","ai_composer","slide_to_confirm","text_editor","markdown_editor"] },
    { id: "blocks",   label: "Blocks",       items: ["footer_four_grids","collapsible_sidebar","widget_grid","calendar_grid","terminal_window"] },
    { id: "keyboard", label: "Keyboard",     items: ["mechanical_keyboard"] }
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
      props: [["label", "str", "Key label, e.g. \"⌘ K\""]],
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
      props: [["levels", "[f32; 5]", "Normalized bar heights"]],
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
      props: [["w, h", "f32", "Width and height in points, clamped positive"]],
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
      props: [["hovered", "bool", "Drives the 1.045 scale spring"], ["msg", "Msg", "Message emitted on activation"]],
      usage: "serumui.components.magnetic_button(\n    mut v, \"cta\", \"Get started\",\n    s.hovered, p, .Start\n)"
    },
    marquee: {
      title: "Marquee", file: "src/components/marquee.blood", category: "Display", fit: "A",
      description: "Phase-driven horizontal strip with decorative separators and animated offset — the caller ticks phase on a timer.",
      signature: "pub fn marquee<Msg>(mut v: ui.View<Msg>, key: str, items: [str], phase: f32, width: f32, p: serumui.Palette)",
      props: [["items", "[str]", "Marquee labels"], ["phase", "f32", "Clamped 0.0–1.0 scroll offset"], ["width", "f32", "Clamped positive viewport width"]],
      usage: "serumui.components.marquee(\n    mut v, \"strip\", [\"Native\", \"Fast\", \"Blood\"],\n    s.phase, 520.0, p\n)"
    },
    number_ticker: {
      title: "Number ticker", file: "src/components/number_ticker.blood", category: "Display", fit: "A",
      description: "Animated tabular-monospace counter with crimson accent bar and muted caption — pair with cmds.after for count-up.",
      signature: "pub fn number_ticker<Msg>(mut v: ui.View<Msg>, key: str, value: u64, label: str, p: serumui.Palette)",
      props: [["value", "u64", "Current numeric value"], ["label", "str", "Caption above the number"]],
      usage: "serumui.components.number_ticker(\n    mut v, \"installs\", s.count, \"Active installs\", p\n)"
    },
    flip_words: {
      title: "Flip words", file: "src/components/flip_words.blood", category: "Display", fit: "A",
      description: "Rotating headline word with fade-enter transition and a crimson caret; caller advances index on a tick.",
      signature: "pub fn flip_words<Msg>(mut v: ui.View<Msg>, key: str, prefix: str, words: [str], index: u64, p: serumui.Palette)",
      props: [["prefix", "str", "Static leading text"], ["words", "[str]", "Words to cycle"], ["index", "u64", "Active word, wrapped modulo length"]],
      usage: "serumui.components.flip_words(\n    mut v, \"hero\", \"Built for \",\n    [\"Blood\", \"Speed\", \"Native\"], s.tick, p\n)"
    },
    code_block: {
      title: "Code block", file: "src/components/code_block.blood", category: "Display", fit: "D",
      description: "Monospaced code surface with language pill, faint line numbers, and a copy action message.",
      signature: "pub fn code_block<Msg>(mut v: ui.View<Msg>, key: str, lang: str, lines: [str], p: serumui.Palette, move copy: Msg)",
      props: [["lang", "str", "Language pill"], ["lines", "[str]", "Up to 24 source lines"], ["copy", "Msg", "Emitted by the copy button"]],
      usage: "serumui.components.code_block(\n    mut v, \"snippet\", \"blood\", lines, p, .Copy\n)"
    },
    spotlight_card: {
      title: "Spotlight card", file: "src/components/spotlight_card.blood", category: "Surfaces", fit: "A",
      description: "Layered surface with a conditional accent wash, fade-enter glow and a soft spotlight.",
      signature: "pub fn spotlight_card<Msg>(mut v: ui.View<Msg>, key: str, title: str, subtitle: str, lit: bool, p: serumui.Palette, body: |mut ui.View<Msg>| -> ())",
      props: [["lit", "bool", "Activates the crimson glow layer"], ["body", "closure", "Nested draw closure"]],
      usage: "serumui.components.spotlight_card(\n    mut v, \"sp\", \"Spotlight\", \"Hover to illuminate\",\n    true, p, |mut v| { ... }\n)"
    },
    glow_border: {
      title: "Glow border", file: "src/components/glow_border.blood", category: "Surfaces", fit: "A",
      description: "Accent hairline border with an animated light capsule sweeping along the top edge.",
      signature: "pub fn glow_border<Msg>(mut v: ui.View<Msg>, key: str, title: str, p: serumui.Palette, body: |mut ui.View<Msg>| -> ())",
      props: [["title", "str", "Card heading"], ["body", "closure", "Nested draw closure"]],
      usage: "serumui.components.glow_border(\n    mut v, \"gb\", \"Release notes\", p, |mut v| { ... }\n)"
    },
    floating_dock: {
      title: "Floating dock", file: "src/components/floating_dock.blood", category: "Navigation", fit: "A",
      description: "Elevated capsule dock with a spring-magnified active item and a crimson indicator dot.",
      signature: "pub fn floating_dock<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], active: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [["labels", "[str]", "Dock item names"], ["active", "u64", "Clamped active index, scaled to 1.12"], ["pick", "closure", "Maps clicked item to Msg"]],
      usage: "serumui.components.floating_dock(\n    mut v, \"dock\", [\"Home\", \"Search\", \"Inbox\", \"Settings\"],\n    s.dock, p, .Dock\n)"
    },
    spotlight_navbar: {
      title: "Spotlight navbar", file: "src/components/spotlight_navbar.blood", category: "Navigation", fit: "A",
      description: "Top navigation bar with a sliding choice plate and crimson underline, built on layered layout primitives.",
      signature: "pub fn spotlight_navbar<Msg>(mut v: ui.View<Msg>, key: str, brand: str, labels: [str], active: u64, width: f32, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [["brand", "str", "Left brand text"], ["labels", "[str]", "Nav items"], ["width", "f32", "Clamped positive width"], ["active", "u64", "Clamped active index"]],
      usage: "serumui.components.spotlight_navbar(\n    mut v, \"nav\", \"Serum\", [\"Docs\", \"Components\", \"Registry\"],\n    s.nav, 520.0, p, .Nav\n)"
    },
    animated_accordion: {
      title: "Animated accordion", file: "src/components/animated_accordion.blood", category: "Navigation", fit: "A",
      description: "Clickable disclosure rows with +/− markers and a fade-enter detail panel in the active accent tone.",
      signature: "pub fn animated_accordion<Msg>(mut v: ui.View<Msg>, key: str, titles: [str], details: [str], expanded: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [["titles", "[str]", "Row headings"], ["details", "[str]", "Expanded body text"], ["expanded", "u64", "Currently open row"]],
      usage: "serumui.components.animated_accordion(\n    mut v, \"faq\", qs, answers, s.open, p, .Expand\n)"
    },
    file_tree: {
      title: "File tree", file: "src/components/file_tree.blood", category: "Navigation", fit: "D",
      description: "Indented path tree with depth-based markers and a crimson selection bar for native file/explorer panes.",
      signature: "pub fn file_tree<Msg>(mut v: ui.View<Msg>, key: str, paths: [str], selected: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [["paths", "[str]", "Slash-separated paths"], ["selected", "u64", "Clamped active row"], ["pick", "closure", "Maps clicked row to Msg"]],
      usage: "serumui.components.file_tree(\n    mut v, \"tree\", paths, s.selected, p, .Pick\n)"
    },
    kinetic_loader: {
      title: "Kinetic loader", file: "src/components/kinetic_loader.blood", category: "Feedback", fit: "A",
      description: "Three staggered bars whose opacity and height step with tick.",
      signature: "pub fn kinetic_loader<Msg>(mut v: ui.View<Msg>, key: str, label: str, tick: u64, p: serumui.Palette)",
      props: [["label", "str", "Loading caption"], ["tick", "u64", "Frame counter driving the stagger"]],
      usage: "serumui.components.kinetic_loader(\n    mut v, \"load\", \"Compiling Blood\", s.tick, p\n)"
    },
    switch_toggle: {
      title: "Switch toggle", file: "src/components/switch_toggle.blood", category: "Inputs & AI", fit: "D",
      description: "Spring-translated knob in a crimson/selected capsule track with an accessible label.",
      signature: "pub fn switch_toggle<Msg>(mut v: ui.View<Msg>, key: str, label: str, on: bool, p: serumui.Palette, move msg: Msg)",
      props: [["label", "str", "Caption beside the switch"], ["on", "bool", "Knob position and track tone"], ["msg", "Msg", "Emitted on click"]],
      usage: "serumui.components.switch_toggle(\n    mut v, \"semantic\", \"Semantic index\", s.on, p, .Toggle\n)"
    },
    ai_composer: {
      title: "AI composer", file: "src/components/ai_composer.blood", category: "Inputs & AI", fit: "A",
      description: "Prompt composer surface with placeholder, model pill, and a ready-gated crimson send button — 2026's fastest-growing UI pattern.",
      signature: "pub fn ai_composer<Msg>(mut v: ui.View<Msg>, key: str, placeholder: str, model: str, ready: bool, p: serumui.Palette, move send: Msg)",
      props: [["placeholder", "str", "Prompt hint"], ["model", "str", "Model chip label"], ["ready", "bool", "Enables the send action"], ["send", "Msg", "Emitted on send"]],
      usage: "serumui.components.ai_composer(\n    mut v, \"prompt\", \"Ask your workspace…\",\n    \"serum-mini\", s.ready, p, .Send\n)"
    },
    liquid_button: {
      title: "Liquid button", file: "src/components/liquid_button.blood", category: "Buttons", fit: "A",
      description: "Organic ink-blob layers that shift with phase and recoil on press.",
      signature: "pub fn liquid_button<Msg>(mut v: ui.View<Msg>, key: str, label: str, phase: u64, pressed: bool, p: serumui.Palette, move msg: Msg)",
      props: [["phase", "u64", "Drives organic ink-blob displacement"], ["pressed", "bool", "Scale recoil on press"], ["msg", "Msg", "Emitted on activation"]],
      usage: "serumui.components.liquid_button(\n    mut v, \"liquid\", \"Create\",\n    s.tick, s.pressed, p, .Create\n)"
    },
    ascii_glitch_ripple: {
      title: "ASCII glitch ripple", file: "src/components/ascii_glitch_ripple.blood", category: "Display", fit: "A",
      description: "Deterministic character-scramble wave that ripples across text when active, with crimson wave characters.",
      signature: "pub fn ascii_glitch_ripple<Msg>(mut v: ui.View<Msg>, key: str, text: str, tick: u64, active: bool, p: serumui.Palette)",
      props: [["text", "str", "Source headline"], ["tick", "u64", "Wave position"], ["active", "bool", "Enables scramble"]],
      usage: "serumui.components.ascii_glitch_ripple(\n    mut v, \"glitch\", \"BLOOD NATIVE UI\",\n    s.tick, s.hovered, p\n)"
    },
    highlight_grid: {
      title: "Highlight grid", file: "src/components/highlight_grid.blood", category: "Navigation", fit: "A",
      description: "Grid of cells with a crimson highlight plate that glides behind the active cell via v.stack + v.spacer.",
      signature: "pub fn highlight_grid<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], active: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [["labels", "[str]", "Cell captions"], ["active", "u64", "Clamped highlighted cell"], ["pick", "closure", "Maps clicked cell to Msg"]],
      usage: "serumui.components.highlight_grid(\n    mut v, \"grid\", [\"UI\", \"Motion\", \"Data\", \"AI\"],\n    s.cell, p, .Cell\n)"
    },
    animated_beam: {
      title: "Animated beam", file: "src/components/animated_beam.blood", category: "Display", fit: "A",
      description: "Connects two labeled endpoints with a hairline track and a traveling crimson light dot driven by phase.",
      signature: "pub fn animated_beam<Msg>(mut v: ui.View<Msg>, key: str, from: str, to: str, phase: f32, p: serumui.Palette)",
      props: [["from, to", "str", "Endpoint labels"], ["phase", "f32", "Clamped 0..1 beam position"]],
      usage: "serumui.components.animated_beam(\n    mut v, \"beam\", \"Source\", \"Indexed\",\n    s.phase, p\n)"
    },
    typing_animation: {
      title: "Typing animation", file: "src/components/typing_animation.blood", category: "Display", fit: "A",
      description: "UTF-8 safe character-by-character reveal of text with a blinking crimson caret.",
      signature: "pub fn typing_animation<Msg>(mut v: ui.View<Msg>, key: str, text: str, chars: u64, p: serumui.Palette)",
      props: [["text", "str", "Full phrase"], ["chars", "u64", "Visible character count, boundary-clamped"]],
      usage: "serumui.components.typing_animation(\n    mut v, \"type\", \"Compiled in 42 ms\", s.chars, p\n)"
    },
    animated_list: {
      title: "Animated list", file: "src/components/animated_list.blood", category: "Display", fit: "A",
      description: "Event feed where each row staggers in with fade-enter and a crimson index dot as reveal grows.",
      signature: "pub fn animated_list<Msg>(mut v: ui.View<Msg>, key: str, items: [str], reveal: u64, p: serumui.Palette)",
      props: [["items", "[str]", "Feed entries"], ["reveal", "u64", "Number of visible rows"]],
      usage: "serumui.components.animated_list(\n    mut v, \"events\", [\"Indexed 128 files\", \"Ready\"], s.reveal, p\n)"
    },
    sparkles_text: {
      title: "Sparkles text", file: "src/components/sparkles_text.blood", category: "Display", fit: "A",
      description: "Semibold headline with three orbiting crimson sparkle rects whose offsets step with tick.",
      signature: "pub fn sparkles_text<Msg>(mut v: ui.View<Msg>, key: str, text: str, tick: u64, p: serumui.Palette)",
      props: [["text", "str", "Headline"], ["tick", "u64", "Sparkle animation phase"]],
      usage: "serumui.components.sparkles_text(\n    mut v, \"spark\", \"Serum v0.3\", s.tick, p\n)"
    },
    slide_to_confirm: {
      title: "Slide to confirm", file: "src/components/slide_to_confirm.blood", category: "Inputs & AI", fit: "A",
      description: "Drag-to-confirm knob with a crimson fill track and a confirm message — high-confidence destructive actions.",
      signature: "pub fn slide_to_confirm<Msg>(mut v: ui.View<Msg>, key: str, label: str, progress: f32, p: serumui.Palette, move confirm: Msg)",
      props: [["progress", "f32", "Clamped 0..1 knob travel"], ["confirm", "Msg", "Emitted by the knob"]],
      usage: "serumui.components.slide_to_confirm(\n    mut v, \"slide\", \"Slide to publish\", s.progress, p, .Publish\n)"
    },
    bento_grid: {
      title: "Bento grid", file: "src/components/bento_grid.blood", category: "Surfaces", fit: "A",
      description: "Two-column staggered feature cells with optional spotlight-washed accented panels.",
      signature: "pub fn bento_grid<Msg>(mut v: ui.View<Msg>, key: str, titles: [str], subtitles: [str], accented: [bool], p: serumui.Palette, pick: |u64| -> Msg)",
      props: [["titles, subtitles", "[str]", "Parallel cell copy"], ["accented", "[bool]", "Spotlight highlight flags"], ["pick", "closure", "Maps clicked cell to Msg"]],
      usage: "serumui.components.bento_grid(\n    mut v, \"bento\", titles, subs, accented, p, .Cell\n)"
    },
    hover_reveal_list: {
      title: "Hover reveal list", file: "src/components/hover_reveal_list.blood", category: "Navigation", fit: "A",
      description: "Clickable row list paired with an elevated fade-enter preview panel for the active item.",
      signature: "pub fn hover_reveal_list<Msg>(mut v: ui.View<Msg>, key: str, items: [str], active: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [["items", "[str]", "Row labels"], ["active", "u64", "Clamped previewed row"], ["pick", "closure", "Maps clicked row to Msg"]],
      usage: "serumui.components.hover_reveal_list(\n    mut v, \"list\", projects, s.active, p, .Pick\n)"
    },
    toast_stack: {
      title: "Toast stack", file: "src/components/toast_stack.blood", category: "Feedback", fit: "A",
      description: "Up to three layered notification cards with depth scale, opacity falloff, and crimson tone dots.",
      signature: "pub fn toast_stack<Msg>(mut v: ui.View<Msg>, key: str, titles: [str], p: serumui.Palette)",
      props: [["titles", "[str]", "Up to 3 stacked messages"]],
      usage: "serumui.components.toast_stack(\n    mut v, \"stack\", [\"Saved\", \"Indexed\", \"Ready\"], p\n)"
    },
    pulse_rings: {
      title: "Pulse rings", file: "src/components/pulse_rings.blood", category: "Feedback", fit: "A",
      description: "Concentric accent rings expanding from a center dot on a tick counter using scale and opacity.",
      signature: "pub fn pulse_rings<Msg>(mut v: ui.View<Msg>, key: str, tick: u64, p: serumui.Palette)",
      props: [["tick", "u64", "Drives the 3-phase expansion"]],
      usage: "serumui.components.pulse_rings(mut v, \"pulse\", s.tick, p)"
    },
    tilt_card: {
      title: "Tilt card", file: "src/components/tilt_card.blood", category: "Surfaces", fit: "A",
      description: "Perspective depth card: perspective card where title, artwork and buttons lift on separate depth layers with spring tilt and glare.",
      signature: "pub fn tilt_card<Msg>(mut v: ui.View<Msg>, key: str, title: str, subtitle: str, tilt: u64, p: serumui.Palette, body: |mut ui.View<Msg>| -> ())",
      props: [["tilt", "u64", "Direction phase (mod 4)"], ["body", "closure", "Nested draw content"]],
      usage: "serumui.components.tilt_card(mut v, \"tilt\", \"Native 3D\", \"Hover me\", s.tilt, p, |mut v| { ... })"
    },
    ascii_art: {
      title: "ASCII art", file: "src/components/ascii_art.blood", category: "Display", fit: "A",
      description: "Luminance-sampled character art: image-luminance character art with standard/blocks/binary charsets and fade, typewriter or matrix reveal.",
      signature: "pub fn ascii_art<Msg>(mut v: ui.View<Msg>, key: str, rows: [str], tick: u64, p: serumui.Palette)",
      props: [["rows", "[str]", "ASCII lines"], ["tick", "u64", "Wave phase"]],
      usage: "serumui.components.ascii_art(mut v, \"art\", rows, s.tick, p)"
    },
    cards_block: {
      title: "Cards block", file: "src/components/cards_block.blood", category: "Surfaces", fit: "D",
      description: "Scenic media cards: rich media cards (Content Card and Background Overlay Card) with author meta, scenic backdrop and hover darken/swap.",
      signature: "pub fn cards_block<Msg>(mut v: ui.View<Msg>, key: str, titles: [str], bodies: [str], p: serumui.Palette)",
      props: [["titles, bodies", "[str]", "Parallel card copy (up to 3)"]],
      usage: "serumui.components.cards_block(mut v, \"features\", titles, bodies, p)"
    },
    text_hover_effect: {
      title: "Text hover effect", file: "src/components/text_hover_effect.blood", category: "Display", fit: "A",
      description: "Outlined display text: large outlined display text with draw-in stroke and a cursor-following rainbow gradient reveal mask.",
      signature: "pub fn text_hover_effect<Msg>(mut v: ui.View<Msg>, key: str, text: str, hover_index: u64, p: serumui.Palette)",
      props: [["text", "str", "Headline"], ["hover_index", "u64", "Wave center character"]],
      usage: "serumui.components.text_hover_effect(mut v, \"hover\", \"SERUM\", s.hover, p)"
    },
    comet_card: {
      title: "Comet card", file: "src/components/comet_card.blood", category: "Surfaces", fit: "A",
      description: "Spring-tilt glare card: spring-physics pointer tilt, 20px depth translation, scale lift and radial glare with deep layered shadows.",
      signature: "pub fn comet_card<Msg>(mut v: ui.View<Msg>, key: str, title: str, tick: u64, p: serumui.Palette, body: |mut ui.View<Msg>| -> ())",
      props: [["tick", "u64", "Streak phase"], ["body", "closure", "Nested draw content"]],
      usage: "serumui.components.comet_card(mut v, \"comet\", \"Release\", s.tick, p, |mut v| { ... })"
    },
    container_text_flip: {
      title: "Container text flip", file: "src/components/container_text_flip.blood", category: "Display", fit: "A",
      description: "Width-spring word pill: pill container whose width springs to fit cycling words with staggered per-letter blur-in transitions.",
      signature: "pub fn container_text_flip<Msg>(mut v: ui.View<Msg>, key: str, front: str, back: str, progress: f32, p: serumui.Palette)",
      props: [["front, back", "str", "Two faces"], ["progress", "f32", "Clamped 0..1 flip"]],
      usage: "serumui.components.container_text_flip(mut v, \"flip\", \"Blood\", \"Native\", s.flip, p)"
    },
    draggable_card: {
      title: "Draggable card", file: "src/components/draggable_card.blood", category: "Surfaces", fit: "A",
      description: "Tiltable polaroid cards: tiltable polaroid cards with pointer 3D lean, drag velocity fling, spring settle, bounds bounce and glare.",
      signature: "pub fn draggable_card<Msg>(mut v: ui.View<Msg>, key: str, title: str, dx: f32, dy: f32, p: serumui.Palette)",
      props: [["dx, dy", "f32", "Clamped pointer offsets in points"]],
      usage: "serumui.components.draggable_card(mut v, \"drag\", \"Move me\", s.dx, s.dy, p)"
    },
    footer_four_grids: {
      title: "Footer four grids", file: "src/components/footer_four_grids.blood", category: "Blocks", fit: "D",
      description: "Four-column footer: logo and tagline beside four link columns, horizontal divider and copyright bar.",
      signature: "pub fn footer_four_grids<Msg>(mut v: ui.View<Msg>, key: str, brand: str, groups: [str], links: [str], p: serumui.Palette)",
      props: [["brand", "str", "Brand wordmark"], ["groups, links", "[str]", "Up to 3 groups x 3 links"]],
      usage: "serumui.components.footer_four_grids(mut v, \"footer\", \"Serum\", groups, links, p)"
    },
    backlight: {
      title: "Backlight", file: "src/components/backlight.blood", category: "Display", fit: "A",
      description: "Ambient media backlight: ambient bias lighting — a blurred, saturated glow cast behind media, with adjustable blur and intensity.",
      signature: "pub fn backlight<Msg>(mut v: ui.View<Msg>, key: str, label: str, intensity: f32, p: serumui.Palette)",
      props: [["label", "str", "Centered content"], ["intensity", "f32", "Clamped 0..1 glow strength"]],
      usage: "serumui.components.backlight(mut v, \"glow\", \"Blood Native\", 0.8, p)"
    },
    dither_grid: {
      title: "Dither grid", file: "src/components/dither_grid.blood", category: "Display", fit: "A",
      description: "Ordered-dither field: Bayer-matrix ordered dither of an evolving field (horizon, glow, aurora) with pointer illumination.",
      signature: "pub fn dither_grid<Msg>(mut v: ui.View<Msg>, key: str, cols: u64, rows: u64, tick: u64, p: serumui.Palette)",
      props: [["cols, rows", "u64", "Clamped so cols*rows <= 144"], ["tick", "u64", "Pattern phase"]],
      usage: "serumui.components.dither_grid(mut v, \"dither\", 16, 9, s.tick, p)"
    },
    particle_field: {
      title: "Particle field", file: "src/components/particle_field.blood", category: "Display", fit: "A",
      description: "Depth-projected particle field: polar-orbiting particles with upward drift and 3D perspective FOV scaling.",
      signature: "pub fn particle_field<Msg>(mut v: ui.View<Msg>, key: str, count: u64, tick: u64, p: serumui.Palette)",
      props: [["count", "u64", "Clamped <= 48"], ["tick", "u64", "Drift phase"]],
      usage: "serumui.components.particle_field(mut v, \"particles\", 36, s.tick, p)"
    },
    magic_card: {
      title: "Magic card", file: "src/components/magic_card.blood", category: "Surfaces", fit: "A",
      description: "Spotlight-border card: cursor-following radial gradient border and interior spotlight wash, plus blurred trailing orb mode.",
      signature: "pub fn magic_card<Msg>(mut v: ui.View<Msg>, key: str, title: str, glow_x: f32, glow_y: f32, p: serumui.Palette, body: |mut ui.View<Msg>| -> ())",
      props: [["glow_x, glow_y", "f32", "Clamped 0..1 pointer position"], ["body", "closure", "Nested draw content"]],
      usage: "serumui.components.magic_card(mut v, \"magic\", \"Border glow\", s.gx, s.gy, p, |mut v| { ... })"
    },
    glass_folder_cards: {
      title: "Glass folder cards", file: "src/components/glass_folder_cards.blood", category: "Surfaces", fit: "A",
      description: "Frosted glass folder cards: frosted-glass folders that lean toward the pointer, fan out clickable files when opened and accept drop-in additions.",
      signature: "pub fn glass_folder_cards<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], active: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [["labels", "[str]", "Up to 4 tab names"], ["active", "u64", "Clamped active tab"]],
      usage: "serumui.components.glass_folder_cards(mut v, \"folders\", labels, s.active, p, .Pick)"
    },
    collapsible_sidebar: {
      title: "Collapsible sidebar", file: "src/components/collapsible_sidebar.blood", category: "Blocks", fit: "A",
      description: "Collapsible dashboard sidebar: expands from a 60px icon rail to a 300px labeled sidebar on hover beside a dashboard shell.",
      signature: "pub fn collapsible_sidebar<Msg>(mut v: ui.View<Msg>, key: str, items: [str], active: u64, expanded: bool, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [["items", "[str]", "Nav entries"], ["expanded", "bool", "Show label column"], ["active", "u64", "Clamped active row"]],
      usage: "serumui.components.collapsible_sidebar(mut v, \"side\", items, s.active, s.expanded, p, .Pick)"
    },
    widget_grid: {
      title: "Widget grid", file: "src/components/widget_grid.blood", category: "Blocks", fit: "A",
      description: "Metric dashboard bento with sm/wide widgets, drag-to-rearrange and automatic spring layout reflow.",
      signature: "pub fn widget_grid<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], dragged: u64, dx: f32, dy: f32, p: serumui.Palette)",
      props: [["labels", "[str]", "Up to 4 widget titles"], ["dragged", "u64", "Lifted tile index"], ["dx, dy", "f32", "Clamped offsets"]],
      usage: "serumui.components.widget_grid(mut v, \"widgets\", labels, s.dragged, s.dx, s.dy, p)"
    },
    calendar_grid: {
      title: "Calendar grid", file: "src/components/calendar_grid.blood", category: "Blocks", fit: "A",
      description: "Frosted glass day strip: frosted glass panel over vivid wallpaper with a horizontally scrolling day strip and gliding selection pill.",
      signature: "pub fn calendar_grid<Msg>(mut v: ui.View<Msg>, key: str, month: str, days: u64, selected: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [["month", "str", "Header label"], ["days", "u64", "Clamped <= 31"], ["selected", "u64", "1-based selected day"]],
      usage: "serumui.components.calendar_grid(mut v, \"cal\", \"December 2026\", 31, s.day, p, .Day)"
    },
    folder_stack: {
      title: "Folder stack", file: "src/components/folder_stack.blood", category: "Surfaces", fit: "A",
      description: "Layered 3D folder: manila back, tab and shine-coated front panel that opens in 3D on hover to fan out project cards.",
      signature: "pub fn folder_stack<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], active: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [["labels", "[str]", "Up to 4 folder names"], ["active", "u64", "Clamped active tab"]],
      usage: "serumui.components.folder_stack(mut v, \"stack\", labels, s.active, p, .Pick)"
    },
    border_beam: {
      title: "Border beam", file: "src/components/border_beam.blood", category: "Surfaces", fit: "A",
      description: "Traveling border beam: traveling, hue-shifting colorful glow around the border of a card or chat composer, with mono/colorful modes.",
      signature: "pub fn border_beam<Msg>(mut v: ui.View<Msg>, key: str, title: str, phase: f32, p: serumui.Palette, body: |mut ui.View<Msg>| -> ())",
      props: [["phase", "f32", "Clamped 0..1 perimeter position"], ["body", "closure", "Nested draw content"]],
      usage: "serumui.components.border_beam(mut v, \"beam\", \"Deploy\", s.phase, p, |mut v| { ... })"
    },
    circle_menu: {
      title: "Circle menu", file: "src/components/circle_menu.blood", category: "Navigation", fit: "A",
      description: "Circular icon menu: central +/× trigger that spring-expands circular icon items around a 360° orbit with staggered motion and hover labels.",
      signature: "pub fn circle_menu<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], active: u64, p: serumui.Palette, pick: |u64| -> Msg)",
      props: [["labels", "[str]", "Up to 8 satellite labels"], ["active", "u64", "Clamped active item"]],
      usage: "serumui.components.circle_menu(mut v, \"radial\", labels, s.active, p, .Pick)"
    },
    terminal_window: {
      title: "Terminal window", file: "src/components/terminal_window.blood", category: "Blocks", fit: "D",
      description: "macOS-style terminal window with traffic-light chrome, typewriter command entry, colored output and blinking cursor.",
      signature: "pub fn terminal_window<Msg>(mut v: ui.View<Msg>, key: str, lines: [str], p: serumui.Palette)",
      props: [["lines", "[str]", "Up to 24 terminal lines"]],
      usage: "serumui.components.terminal_window(mut v, \"term\", [\"$ blood check\", \"ok: check\"], p)"
    },
    code_diff: {
      title: "Code diff", file: "src/components/code_diff.blood", category: "Display", fit: "D",
      description: "GitHub-style code diff with dual line-number gutters, green/red line bands, syntax tinting and collapsible hunks.",
      signature: "pub fn code_diff<Msg>(mut v: ui.View<Msg>, key: str, lines: [str], p: serumui.Palette)",
      props: [["lines", "[str]", "Up to 24 diff lines"]],
      usage: "serumui.components.code_diff(mut v, \"diff\", [\"- let mut x\", \"+ let x\"], p)"
    },
    empty_state: {
      title: "Empty state", file: "src/components/empty_state.blood", category: "Feedback", fit: "D",
      description: "Empty state card with accent icon tile, supporting copy, primary/secondary actions and an animated empty-to-populated transition.",
      signature: "pub fn empty_state<Msg>(mut v: ui.View<Msg>, key: str, title: str, detail: str, p: serumui.Palette, move action: Msg, action_label: str)",
      props: [["title, detail", "str", "Empty-state copy"], ["action_label", "str", "Empty hides the button"]],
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
    }
  },
  docs: {
    introduction: { title: "Introduction", group: "Getting started" },
    installation: { title: "Installation", group: "Getting started" },
    theming:      { title: "Theming",      group: "Getting started" },
    registry:     { title: "Registry & CLI", group: "Getting started" }
  }
};

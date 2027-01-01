# s4-registry — registry count reconciliation (measured totals)

Measured against worktree HEAD `5bc5b240dd12f2f38228fb76dbac9e6c325ddf26` by reading
`README.md`, `registry.json`, `registry/r/*.json`, `src/components/*.blood`,
and the referenced source paths. Machine-readable evidence:
`serum_port/s4/registry_counts.json`.

## Authoritative totals

| Source | Measured | Notes |
|---|---:|---|
| `registry.json` `components` entries | **152** | 152 unique names, no duplicate names |
| `registry/r/*.json` manifests | **152** | name-for-name match with `registry.json` |
| `src/components/*.blood` files | **157** | 146 component files + 11 `*_tests.blood` files |
| Distinct source files referenced by registry | **147** | 146 under `src/components/` + 1 shared file (`src/agent_dots.blood`) |

All 147 referenced source paths exist. No registry entry points at a
missing file.

## README discrepancy

- README claims **151** components in six places: lines 15, 20, 155, 199, 202, 217.
- README component catalog heading `Component Catalog (151)` lists **151** names across 16 category rows.
- Catalog category counts are internally consistent (each row's stated count equals its listed names), and total 151.
- `registry.json` has **152** entries. The single entry absent from the README catalog is
  `data_table` (category `data`, compatibility alias for `src/components/plain_grid.blood`).
- Category reconciliation: `registry.json` has `data: 6` while the README Data row lists 5 (missing `data_table`); all other category totals match.

## src/components reconciliation

- Total `.blood` files in `src/components/`: **157**.
- Test files (`*_tests.blood`, not registry components): **11** — `animations_tests.blood`, `composites_tests.blood`, `data_grid_tests.blood`, `primitives_tests.blood`, `responsive_tests.blood`, `v03_tests.blood`, `v04_tests.blood`, `v05_tests.blood`, `v07_tests.blood`, `v08_tests.blood`, `v09_tests.blood`.
- Non-test component files: **146**.
- Registry entries reference **147** distinct source files because some files back multiple
  entries, and 52 entries reference the shared `src/agent_dots.blood` file at repo root.
- Unreferenced `src/components/` files are exactly the 11 test files listed above.
- Multi-entry backing files: `src/agent_dots.blood` (52), `src/components/badge.blood` (2), `src/components/button.blood` (4), `src/components/plain_grid.blood` (2), `src/components/progress.blood` (2), `src/components/tabs.blood` (2).

## Measured registry category totals (152 total)

| Category | registry.json |
|---|---:|
| `badges` | 1 |
| `blocks` | 9 |
| `buttons` | 12 |
| `data` | 6 |
| `display` | 22 |
| `feedback` | 10 |
| `indicators` | 2 |
| `inputs` | 10 |
| `inputs-ai` | 4 |
| `keyboard` | 1 |
| `navigation` | 15 |
| `overlays` | 2 |
| `particles` | 7 |
| `shaders` | 30 |
| `surfaces` | 20 |
| `typography` | 1 |

## Conclusion

The canonical measured component count is **152** (`registry.json` entries =
`registry/r` manifests). README's **151** count and catalog are short by one:
`data_table`. Per fence, this row records the reconciliation and measured totals
only; it does not edit files outside `serum_port/s4/`.

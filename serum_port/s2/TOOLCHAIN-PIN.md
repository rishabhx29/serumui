# s2-toolchain-pin — Toolchain Pin Evidence (RECORD-ONLY)

This row is **record-only**. The 0.0.29 -> 0.0.30 pin raise was already made in commit
`f8bb5b9bdf63e142e2cd2cf65d744a8adc6d46ad` (short `f8bb5b9`). This file and `toolchain_pin.json` embed content read by
executing commands against the worktree, not hand-typed claims.

## Pin-raise commit

- Full hash: `f8bb5b9bdf63e142e2cd2cf65d744a8adc6d46ad`
- Subject: `port: Blood 0.0.29 to 0.0.30 workspace pin + lockfile refresh`
- Files touched by the pin raise: `workspace.blood`, `package.lock` (among scaffold files).

### `git show f8bb5b9bdf63e142e2cd2cf65d744a8adc6d46ad` (stat)

```
commit f8bb5b9bdf63e142e2cd2cf65d744a8adc6d46ad
Author:     psygenlab <psygenlab@users.noreply.github.com>
AuthorDate: Fri Jan 1 05:33:47 2027 +0000
Commit:     psygenlab <psygenlab@users.noreply.github.com>
CommitDate: Fri Jan 1 05:33:47 2027 +0000

    port: Blood 0.0.29 to 0.0.30 workspace pin + lockfile refresh
    
    blood check ok on 0.0.30. blood test: native 11 passed / 40 refused
    (host clang wrapper in container overlay, not code), vm 16 / 35.
    SerumUI lane serumui1 rows s1-s4 scaffold: blueprint, tickets, gates.
    
    Co-authored-by: coding (Hermes, Nornhall lane side)

 docs/serumui1/BLUEPRINT.md         | 28 ++++++++++++++++++++++++++++
 docs/tickets/s1-import-baseline.md | 21 +++++++++++++++++++++
 docs/tickets/s2-toolchain-pin.md   | 21 +++++++++++++++++++++
 docs/tickets/s3-native-tests.md    | 21 +++++++++++++++++++++
 docs/tickets/s4-registry.md        | 21 +++++++++++++++++++++
 package.lock                       | 32 ++++++++++++++++----------------
 tests/test_s1_import_baseline.py   | 10 ++++++++++
 tests/test_s2_toolchain_pin.py     | 10 ++++++++++
 tests/test_s3_native_tests.py      | 10 ++++++++++
 tests/test_s4_registry.py          | 10 ++++++++++
 workspace.blood                    |  2 +-
 11 files changed, 169 insertions(+), 17 deletions(-)
```

## `workspace.blood` — full contents (read from file)

```
Workspace { toolchain: "0.0.30", members: [".", "gallery", "templates/particle-hero", "shade", "shade/cli", "shade/scenes"] }
```

## `package.lock` — full contents (read from file)

```
Lock {
  deps: [
    LockedDep {
      name: "abi"
      url: "https://github.com/anomalyco/blood.git"
      version: "0.1.0"
      commit: "c28f09053cb2fdabfd3bd6ee6aa8222ad3614309"
      hash: "blake3:6c38cf1053062fa300c0cf2e893cb7d88f4ed15c5a50fa105f765053bb811d41"
      path: "pkg/abi"
    }
    LockedDep {
      name: "color"
      url: "https://github.com/anomalyco/blood.git"
      version: "0.1.0"
      commit: "c28f09053cb2fdabfd3bd6ee6aa8222ad3614309"
      hash: "blake3:9cb46064a6e66cc55a359c3e91f9c18f2f21995791c74699faa47ee4bf82123f"
      path: "pkg/color"
    }
    LockedDep {
      name: "gpu"
      url: "https://github.com/anomalyco/blood.git"
      version: "0.1.0"
      commit: "c28f09053cb2fdabfd3bd6ee6aa8222ad3614309"
      hash: "blake3:14f987f5e5e323d6b967e596dc8ad8fe59b2482de8b419df4a7c73a579993510"
      path: "pkg/gpu"
    }
    LockedDep {
      name: "math"
      url: "https://github.com/anomalyco/blood.git"
      version: "0.1.0"
      ref: "refs/tags/v0.0.30"
      commit: "c28f09053cb2fdabfd3bd6ee6aa8222ad3614309"
      hash: "blake3:9ca2ae53055a594eab8a151232bc9ec82487f2d86c8d0161b794c75ec026577c"
      path: "pkg/math"
    }
    LockedDep {
      name: "motion"
      url: "https://github.com/anomalyco/blood.git"
      version: "0.1.0"
      ref: "refs/tags/v0.0.30"
      commit: "c28f09053cb2fdabfd3bd6ee6aa8222ad3614309"
      hash: "blake3:e0fbc2433a88a72735f1f34e0edc7455e286ec71bb3fa415cb9e18f02223f40e"
      path: "pkg/motion"
    }
    LockedDep {
      name: "ui"
      url: "https://github.com/anomalyco/blood.git"
      version: "0.1.0"
      ref: "refs/tags/v0.0.30"
      commit: "c28f09053cb2fdabfd3bd6ee6aa8222ad3614309"
      hash: "blake3:c34e02f4634a8549b322a9b78ea69443089e67f3179f0afd1a7b05e53458feb2"
      path: "pkg/ui"
      deps: ["abi", "color", "gpu", "motion", "ui.authority", "ui.doc", "ui.handoff", "ui.render_plan", "ui.tokens"]
      allow_ffi: true
      allow_callbacks: ["blood_ui_live_relayout_cb"]
    }
    LockedDep {
      name: "ui.authority"
      url: "https://github.com/anomalyco/blood.git"
      version: "0.1.0"
      ref: "refs/tags/v0.0.30"
      commit: "c28f09053cb2fdabfd3bd6ee6aa8222ad3614309"
      hash: "blake3:fd107a11696f5b29a609b3896efa5fab0a1b938cc36a5e587e5c06070c66720e"
      path: "pkg/ui/authority"
    }
    LockedDep {
      name: "ui.doc"
      url: "https://github.com/anomalyco/blood.git"
      version: "0.1.0"
      commit: "c28f09053cb2fdabfd3bd6ee6aa8222ad3614309"
      hash: "blake3:a8cfa810c9774309461c7d920e3be0f92a72dc55d3ca08c1b24fd8438bc926fa"
      path: "pkg/ui/doc"
    }
    LockedDep {
      name: "ui.handoff"
      url: "https://github.com/anomalyco/blood.git"
      version: "0.1.0"
      commit: "c28f09053cb2fdabfd3bd6ee6aa8222ad3614309"
      hash: "blake3:257e881cf33b912883d6dd7932979285d21a5c06f37827cf6dcbefb3fca550a2"
      path: "pkg/ui/handoff"
    }
    LockedDep {
      name: "ui.render_plan"
      url: "https://github.com/anomalyco/blood.git"
      version: "0.1.0"
      commit: "c28f09053cb2fdabfd3bd6ee6aa8222ad3614309"
      hash: "blake3:8e365542b2529235c51f6e89370cb06f5167a03a08c751d9097ba1ede97f071c"
      path: "pkg/ui/render_plan"
      deps: ["gpu"]
    }
    LockedDep {
      name: "ui.tokens"
      url: "https://github.com/anomalyco/blood.git"
      version: "0.1.0"
      ref: "refs/tags/v0.0.30"
      commit: "c28f09053cb2fdabfd3bd6ee6aa8222ad3614309"
      hash: "blake3:af5bfe939b4dddacb9a910e3bdeb1a7caf8ab304218b64d25d1350fd54d75646"
      path: "pkg/ui/tokens"
    }
  ]
}
```

## `package.lock` toolchain refs/commit summary (parsed from file)

- Pinned refs: `refs/tags/v0.0.30`
- Pinned commit(s): `c28f09053cb2fdabfd3bd6ee6aa8222ad3614309`

Per-dependency toolchain pins:

| dep | ref | commit |
|---|---|---|
| `abi` | `(unset)` | `c28f09053cb2fdabfd3bd6ee6aa8222ad3614309` |
| `color` | `(unset)` | `c28f09053cb2fdabfd3bd6ee6aa8222ad3614309` |
| `gpu` | `(unset)` | `c28f09053cb2fdabfd3bd6ee6aa8222ad3614309` |
| `math` | `refs/tags/v0.0.30` | `c28f09053cb2fdabfd3bd6ee6aa8222ad3614309` |
| `motion` | `refs/tags/v0.0.30` | `c28f09053cb2fdabfd3bd6ee6aa8222ad3614309` |
| `ui` | `refs/tags/v0.0.30` | `c28f09053cb2fdabfd3bd6ee6aa8222ad3614309` |
| `ui.authority` | `refs/tags/v0.0.30` | `c28f09053cb2fdabfd3bd6ee6aa8222ad3614309` |
| `ui.doc` | `(unset)` | `c28f09053cb2fdabfd3bd6ee6aa8222ad3614309` |
| `ui.handoff` | `(unset)` | `c28f09053cb2fdabfd3bd6ee6aa8222ad3614309` |
| `ui.render_plan` | `(unset)` | `c28f09053cb2fdabfd3bd6ee6aa8222ad3614309` |
| `ui.tokens` | `refs/tags/v0.0.30` | `c28f09053cb2fdabfd3bd6ee6aa8222ad3614309` |

## Hash pair explanation

- `#b47e811c` is the local `blood 0.0.30` compiler build id, from `blood --version`:
  - command rc: `0`
  - stdout (verbatim): `blood 0.0.30 (#b47e811c, store vintage #0a10e4f8)`
  - stderr (verbatim): ``
- `c28f09053cb2fdabfd3bd6ee6aa8222ad3614309` is the `anomalyco/blood` git commit pinned in
  `package.lock` for package deps (read from `package.lock` above).
- They are different objects: `#b47e811c` identifies the local compiler binary build; the
  40-char SHA identifies the upstream Blood git commit referenced by lockfile deps. Both
  are recorded from tool/file output.

## `blood check` without `BLOOD_TOOLCHAIN` (local env unset)

- environment: `BLOOD_TOOLCHAIN` removed from process environment
- command: `blood check`
- exit code: `0`
- stdout (verbatim):
```
ok: check
```
- stderr (verbatim):
```

```

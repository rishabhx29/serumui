# SerumUI 1 — blueprint rev1 (Blood 0.0.30 port)

Repo `/srv/work/serumui`, lane `serumui1` in Nornhall3 DB. Imported from
https://github.com/rishabhx29/serumui @ f3f95c4 (MIT). Upstream targets
Blood 0.0.29; this lane ports to Blood 0.0.30 and pushes fixes back upstream.
Owner ruling: import, update, fix in Nornhall rows, push for them. Dedicated lane.

```mermaid
flowchart LR
  S1[s1 import baseline] --> S2[s2 toolchain pin]
  S2 --> S3[s3 native tests]
  S3 --> S4[s4 registry]
```

## Row ladder

| id | behaviour | fence | gate | depends_on |
|---|---|---|---|---|
| s1-import-baseline | Record measured import baseline: upstream sha, MIT license, registry count, workspace pin before port | `serum_port/s1/` | `tests/test_s1_import_baseline.py` | root |
| s2-toolchain-pin | Record the 0.0.29 -> 0.0.30 workspace/lockfile pin raise and `blood check` result (record-only after port commit `f8bb5b9`) | `serum_port/s2/` (read-only refs to root `workspace.blood` + `package.lock`) | `tests/test_s2_toolchain_pin.py` | s1-import-baseline |
| s3-native-tests | Run blood test native and vm engines, record passed and refused counts with refusal causes verbatim | `serum_port/s3/` | `tests/test_s3_native_tests.py` | s2-toolchain-pin |
| s4-registry | Reconcile registry counts across README, registry.json and src/components, record measured totals | `serum_port/s4/` | `tests/test_s4_registry.py` | s3-native-tests |

## Dependencies

- Counts: 4 rows. Wave order is linear: s1 root, then s2, s3, s4.
- Fence: per-row evidence dirs `serum_port/s1/` .. `serum_port/s4/`, disjoint. S2 is record-only after `f8bb5b9`: it embeds and verifies the root `workspace.blood` / `package.lock` pins as read-only evidence without editing them. Other rows write only their own evidence dir.
- Roots: `s1-import-baseline` is wave-1 root.

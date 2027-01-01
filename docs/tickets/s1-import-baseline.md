---
id: s1-import-baseline
kind: chore
repo: serumui1
source: blueprint 32c827378b7e#rows
clause_ids: [s1-import-baseline]
inputs: [blueprint]
outputs: [spec]
failure_states: [gate red]
invariants: [fence respected, gate frozen at red]
non_goals: [gate timeout (commit2 no-kill)]
---

# s1-import-baseline

Gate: tests/test_s1_import_baseline.py
Fence: serum_port/s1/

## Behaviour

Behaviour: Record measured import baseline: upstream sha, MIT license, registry count, workspace pin before port

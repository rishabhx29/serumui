---
id: s2-toolchain-pin
kind: chore
repo: serumui1
source: blueprint 32c827378b7e#rows
clause_ids: [s2-toolchain-pin]
inputs: [blueprint]
outputs: [spec]
failure_states: [gate red]
invariants: [fence respected, gate frozen at red]
non_goals: [gate timeout (commit2 no-kill)]
---

# s2-toolchain-pin

Gate: tests/test_s2_toolchain_pin.py
Fence: serum_port/s2/

## Behaviour

Behaviour: Raise workspace and lockfile pins 0.0.29 to 0.0.30 and record blood check result

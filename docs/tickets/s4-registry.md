---
id: s4-registry
kind: chore
repo: serumui1
source: blueprint 32c827378b7e#rows
clause_ids: [s4-registry]
inputs: [blueprint]
outputs: [spec]
failure_states: [gate red]
invariants: [fence respected, gate frozen at red]
non_goals: [gate timeout (commit2 no-kill)]
---

# s4-registry

Gate: tests/test_s4_registry.py
Fence: serum_port/s4/

## Behaviour

Behaviour: Reconcile registry counts across README, registry.json and src/components, record measured totals

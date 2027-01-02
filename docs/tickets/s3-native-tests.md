---
id: s3-native-tests
kind: chore
repo: serumui1
source: blueprint 32c827378b7e#rows
clause_ids: [s3-native-tests]
inputs: [blueprint]
outputs: [spec]
failure_states: [gate red]
invariants: [fence respected, gate frozen at red]
non_goals: [gate timeout (commit2 no-kill)]
---

# s3-native-tests

Gate: tests/test_s3_native_tests.py
Fence: serum_port/s3/

## Behaviour

Behaviour: Run blood test native and vm engines, record passed and refused counts with refusal causes verbatim

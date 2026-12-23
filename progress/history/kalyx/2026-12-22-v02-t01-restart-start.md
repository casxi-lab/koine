---
kind: start
date: 2026-12-22
task: kalyx/0.3/V02/T01
baseline: [koine@001aa2360, kalyx@c5bf258aa, krepi@1d8ba6f3f, casxi-cas@f2d2fba]
denominators: {D1: 4, D2: 13, D3: 11, D4: 1, D5: 4, D6: 2}
batches: {1: [D2], 2: [D6], 3: [D1, D3, D4, D5]}
artifacts: [progress/data/kalyx-0.3/v02-t01-functions.tsv, progress/data/kalyx-0.3/v02-t01-statements.tsv, progress/data/kalyx-0.3/v02-t01-mutants.tsv, progress/data/kalyx-0.3/v02-t01-vectors.tsv]
artifact_rows: {progress/data/kalyx-0.3/v02-t01-functions.tsv: 4, progress/data/kalyx-0.3/v02-t01-statements.tsv: 7, progress/data/kalyx-0.3/v02-t01-mutants.tsv: 11, progress/data/kalyx-0.3/v02-t01-vectors.tsv: 13}
artifact_sha256: {progress/data/kalyx-0.3/v02-t01-functions.tsv: "22f83383fe591740f00c625178a96583202734899f19071b4e6057638d496319", progress/data/kalyx-0.3/v02-t01-statements.tsv: "001adc56a5fc551ce5132a1ed05af0b3211c8d2307b2a98b7e0ab64b7f257f58", progress/data/kalyx-0.3/v02-t01-mutants.tsv: "1043cae5a5f50c0c010f796f5080055b17f9332575623d7511bf5b1dbb3a6d34", progress/data/kalyx-0.3/v02-t01-vectors.tsv: "44271dfacca9453c05cd76316f8fc4d8ecc791de481e44cf2f0a958521d98b12"}
context:
  - progress/data/kalyx-0.3/v02-t01-functions.tsv
  - progress/data/kalyx-0.3/v02-t01-statements.tsv
  - progress/data/kalyx-0.3/v02-t01-mutants.tsv
  - progress/data/kalyx-0.3/v02-t01-vectors.tsv
  - progress/data/kalyx-0.3/v02-t00-spec-tests.tsv
  - progress/data/kalyx-0.3/v00-t02-d1-trial-extraction.tsv
  - "kalyx@c5bf258aa:docs/components/errors/contract.md#caps-in-this-release"
  - "kalyx@c5bf258aa:docs/components/errors/contract.md#extractability"
  - "kalyx@c5bf258aa:docs/components/errors/contract.md#open-obligations"
  - "kalyx@c5bf258aa:docs/formal-verification.md#guard"
  - "kalyx@c5bf258aa:docs/formal-verification.md#extraction"
  - "kalyx@c5bf258aa:docs/formal-verification.md#statements-and-proofs"
  - "kalyx@c5bf258aa:src/error.rs:757–839"
  - "kalyx@c5bf258aa:verification/Kalyx/Spec/ResultStates/Core.lean"
  - "kalyx@c5bf258aa:verification/Kalyx/Statements/ResultStates/Core.lean"
  - "kalyx@c5bf258aa:verification/Kalyx/SpecTests/ResultStates/Tests.lean"
  - "kalyx@c5bf258aa:verification/Kalyx/Statements/PrimeField/Representation.lean"
  - "kalyx@c5bf258aa:docs/architecture.md:130–138"
  - "kalyx@c5bf258aa:docs/components/command/contract.md:1043–1046"
  - "casxi-cas@f2d2fba:verification/Casxi/Proofs/ResultStates.lean:188–231"
---

# 开工记录：kalyx/0.3/V02/T01（接续）

接续[前一份开工记录](2026-12-22-v02-t01-start.md)：冻结的清单、分母、批次、预算与停止条件都照它，这里不另冻结、不改一字。

前一份合入时本任务不在活动位，开工宣称被对账器驳回（台账#9262），已合入的记录不会再判一次（DD-498）。活动位数由 OD-C84 改为 10 之后，以这一份开工。

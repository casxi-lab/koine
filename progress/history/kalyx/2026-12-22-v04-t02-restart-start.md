---
kind: start
date: 2026-12-22
task: kalyx/0.3/V04/T02
baseline: [koine@391c32422, kalyx@2463b9d7a, krepi@1d8ba6f3f, casxi-cas@f2d2fba]
denominators: {D1: 24, D2: 69, D3: 20, D4: 4, D5: 2, D6: 2}
batches: {1: [D2], 2: [D6], 3: [D1, D3, D4, D5]}
artifacts: [progress/data/kalyx-0.3/v04-t02-functions.tsv, progress/data/kalyx-0.3/v04-t02-statements.tsv, progress/data/kalyx-0.3/v04-t02-refinements.tsv, progress/data/kalyx-0.3/v04-t02-mutants.tsv, progress/data/kalyx-0.3/v04-t02-vectors.tsv]
artifact_rows: {progress/data/kalyx-0.3/v04-t02-functions.tsv: 24, progress/data/kalyx-0.3/v04-t02-statements.tsv: 18, progress/data/kalyx-0.3/v04-t02-refinements.tsv: 12, progress/data/kalyx-0.3/v04-t02-mutants.tsv: 20, progress/data/kalyx-0.3/v04-t02-vectors.tsv: 69}
artifact_sha256: {progress/data/kalyx-0.3/v04-t02-functions.tsv: "2ad58ebab64b3425a7aa271615ab7897fb50ab97aaf53dcc7b7e54f78d0e753d", progress/data/kalyx-0.3/v04-t02-statements.tsv: "2daf4f450a793dc821ee6527b66b4828c61f1f1dce47c21d53e25815a606f7b3", progress/data/kalyx-0.3/v04-t02-refinements.tsv: "4489becad23488d2e6226c0ccfb3f6498da5b61dd9f9775ec05caba7aafc68fb", progress/data/kalyx-0.3/v04-t02-mutants.tsv: c773255d153909d02399687ac60565f214fdf6dc087eae35352ab77104b72e70, progress/data/kalyx-0.3/v04-t02-vectors.tsv: e7cbd009d0299bc142a97fb9118f6eecb4f863c1370d0e5c5a98f80b2103ea85}
context:
  - progress/data/kalyx-0.3/v04-t02-functions.tsv
  - progress/data/kalyx-0.3/v04-t02-statements.tsv
  - progress/data/kalyx-0.3/v04-t02-refinements.tsv
  - progress/data/kalyx-0.3/v04-t02-mutants.tsv
  - progress/data/kalyx-0.3/v04-t02-vectors.tsv
  - progress/data/kalyx-0.3/a3-new-targets-checklist.tsv
  - "kalyx@2463b9d7a:docs/components/binary64/contract.md#error-free-transformations"
  - "kalyx@2463b9d7a:docs/components/binary64/contract.md#positive-finite-normalization"
  - "kalyx@2463b9d7a:docs/components/binary64/contract.md#extractability"
  - "kalyx@2463b9d7a:docs/components/binary64/contract.md#formal-primitive-assumptions-and-ieee-754-fault-coverage"
  - "kalyx@2463b9d7a:docs/components/binary64/contract.md#planned-refinement-targets-for-directed-rounding-and-intervals"
  - "kalyx@2463b9d7a:docs/formal-verification.md#guard"
  - "kalyx@2463b9d7a:docs/formal-verification.md#extraction"
  - "kalyx@2463b9d7a:docs/formal-verification.md#statements-and-proofs"
  - "kalyx@2463b9d7a:verification/Kalyx/Spec/Binary64/Primitives.lean"
  - "kalyx@2463b9d7a:verification/Kalyx/Spec/Binary64/Normalize.lean"
  - "kalyx@2463b9d7a:verification/Kalyx/Statements/Binary64/Eft.lean"
  - "kalyx@2463b9d7a:xtask/src/formal/inventory.rs"
  - "casxi-cas@f2d2fba:verification/Casxi/Proofs/Binary64Eft.lean:1–110"
  - "casxi-cas@f2d2fba:verification/Casxi/Proofs/Binary64TwoSumMath.lean"
---

# 开工记录：kalyx/0.3/V04/T02（接续）

接续[前一份开工记录](2026-12-22-v04-t02-start.md)：冻结的清单、分母、批次、预算与停止条件都照它，这里不另冻结、不改一字。

前一份合入时本任务不在活动位，开工宣称被对账器驳回（台账#9338），已合入的记录不会再判一次（DD-498）。活动位数由 OD-C84 改为 10 之后，以这一份开工。

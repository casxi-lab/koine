# 2026-10-22 CAS 功能域文档第一批

用户 2026-10-19 决定（决定 20–26，见 [ADR-0012](../../../docs/decisions/0012-cas-domain-documents.md)）：地基组件的需求、规格设计、证明路径与契约以 casxi-cas 的 `docs/domains/` 为唯一来源，每个研究功能域一个目录、一份完整的功能索引；本仓库的 CAS 提案原地缩为记录，研究文档作为背景。第一批是 19 份域索引，以及本会话负责的六个组件：上下文预算、重写、集合值、binary64、稳定编码与快速算术。系数域、函数注册表与数值求值器是第二批，等另一会话的分支合并后再做。本记录同时落地 CAS-REWRITE-001 版本 1 部分的复核。

## 范围

- casxi-cas：工作树 `worktrees/casxi-cas/domains`，分支 `docs/domains`（自 `main@17b4b19`，先承接 `docs/rewriting-v1-recheck` 的 `0ba1779`、`7b69e5d`；一次合并 `main`：`9c9cb19` 合入 PR #53）；文档检查规则在 `worktrees/casxi-cas/domains-check` 的分支 `docs/domains-check`（自 `9c9cb19`）上编写，三次并入（`8f62f47`，审查修改后 `e29357a`、`2de6c97`）；经 [PR #54](https://github.com/erthoaers/casxi-cas/pull/54) 以合并提交 `f2450a6` 进入 `main`。
- 本仓库：工作树 `worktrees/casxi-build/result-states`，分支 `docs/cas-domains`（自 `main@0958d55`，研究编号映射表 `b275954` 之后合并 `main@566c568`，`1d9ce09`）；记录检查脚本在 `worktrees/casxi-build/domain-records-check` 的分支 `docs/cas-domain-records-check`（自 `1d9ce09`）上编写，审查修改后并入（`bdfdc3b`）。
- 方式：按设计（交接目录中的 `domain-docs-design.md`）由作者代理分单元编写，独立审查者审查，修改代理按意见修改，再由独立复核者复核，直到复核接受；审查者都没有参与对应单元的编写。重任务经项目组 `artifacts/casxi-cas/locks/heavy.sh` 限流。设计、用户决定、各轮代理的原始结果与续作数据保存在本机交接目录 `artifacts/casxi-cas/handoff/2026-10-19-f04-f06/` 与 `artifacts/casxi-cas/handoff/2026-10-21-domains-batch1/`，不入库。

## 交付


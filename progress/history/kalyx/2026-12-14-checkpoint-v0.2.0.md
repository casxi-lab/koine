---
kind: checkpoint
date: 2026-12-14
tag: kalyx@v0.2.0
commit: kalyx@6678fef
---

# 检查点记录：kalyx v0.2.0（阶段门）

- 日期：2026-12-14（America/Los_Angeles）；核对与打标签非任务、不占活动位。
- 标签：注释标签 `v0.2.0`（对象 `5f9f23f` / `5f9f23f12c326d4b826db07e92e25e878c0d1baa`）→ `kalyx@6678fefa631ddd3f81eff1d196231b40a12fb49c`（`kalyx@6678fef`，kalyx#112）；标签说明存 `artifacts/kalyx/0.2-f08-t00/checkpoint/tag-v0.2.0-message.txt`（SHA-256 `85374b764a420a7f0753fe49ff5463f3e10fc14d873c81b77619ff6cd6f02ed4`）。
- 负责人批准：未编号回答文件（依 koine#1251 不改计划/范围/规则不登号）`artifacts/kalyx/0.2-f08-t00/checkpoint/owner-answers-kalyx-20261214T0941Z.json`，SHA-256 `5aab554d9bcbb32e9514c58a829c7fa4f65950b0b32f3656497ecb556aa3ba33`（`2026-12-14T09:41:38Z` 全部批准打标签、检查点 PR、Release、crates.io 发布、版本 PR、krepi 告知与清理）。
- 依据：[ADR-0028](../../../docs/decisions/0028-kalyx-0.2-instantiation.md)、[交付计划](../../../plans/kalyx.md#标签与滚动实例化)、[0.2 计划](../../../plans/kalyx-0.2.md#阶段门) 19 项阶段门与 [F08/T00 关闭记录](2026-12-14-f08-t00-close.md)（koine#1257 → koine@`eed72665`）。

## 阶段门核对摘要（19/19 通过）

1. **任务与里程碑（第 1 项）**：40/40 任务、13/13 里程碑全部 `COMPLETE | PASS`，[状态页](../../projects/kalyx-0.2.md) 0 OPEN 发现（11 RESOLVED + 19 DEFERRED 附解锁条件），末笔结案 koine#1257。
2. **托管双收据（第 2 项）**：`kalyx@6678fef` 托管 `ubuntu-24.04-arm` 收据：
   - `check`：run `49235525983` `passed`（13/13 步，`check-receipt.json` SHA-256 `d540b02cace22877a576f89c35edf33b421d7a8ae52a8e5a3d8880352416df47`）；
   - `formal run`：run `49235525991` 新鲜 `VERIFIED`（无复用，1,537.88 s，271/271 单元，155 已证 / 0 计划，陈述哈希 `f2c6e95971ec7e0953f692e750861177aaa728a2`，`receipt.json` SHA-256 `4b991a217adb7f4c9639fa12c61e80530fe2955b03ba3eefcf15910339fdaef9`）；
   - `CodeQL`：run `49235524614` `success`。导出、校准与试提取为本机核对。
3. **功能与命令（第 3–6 项）**：11 函数表达式与求导/级数/假设、ℚ 多项式分解/GCD/结式/部分分式、实复根/代数数/数域、RealSet 与不等式、65 命令与 37 值种类 P0 显示/取消/因果链均在托管 CI 通过。
4. **地基与清偏差（第 7–10 项）**：组件表 9 地基 + 2 例外与 11 项调用测试一致；6 类新系数域与 5 素数性质测试/`measure`/`VariableMismatch` 齐备；注册表完备性与 15 豁免槽、`Evidence`/`Truth`/`Completeness`、项核心与假设契约 0 偏差，冻结契约 15 条偏差全清。
5. **形式化门与规格（第 11–13 项）**：照抄基线 `krepi@73b8aaa` 逐文件入 `PORTING.md`；4 份 A2 规格 155 已证 / 0 计划登记 `verification/statements.json`；5 个 A3 目标 9 项入 `verification/open.json` 与分片门 1 项 OPEN 承接 0.3。
6. **向量、覆盖与负例/RB（第 14–17 项）**：全量向量冻结且 0 私有词；15 切片待启 0 行、491/491 差异接受、`vectors/r02.tsv` 与 `tests/term_properties.rs` 同 `v0.1.0` 0 B 差异；值种类 37 项、公开枚举 27 项仅 `ZeroTest` 1 例外、O6 状态 0 项、P7 3 证据源；10 带入负例与 `CD-01`–`CD-03` 通过；17 组件 RB 两侧/取消/回滚汇总完毕。
7. **std、版本与标签（第 18–19 项）**：`guard/std-paths.txt` 38 条同 `v0.1.0` 0 B 差异；版本 `0.2.0`、`cargo publish --dry-run --locked` 通过、包 `<= 10 MB`；标签说明逐组件列等级（A2 记“规格已检查”，不写“已验证”）、OPEN 数与 A4 未闭合。

## 冻结清单与资源画像

- 值种类表：`kalyx@6678fef:docs/semantics.md#value-kinds`，37 项（0.3 X5/X7 同 37 项）。
- 公开枚举：`kalyx@6678fef:api/public-enums.txt`，27 项（仅 `ZeroTest` 1 例外）。
- 调用关系测试：[f08-t00-caller-tests.tsv](../../data/kalyx-0.2/f08-t00-caller-tests.tsv)（koine@`eed72665`，11 行，18 测试，SHA-256 `a1983a2a5640775c4598e23e4e9e5fad3186841fb9cc25db2e303ea4c833da41`）。
- RB 组件清单：[f08-t00-rb-components.tsv](../../data/kalyx-0.2/f08-t00-rb-components.tsv)（koine@`eed72665`，17 行，96 测试或无计费出处，SHA-256 `00fa8f45ca2424bea11af5ddd29dcead8b2d0ec892f9a2a137a7af3b93e57406`）。
- std 放行表：`kalyx@6678fef:guard/std-paths.txt`，38 条（同 `kalyx@v0.1.0` 0 B 差异）。
- R02 与 0.1 性质：`kalyx@6678fef:vectors/r02.tsv`，58 条；`kalyx@6678fef:tests/term_properties.rs`（同 `kalyx@v0.1.0` 0 B 差异并通过）。
- 差异清单：[differences.tsv](../../data/kalyx-0.2/differences.tsv)（koine@`eed72665`，491 行，491/491 已接受，SHA-256 `b1a44c14426a0db826d6e6bfcb791d244f8bd1e7080f893da73f44406d1d85f4`）。
- 主机资源画像：`kalyx@6678fef:docs/resource-profile.md`（Apple M2 Pro、macOS 26.5.2、rustc 1.99.0；峰值 966,792 B、栈 8,208–10,944 B）。

## 组件等级、OPEN 数与预算

取 `kalyx@6678fef:docs/architecture.md` 组件表；A2 仅“规格已检查”（无精化证明），A4 未闭合：

- **0.1 组件**：仓库检查与 guard A0（0）；答案向量 A0（0）；错误与结果状态 A1（A3 延 0.3，4 OPEN）；上下文与限额 A1（A3 延 0.3，1 OPEN）；精确数与 ℚ 系数域 trait 界面 A2（规格已检查）/ 精确数 A0（0）；项核心与规范形 A2（规格已检查）/ 其余 A1（0）；解析器 A1（0）；ℚ 单变量多项式 A2（规格已检查，0）；命令入口与序列化 A1（0）；命令行程序 A0（0）。
- **0.2 组件**：形式化工具 A0（`open.json` 0，分片门 1 OPEN 延 0.3）；项核心扩展 规范形 A2（规格已检查）/ 其余 A1（0）；整数核 A1（CRT 0.4 升 A2，0）；系数域接口与新域（素域、ℤ、ℤ/n、映射、数域）A2（规格已检查；素域 A3 延 0.3，2 OPEN）；系数环单变量多项式 A2（规格已检查）/ 其余 A1（0）；多元多项式与单项式序 A2（规格已检查；单项式序 A3 延 0.3，1 OPEN）；消元骨架 A1（0）；函数注册表 A1（A3 延 0.3，1 OPEN）；共享结果类型（`Evidence`/`Truth`/`Completeness`）A1（0）；实根与代数数、RealSet 与不等式、函数表达式 A1（ℚ 多项式代数、求导与级数 A0，0）；假设系统 A1（0）。
- **OPEN 合计**：`verification/open.json` 9 项跨 5 个 A3 目标 + `docs/formal-verification.md` 分片门 1 项 = **10 项 OPEN**（照抄基线 krepi 门工具未就位，均承接 0.3）；A4 未闭合。
- **PR 与预算**：累计 **92 / 116**（实例化预算 79.3%，计划变更阈值 174）；核对、打标签、发布与本记录 PR 不计入。

## 发布与之后

- **GitHub Release**：`https://github.com/casxi-lab/kalyx/releases/tag/v0.2.0`（`kalyx 0.2.0`，`2026-12-14T09:43:59Z`）。
- **crates.io**：`kalyx 0.2.0`（`2026-12-14T09:44:26Z`）在 `kalyx@6678fef` 干净分离检出上以 `cargo publish --locked` 发布（无 `--allow-dirty`），248 文件、2,204,107 B（2.10 MiB）、MIT、SHA-256 `b54df6a082cdcbace7116e5b2dcb67b2d08ce68c0f4d20d22b9ca6153b0eaa0c`、`.cargo_vcs_info.json` 记 `6678fef`；使用负责人本机 `cargo login` 凭据，会话未读取凭据内容。
- **标签后首合并**：kalyx#113（`chore/version-0.3.0-dev.1`，版本升至 `0.3.0-dev.1`，非任务）。
- **krepi 与 0.3**：`krepi/0.1/F04/T07` 锁定 `v0.1.0`，`krepi/0.1/F06/T01` 等 `v0.3.0`，按批准告知 krepi；待负责人启动 0.3 滚动实例化。

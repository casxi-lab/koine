---
kind: checkpoint
date: 2026-12-26
tag: kamp@v0.1.0
commit: kamp@8ff7f59
answers: [kamp-20261227T0102Z]
---

# 检查点记录：kamp v0.1.0

- 日期：2026-12-26（America/Los_Angeles；时刻都是 UTC）。由 kamp 的项目会话核对与记录，不是任务，不占活动位；只核对已有收据，不另行运行。依据：0.1 阶段计划的[阶段门](../../../plans/kamp-0.1.md#阶段门)与[版本检查点](../../../plans/kamp-0.1.md#版本检查点)。
- 标签：注释标签 `v0.1.0`，对象 `0fbbb1ffec961c3a8fb345eb184c281c31dc69d5`，指向 kamp main 的合并提交 `8ff7f590698021bc8fbdf77b6a0bbe92210ab449`（kamp#28），2026-12-27T01:02:17Z 推送，从 GitHub 回读一致。不建 GitHub release，不发布到 crates.io。
- 授权：说明的草稿全文 2026-12-27T00:20:42Z 贴给负责人；01:02:01Z 答“文字不改，现在打（推荐）”（没有选：先改文字再打、先不打）。只管这一个标签，不预先授权 0.2。授权不登号，回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261227T0102Z.json`，SHA-256 `0f2f0d60511c73f798008edadf898f0a78c8c23037d71261d34e26122760bed6`。
- 标签说明：入库的草稿 `kamp@8ff7f590:docs/releases/v0.1.0.md`，只填了末尾留空的几处（提交、两次运行、收据的 SHA-256、x86_64 的结果）。说明全文的 SHA-256 为 `feb9794a6ea274fae96426f8f265664462f763f9e5c63fb8746d220f2ac92178`，与 GitHub 上标签对象里的相同；全文由 `git show v0.1.0` 给出，这里不抄。

## 阶段门核对

第 1–6 项逐项的收据在 [`kamp/0.1/E01/T00` 的单份记录](2026-12-26-e01-t00-single.md) D1，这里写打标签时的结论。

| 项 | 结论 |
| --- | --- |
| 1 任务 | 台账快照（`ledger` 分支 `fcc611b47`）里 13 个任务都是 COMPLETE：12 个 PASS，`kamp/0.1/P01/T00` 为 QUALIFIED（计时的自查有 1 行没有过，由负责人放行；也没有盖到 Pi 5、空闲机器上的时间与装饰，见[关闭记录](2026-12-25-p01-t00-close.md)）。门只要求 COMPLETE |
| 2 CI | 标签所在的提交上，`ubuntu-24.04-arm` 的 `cargo xtask check` 通过：运行 52027042852（main 的推送触发），11 步都是 `passed`，收据 SHA-256 `f8aaf55371055b662ad982179c2af75e186769c7af0ca0f4c6f3bc713966b267` |
| 3 用户能力 | 没有给使用者的能力，标签说明 “What works” 的第一句写明。两张离屏图 `plot/bench2d/sample.png` 与 `plot/proto3d/tests/default.png` 在同一次运行里重画，像素与入库的相同 |
| 4 组件证据 | 同一次运行里 `test` 与 `bench-counts` 通过，二维 17 行、三维 44 行与入库的相同；等级见下 |
| 5 跨项目 | 都到了“送达”与“处置”，见单份记录 |
| 6 覆盖 | 每个第三方包有许可与钉版记录，见下“依赖”；八种批体各有一正一负 |
| 7 标签 | 授权之后才打；说明写了 “Device acceptance: waiting (krepi)” 与 “Raspberry Pi 5: not measured”，没有 “verified” |

七项都满足，**0.1 阶段就此关闭**。

## x86_64 手动运行

运行 52027082388（同一个提交，`ubuntu-24.04`，手动触发），结论 failure，收据 SHA-256 `154662440cdd106a92fe5675967dea042a83ba2475eeef565cf44556f846213d`。前八步通过；`bench-counts` 失败，只因二维的 `fast-line` 一张与入库的不同，其余 16 张与三维 44 行相同；`commits`、`workflows` 没有运行。不挡标签（Q-N6），说明里照实写，登记为 WD-66。

## 依赖

锁的 kosmo：`v0.2.0`，`611f5992b2e9629f9796ec74b738554cb7dddada`（子模块 `deps/kosmo` 与 `deps/kosmo.toml` 一致）。没有用 kalyx。工具链 Rust 1.99.0。

| 文件 @ `kamp@8ff7f590` | 条数 |
| --- | --- |
| `plot/Cargo.lock` | 83，其中第三方 72，本仓库 8，kosmo 3 |
| `plot/allowlist.toml` | 72，与第三方的逐条相等；另列两份随 kosmo 编进程序的字体，不计入 |
| `xtask/Cargo.lock` | 24，其中第三方 23 |
| `xtask/allowlist.toml` | 23，与第三方的逐条相等 |
| `cases/requirements.txt`、`cases/allowlist.toml` | 各 1，同一个 Python 包，只有算例的参照脚本用；许可写在后者 |

## 组件等级

等级的定义见交付计划的[验证分级](../../../plans/kamp.md#验证分级)；各组件的等级与测法登在 `kamp@8ff7f590:docs/testing.md`。在用的都是 A0，没有 A1，与标签说明相同：

- 二维原型 `kamp-proto2d`、三维原型 `kamp-proto3d`：A0
- 测量程序 `kamp-bench2d`、`kamp-bench3d`：A0；时间只记录，不比较
- 检查 `xtask`：A0
- `plot/bench2d/`、`plot/bench3d/` 的脚本：A0；`second.py` 不在检查里跑
- 需求页的核对脚本 `docs/requirements/checks/` 与算例的参照脚本 `cases/reference.py`：A0
- `kamp-spec`、`kamp-data`、`kamp-render2d`、`kamp-render3d`：还没有代码，标签说明不列等级；计划的等级是：读写格式、状态机与判定画什么、连不连线的部分 A1，其余画法 A0

## PR 数

计入预算的 27 个，上限 29，止损线 43：kamp 仓库 24 个（上限 26），koine 3 个（koine#1666、koine#1676、koine#1879，上限 3）。kamp#1、kamp#2 不属于任务，kamp#22、kamp#23 没有合并、由 kamp#26、kamp#27 代替，都不计。

## 没有了结的跨项目期限

都由 kamp 的项目会话跟。表里是单份记录 D6 逐件核过、还没有了结的；前三件的解除条件见[计划变更记录](2026-12-26-gate-deadlines-plan-change.md)，后两行的编号在目标全集的[跨项目条目](../../../plans/kamp-target-scope.md#跨项目条目)。

| 件 | 登记 | 最晚 |
| --- | --- | --- |
| 正式的分界 ADR 合入 | WD-63，延后 | kalyx 0.7 实例化之前；要走 kosmo 主机版本的近路，则在 krepi 0.2 实例化之前 |
| kosmo 坐标平面的两条必需项 | WD-64，延后 | kosmo 带坐标平面的那一版实例化时 |
| 数据应用与金融各归哪个组件 | WD-65，延后 | kalyx 0.6 实例化之前问；金融在 kalyx 0.7 实例化之前，两样在 kosmo 结构化数学版实例化之前 |
| 采样用例的 66 条期望 | WD-58 | kalyx 0.7 实例化之前 |
| 拟合图与值表归谁；实时曲线与采样序列 | data-1 第二、三件（前者即 Q-C10） | 前者同 WD-65；后者在 krepi 0.9 之前 |
| 修订版标签的文法 | koine-1 | 给交出的标签补修订版之前 |

另有一件带期限的写在 WD-27：kosmo 的模板面板里要不要列 kamp 的条目，在 kosmo 带坐标平面的那一版实例化之前由负责人定，也由项目会话跟。

## 之后

- 还等负责人的：Pi 5 首测的板与时间（OD-W05），不进门。
- 开着的发现（含 WD-66）留在台账，由 0.2 的实例化逐条看归谁。
- 0.2 的触发没有到就不开新版，那段时间只跟进上游标签、回答来问（[标签与滚动实例化](../../../plans/kamp.md#标签与滚动实例化)）。标签之后 kamp 仓库的第一个合并，把版本号改为下一检查点的。
- 随本记录：状态页“版本检查点”一行；`extractor-warnings.tsv` 加一行，因为 CI 不克隆私有的 kamp 仓库，读不到本记录的 `commit`（DD-578）。

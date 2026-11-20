---
kind: maintenance
date: 2026-10-09
---

# 2026-10-09：casxi-build 系统整理

- 日期/时区：2026-10-09（America/Los_Angeles）。
- 范围：整理开始时全部 34 个文件，含 32 个 Markdown、提交钩子及忽略规则；保留已有未提交需求与规划。
- 工作状态：COMPLETE；验证结果：PASS（本仓文档整理与一致性）。
- 源基线：build `docs/component-repository-standards` / `d4b2480` 加工作树内容；system 实现未修改，未运行新固件/硬件验收，未同步 Linear。
- 原始快照及 SHA256 清单：本机 `/private/tmp/casxi-build-reorg-20261009-f0gjir0d/`，含 `original/`、`manifest.json`、原 Git 差异和状态；只是本次恢复副本，不替代版本库备份。

## 逐文件处置

| 原文件 | 归属 | 核对与整理 |
| --- | --- | --- |
| `.githooks/commit-msg` | 原路径 | 逐行核对；规则与内容保持，未修改钩子 |
| `.gitignore` | 原路径 | 保留原忽略项，加入本仓 Python 环境/缓存忽略 |
| `AGENTS.md` | 原路径 | 收敛为执行约束与权威入口，移出硬件成绩/重复计划 |
| `CONTRIBUTING.md` | 原路径 | 保留组件语言/Git 规则，增加信息归属与文档校验入口 |
| `README.md` | 原路径 | 重建导航与目录职责，不再维护当前测试细节 |
| `docs/application-platform.md` | docs/architecture/application-platform.md；runtime-integration.md | 保留 App/Job/文档/ABI；运行时专节迁出，删除重复范围/排期 |
| `docs/architecture.md` | docs/architecture/overview.md | 修正硬件/模拟描述，集中专题导航 |
| `docs/cas-system-codesign.md` | docs/architecture/cas-system-codesign.md | 保留所有性能/汇编契约，删除重复任务排期列/表 |
| `docs/decisions/0001-multi-repository.md` | 原路径 | 核对原决定，修复移动后的引用 |
| `docs/decisions/0002-casxi-name.md` | 原路径 | 保留名称/标志决定，核对引用 |
| `docs/decisions/0003-extensible-application-platform.md` | 原路径 | 标明旧板型/单核阶段/旧编号的替代关系，原决定按历史保留 |
| `docs/decisions/0004-raspberry-pi-5-platform.md` | 原路径；architecture/hardware-platform.md；history/system/pi5.md | 平台选择、技术契约、硬件历史三类内容拆开 |
| `docs/decisions/0005-rust-microkernel.md` | 原路径 | 保留机制决定，移除过期 NOT RUN/实施排期 |
| `docs/decisions/0006-required-multicore-parallelism.md` | 原路径；architecture/multicore.md；plans/system.md | 保留必需目标决定；约束/测量迁专题，旧分散门完整映射 M08 |
| `docs/decisions/0007-userspace-standard-libraries.md` | 原路径 | 保留完整标准库/环境决定；旧 M05–M07 分工改为计划入口 |
| `docs/interfaces.md` | docs/architecture/interfaces.md | 保留 IF-01–22，重排责任入口，修正硬件/Lean/ABI 未决项 |
| `docs/linear.md` | docs/governance/linear.md | 规则与日期/实体状态拆开，不维护另一份工程进度 |
| `docs/microkernel-architecture.md` | docs/architecture/microkernel.md | 保留机制/恢复/验证契约，跨核细节引用专题，去除失效状态句 |
| `docs/product-goals.md` | docs/product/capabilities.md | 保留 CAP-01–23 和原官方来源；技术/排期重复移出 |
| `docs/repository-map.md` | docs/governance/repositories.md | 保留独立仓库/测试责任和新仓规则，更新引用与范围 |
| `archive/docs/research/embassy-runtime.md` | 原路径 | 保留有日期的候选研究与采用边界，修复引用 |
| `docs/roadmap.md` | plans/roadmap.md | 仅保留跨项目交付与能力映射，移除重复 System 排期 |
| `docs/standard-library-support.md` | docs/architecture/standard-library-support.md | 完整要求/候选保留；SL 计划统一迁入 Task，Lean 流程引用运行时专题 |
| `docs/submodules.md` | docs/governance/submodules.md | 保留固定提交、单向依赖、锁文件与联合复现规则 |
| `docs/system-implementation-plan.md` | plans/system.md；docs/architecture/runtime-integration.md | 统一里程碑/Task/依赖，设计正文迁专题，已结案基础验收契约归历史，当前成绩归项目页 |
| `progress/CONTRIBUTING.md` | docs/governance/tracking.md | 合并统一 Project/Milestone/Task、状态、证据和更新规则 |
| `progress/README.md` | 原路径 | 只汇总 Project 与 R 阶段，系统明细引用项目页 |
| `progress/WORKSPACE.md` | 原路径 | 只记录本地 checkout/分支和续作入口 |
| `progress/linear.md` | 原路径；progress/history/linear.md | 实体 ID/最后回读/待同步与完整旧收据分开 |
| `progress/milestones/M00-planning.md` | progress/history/roadmap/R00-planning.md | 保留正文，仅调整标题层级、链接与历史边界说明 |
| `progress/milestones/M01-system.md` | progress/history/roadmap/R01-system-foundation.md | 保留正文，调整标题层级/链接，旧 M01-01/02 与失败记录不重写 |
| `progress/projects/system.md` | 原路径；progress/history/system/ | 当前状态与完整历史分开；旧通过/失败/限制保留 |
| `templates/integration-record.md` | 原路径 | 补任务映射、QEMU/真机/并行/兼容与运行时分项 |
| `templates/step-record.md` | 原路径 | 统一 Task ID、版本/dirty、分层验证和项目状态更新 |

## 一致性检查

| 检查 | 结果 | 已核对的范围 |
| --- | --- | --- |
| 导航与格式 | PASS | 43 个 Markdown、288 个本地链接、10 个锚点；全部从 README 链接可达，每文件一个主标题，围栏/表格/空白一致 |
| 编号与状态 | PASS | CAP-01–23、IF-01–22、ADR-0001–0007 保留；15 个 System Milestone、61 个 Task 定义唯一，状态引用可解析 |
| 验收依赖 | PASS | 包括 Milestone 聚合关闭在内无依赖环；已完成项的前置状态一致，旧编号在当前架构/规则中已清理 |
| 历史保留 | PASS | 四组 System 核心历史、M02/M03 原验收契约、两份早期路线图记录和全部 Linear 旧收据完整保留；比较时仅归一标题层级和链接目的地 |
| 身份与产物 | PASS | 原有 91 个长提交/制品标识、10 个 UUID、71 个产物路径全部保留；最新系统与有限真机收据的身份/范围另与原始 JSON 核对 |
| 校验工具反例 | PASS | 本仓 `.venv` 中正常检查通过；临时副本的断链、缺锚点、未知任务、依赖环、过早结案、重复任务六类错误全部被拒绝 |
| Git 与实现边界 | PASS | `git diff --check` 通过；提交钩子 SHA256 与整理前一致且仍可执行；未修改 system 实现或其已有工作树文档 |

可复现入口为 `.venv/bin/python scripts/check-docs.py`。本地快照中另有 `final-validation.json`，保存本次计数与保留检查摘要。新增目录承接实际迁入内容，没有为未开始任务预建空记录；未建立组件仓库或远程实体。

本次仅验证文档与组织结构，没有重跑固件、QEMU 或实机测试。已有 PASS、QUALIFIED、FAILED 与 NOT RUN 均保持原证据范围；Linear 的新编号/范围及较新工程进展已登记为待同步。

同日后续已按用户授权提交整理并完成 Linear 管理摘要同步，见 [同步收据](../linear.md) 与 [当前登记](../../linear.md)；本条保留整理结束时的检查结果。

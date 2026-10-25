# 共享线程组进展检查点与 main 集成

2026-10-25，用户要求在下一次提交后发起 PR，将目前进展合入 main 再继续。最新来源审查记录已提交为 `97b11ac8722cadbdb6290dc8db53ef2ae52e293f`，保留两个正控失败、38 项逻辑反控及两项 helper 未运行，以及合成局部位置修复尚未执行的边界，见[来源审查记录](2026-10-22-function-item-semantic-proofs.md#捕获来源审查正控的合成局部位置拒绝)。本次集成为进展检查点，M08、完整 required／feature、15 项父义务及六个激活子依赖继续开放。

## 实现合并

[system PR #3](https://github.com/erthoaers/casxi-system/pull/3) 使用 merge commit 合入，候选为 `a1d2fb25c5479845ebb4278a633be6d6e5be07c2`，review base 为 `75dd5e11f82a89ba935534de4648a03dbfad9b9e`。远端 main 已实际回读为 `70a8db653ec25a17da65385dc1b98294b05f73da`；合并树与候选树均为 `6e85d119b63c1a4d8404a76b8277cf6f7c50209a`，未产生额外实现改动。PR 包含当前分支继承的运行时审计进展与共享组功能、激活修复及证明工具工作，未将生态审计或内核形式化标为完成。

## 合并检查及限制

| 检查 | 实际结果与边界 |
| --- | --- |
| 新格式／Rust library／主机 clippy | PASS；Rust 为 1,064 passed、6 既有 ignored |
| 完整 Python discovery | 2,477 项检查；4 个 failure 事件、85 个 error 事件，整套 FAILED，不据此倒推出精确通过项数 |
| Python 错误分类 | 84 个 error 来自本工作树未准备的审计缓存／镜像输入；另一个为已知 activate 范围失配。三个 failure 事件也因缺少 Data-Compare 审计缓存而未到达预期负控；其余一个为进程夹具启动时序失败 |
| 时序项单独复验 | 原源码、原阈值不改，精确单项实际 exit 0；不改写原完整套件失败 |
| 历史 QEMU 适用范围 | 保留 52 次既有启动和 40 项聚焦激活回归。生产 Rust、构建配置和并行测试入口保持相同；五组 QEMU 的 821 项来源及 13 项 validator 重新比较，差异仅为后续修复的两个形式化验证脚本。原收据不改写，不能称为本次 HEAD 的新完整矩阵 |
| required 元数据 | 在独立固定候选、真实 review base 上 PASS，仍为 METADATA_ONLY |
| 完整 required 重跑 | 本记录时仍 RUNNING；wait-core 已完成实际抽取、Lean 编译、公理及来源稳定性检查，后续目标正在运行，尚无完整 required 通过结论 |
| feature 门 | check 已因 `Ambiguous or changed proven signature: pub fn activate(` 拒绝；该兼容迁移继续开放，run 的终态另记 |

首次隔离检查因新建 `.venv` 链接被源码清单拒绝；已保留四份原始拒绝输出，只将本轮创建的链接替换为独立 Python 环境后重跑，没有修改封存工具或验证策略。完整 required 使用同一已封存安装，在独立 detached 候选 `shared-group-main-check` 运行；两个主题工作树和旧证明证据保留。此处运行中的状态是提交时观察，不预告后续成功。

主机证据在 system 的 `artifacts/main-checkpoint/20261025-01/host/`；逐命令保留 argv、PID、实际退出码、原始 stdout／stderr 及摘要。其父目录的限定根复核 `host-and-runtime-review.json` 为 `b11c3e4511d21ed1eab4b3c2f880f5003410a14ec763feeb187d3ee5f132c252`。同一父目录的 `system-merge-readback.json` 为 `affb1060776edb97759ab986edabc0dbf440493a10c6fa0ead4ab7f8362743d5`，运行中 required 快照 `required-status-at-system-merge.json` 为 `0e2e8642ca76dd13251e49206fb1c2e5d09dc6200cc6d1900c48208e760cfac6`。完整正式门的实际日志位于独立工作树 `artifacts/main-checkpoint/20261025-02/formal/`；初次环境拒绝在其 `20261025-01/formal/`。这些状态分别记录，不把文档检查、局部证明或一次成功复验提升为完整验收。

## 协调仓集成

协调记录通过 [build PR #49](https://github.com/erthoaers/casxi-build/pull/49) 送审。准备提交 `239096751478a0defabcae6b4196031d043794c8` 吸收 main `0235445b279735dd7e14ecc7da3b963dba33c547` 的既有 CAS 文档进展；110 个 main 独有改动文件和 34 个主题独有改动文件逐 blob 比较保持一致。共同改动仅 AGENTS、System 计划和 WORKSPACE：保留当前内核按功能推进的用户决定，同时保留 main 的 CAS／数学文档规范和工作区条目。

集成准备后的文档检查为 347 份 Markdown、2,525 条链接、568 个锚点 PASS；加入本记录后的最终检查为 348 份 Markdown、2,527 条链接、569 个锚点 PASS，空白检查通过。build 的最终合并身份以 PR 和远端回读收据为准。M07/T00、M14/T00 继续并行且未完成；没有硬件、镜像发布、Linear 或新性能验收。

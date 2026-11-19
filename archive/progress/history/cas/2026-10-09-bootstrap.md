# 2026-10-09：CAS 主机基础建仓与验收

- 日期/时区：2026-10-09（America/Los_Angeles）。
- Task：`cas/M00/T00`–`cas/M00/T04`；范围按 [CAS 计划](../../../plans/archive/cas.md)，当前状态见 [CAS 项目](../../archive/cas.md)。
- 实现仓库：`/Users/erthoaers/Documents/Calculator/casxi-cas`，新建独立 `main`；初始提交 `455ee2372d04468bd258598b5bdbe5f72492f0de`，提交后工作区干净。
- 此次交付：普通 Rust std 库/CLI，精确数值/语法、Q[x] 展开与求导、错误/协作控制、固定负载及验证脚本；源码、测试、夹具及日志均留在 CAS 仓库。

## 源码与验证身份

验证在初始提交前执行，原始收据如实记录 unborn/未跟踪状态。暂存后逐文件核对 24 个文件与验证清单完全一致，再创建初始提交；未把未提交来源伪记为已提交测试。

| 证据 | 路径或摘要 |
| --- | --- |
| 原始收据 | `casxi-cas/artifacts/validation/20261009T081544.313298Z/summary.json` |
| 收据 SHA256 | `7c5cd6cca39c31aea437706c808448752ecb825d2e22dc26c54e5bb37e06ecc5` |
| 源文件清单 SHA256 | `f97c63edc741834cd0847074576edc3543ecde6dd55cd0d62b541349d2e9e80c` |
| 暂存源码/技术文档核对 | `casxi-cas/artifacts/bootstrap-checks.json`；24 个文件对应，11 个本地文档链接通过，英文文档检查通过 |
| 工具链 | rustc 1.99.0 / Cargo 1.99.0；aarch64-apple-darwin 主机，具体平台与 LLVM 信息见收据 |
| 依赖 | num-bigint 0.4.8、num-rational 0.4.2、num-traits 0.2.19；num-integer 0.1.47、autocfg 1.5.1，Cargo.lock 固定 |

## 实际检查

| 检查 | 结果 | 验证范围 |
| --- | --- | --- |
| 格式与静态检查 | PASS | `cargo fmt --all -- --check`；`cargo clippy --locked --all-targets -- -D warnings` |
| Debug 数学/接口 | PASS | `cargo test --locked`：18 项集成测试和 1 项 doctest |
| Release 数学/接口 | PASS | `cargo test --locked --release`：同组 18 项集成测试和 1 项 doctest |
| 独立数学依据 | PASS | 5,040 组小有理数操作对照整数/GCD 参考；225 组二项式展开及其导数对照；11 组固定答案 |
| 输入与资源 | PASS | 1,000 组确定性随机输入、4,000 项平坦加法、20,000 层恶意括号拒绝、深度硬上限；输入/节点/位数/次数/项数/工作量/指数、已取消标志与过期截止 |
| CLI | PASS | eval/expand/diff 实际进程结果；错误/用法状态码、stdout/stderr 分离、帮助与版本 |
| 初始主机基准 | PASS | `cargo bench --locked --bench workloads`；11 组，每组先核对答案后重复 100 次，测 parse+compute+format 和工作单位 |
| 提交与钩子 | PASS | 本地 `core.hooksPath=.githooks`；合法/非法/72 与 73 字符边界；暂存空白检查通过，初始提交钩子实际执行 |
| Casxi EL0 / QEMU / Pi 5 | NOT RUN | 本次不交叉编译或接入系统，不扩大 System 的已有通过范围 |
| 并行 / 汇编收益 / 峰值内存 / 取消延迟上界 | NOT RUN | 仅建立可移植主机实现和初始计时，不把协作检查或基础微样例等同于上述验收 |

主机基准只提供初始同机参考，未测 CPU 频率/温度或统计充分的尾延迟，不宣称加速倍数。跨线程取消测试验证 token 共享及后续检查点，不是运算中断的最坏时延测试。API 是实验 Rust 接口，没有稳定 IPC、序列化或 C ABI。

协调文档检查 PASS：`python3 scripts/check-docs.py` 验证 46 个 Markdown、314 个本地链接、10 个锚点及既有 System 编号/依赖，`git diff --check` 通过。现有脚本的任务检查范围是 System；本次另行核对 CAS 的 2 个 Milestone、8 个 Task 和 7 行当前状态，定义唯一、无依赖环、已完成项前置均完成，结果保存在 `casxi-cas/artifacts/coordination-checks.json`。

## 初次失败与修正

首次受限环境的 Cargo 下载因无法解析 crates.io 失败；获得依赖下载执行权限后正常获取并锁定五个依赖，最终验证以离线方式执行。首次 Clippy 因可合并条件分支失败，修正后格式/Clippy 及完整 debug/release 验证通过。失败尝试不作为最终源码验证记录。

## 剩余范围

R02 保持进行中：代表规模分布、分配/工作集和取消阶段画像、热点排序与优化阈值归 cas/M01。数学能力限制在实现仓库文档明确；设备/系统接入、并行与汇编采用各自阶段验收。build 仅更新协调记录并保留原有文档重排改动，未提交其他任务的协调改动；本轮没有新建远程、发布、同步 Linear、访问串口或写卡。

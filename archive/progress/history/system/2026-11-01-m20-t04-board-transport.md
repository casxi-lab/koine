本批未勾选（第 1 次）

# 2026-11-01：system/M20/T04 批 1，板级串口传输与 Pi 5 启动、bundle、SMP 准入检查

- 日期/时区：2026-11-01（America/Los_Angeles）。
- Task：`system/M20/T04`，判据、分母与批次划分见[开工记录](2026-11-01-m20-t04-start.md)。
- 工作状态：IN PROGRESS。验证结果：NOT RUN。D2 要求实机双跑，本批只完成离线部分，没有勾选任何判据；实机双跑在批 2。
- 仓库/提交：casxi-system `work/m20-t04-board-transport`，从 `main@bcdc1ac` 派生，13 个提交，head `c00565e`，PR #53 按授权在检查通过后由代理合入 `main@46c5a7cb83c3aa783c8d93bccb51045923ea42bd`；casxi-build `docs/system-m20-t04-pr1`。
- 开工前分支：开工记录按 DS-17 把它作为候选输入接受。前 9 个提交是开工前完成的；本批在开工记录写成后修正了对抗性评审的 19 条意见（提交 `acb0833`、`59c5aed`、`ccdcee5`、`c00565e`），并重做下列核查。

## 内容

- 传输层：
  - 串口采集改为检查 `Guest`，即 QEMU 子进程或板卡，而不是 `Child`。
  - tty 采集遵循 `KernelSerial` 的板级规则：输出上限、故障尾、读到守卫错误时立即报告（`boundary`、`checked_read`）、日志写失败即结束会话、清理失败替换打开错误、建议锁。
  - QEMU 采集的行为不变。
- `pi5_boot.rs`：启动转录检查、四个 RP1 校验与 SMP 准入。
- `pi5_bundle.rs`：bundle 复检、制品检查与 SMP 指令审计。
- 测试与文档：`physical-entry.md`、`testing.md` 及迁移映射中的计划去向。
- 本批修复的共享代码，均为移植所需的缺陷：
  - `smp.rs` 的 `fields`：原实现对空计数器会 panic，并且非 ASCII 文字与 Python 不一致。`kernel/parallel` 的回执因此记录新的校验器摘要。
  - `kernel_elf::check` 的读取上限改为 64 MiB 加 1 字节，与 `check-elf.py` 一致。
  - `rp1_service::irq_progress` 改用 `checked_read`。

## 核查（全部为主机或离线证据，不是实机结果）

- 离线对照，在 head `c00565e` 上运行：Rust 与 main 上的 Python 输入相同，逐项比较 id、输入摘要、带键序的值或逐字节相同的错误消息。

  | 家族 | 项 | 均通过 | 均报错 | 不一致 | 允许的偏差 |
  | --- | ---: | ---: | ---: | ---: | ---: |
  | 启动转录 | 188 | 162 | 26 | 0 | 0 |
  | 启动变异 | 77 | 23 | 51 | 0 | 3 |
  | RP1、cache、direct、RAM 校验 | 224 | 197 | 27 | 0 | 0 |
  | SMP 准入与快照 | 15 | 13 | 2 | 0 | 0 |
  | RP1 服务窗口 | 91 | 88 | 3 | 0 | 0 |
  | 制品检查 | 76 | 55 | 21 | 0 | 0 |
  | SMP 指令回执 | 3 | 3 | 0 | 0 | 0 |
  | bundle | 59 | 44 | 15 | 0 | 0 |
  | bundle 变异 | 58 | 4 | 54 | 0 | 0 |

  - 3 项允许的偏差是 128 位以上的整数与垂直制表符两条规则，Rust 消息由测试固定。
  - SMP 的 2 项报错（两侧都是 `Malformed SMP record`）来自 `20261013T043543Z-3ea37681`：这次捕获早于 `console_polls` 字段，CPU 记录只有 17 个字段。
- 串口孪生：main 上的 Python `SerialTests` 11/11 通过，同一任务中 head 上的 Rust 板级串口测试 17/17、`tty::tests` 9/9 通过。
- QEMU 回归：使用串口传输与周期会话的 13 个 QEMU 套件，在 main checkout 上以相同镜像分别跑 main 与 head，head 上全部通过。差异只有两类：`cycles.rs`、`probe.rs`、`qemu.rs` 的工具源摘要；两次 main 运行之间同样变化的 31 个字段。`platform/kernel-serial` 的 `transmitted[].at` 改为已入库 Python 收据的 `Z` 形式。
  - 第二次 main 运行中 `services/persistent` 遇到 DS-16 的 panic，因此该套件改与第一次 main 运行比较，0 处差异。
  - main 原有的集成 SMP 镜像已过期，比较前用 `scripts/build-smp-kernel.sh` 重建。
- 受摘要绑定的 `recovery.rs`、`persistent.rs`、`threads.rs`、`parallel.rs` 与 main 一致；没有清单或记录绑定任何改动文件。
- 合并门：在 main checkout 上对 `c00565e` 运行。`cargo xtask check --skip-python` 的 10 个步骤全部为 0，收据 `artifacts/validation/20261101T132050Z/summary.json`（head `c00565e`，dirty false）；完整 Python 主机测试 2,299 项，只余既有的 `test_feature_gate` 错误。

## 与 Python 的成文差异（各有测试固定）

- 启动记录：
  - 128 位以上的整数文字被拒绝。
  - 含垂直制表符的记录在解析字段前被拒绝；direct、RAM、cache 记录把它留在值中，由各自的检查拒绝。
  - 共享记录解析器用单引号写 token 与字段名。
- bundle：`bundle.json` 由记录加载器解码，Python 能解码的少数情形会被拒绝，包括字节序标记、`NaN`、代理项、重复键和超过 64 层的嵌套。类型不符的成员以检查自身的消息失败。
- 板级传输：
  - 另取建议锁：Darwin 下非 root 用户可以重新打开 `TIOCEXCL` 下的 pty 从端。
  - 挂断后读取会阻塞时，会话以 `serial device closed` 结束。

## 未做

- 实机双跑：SMP 用 `fabb8b6d`，channel 与 rp1-service 用 `153c1372`；以及板级套件与抓取工具，均在批 2。D2、D3、D4 未勾选。

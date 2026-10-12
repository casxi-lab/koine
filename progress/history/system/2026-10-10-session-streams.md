# EL0 会话标准流软件验收

日期：2026-10-10（America/Los_Angeles）。任务 `system/M06/T02`，继续既定 T00→T01→T02→T03→T04→T05 顺序。

System 分支 `feat/platform-services`，提交 `c3488bfce9f10e18b193d44483c437cecb9a7d23`；561 个提交源文件与验收哈希逐项核对。未合并或推送。实现与英文文档在 system `src/services/streams`、`src/root/streams`、`src/root/platform/streams.rs`、`src/root/platform/stream_actor.rs`、`src/user/services/provisioning.rs` 与 `docs/session-streams.md`。

## 实现范围

- 独立 EL0 服务、监督者和应用进程通过真实 IPC 及不同 badge 交互；stdin/stdout/stderr 各有独立 64 字节队列，短读写、EOF、背压、取消与关闭都有明确结果。
- 输入请求使用不复用 ticket 和保留结果，截止先于边界处新输入结算；应用实际进入原生通知等待，监督者可同时调用服务。输出空间与输入就绪使用合并通知，唤醒后重查状态。
- 实际原生单调时钟及带溢出检查的截止转换；无挂钟时明确 ClockUnavailable，无可信熵时明确 EntropyUnavailable，不以计时器伪造随机成功。
- 受信控制器仅通过 CONTROL Thread 权限向子进程配置 SEND/WAIT/SIGNAL；捕获进程、命名空间和所有者代次，授予的权限不带 GRANT。部分准入回滚，监督者故障时停止整个组并排空跨子进程引用。
- 阻塞核算为正常唤醒加终止放弃，不能把强杀时的未完成等待伪记为唤醒。新模拟模式覆盖业务链与输入等待中的监督者故障两种路径。

## 验证与收据

收据：system `artifacts/streams-validation/20261010T115123Z/acceptance.json`；SHA-256 `6f6edf93a3fe4ceeb82ac428239cb5363057d4f8af260a4c357332b5b9e9a4ae`。冻结 ELF、各步日志、runner/auditor 和限定栈复核均留在 system。

| 检查 | 结果 |
| --- | --- |
| Rust 主机、显式固件夹具、Python | 726 / 5 / 479 PASS |
| 格式、主机/用户程序/目标 lint、七种构建 | PASS |
| 完整 QEMU 回归 | 3 次 virt、1 次 physical cache-on、1 次 physical cache-off；各两轮新流服务，10 轮 PASS |
| 流服务累计 | 60 个域创建并回收、420 次业务请求、60 个应用命令、50 次观察到的原生等待、20 次预期挂钟/熵失败 |
| 原生核算 | 31,880 次 SVC；3,790 次借预算全部归还；4,170 次阻塞 = 4,140 次唤醒 + 30 次终止放弃 |
| 新完整 pseudo-TTY 链 | cache-on/off 各两轮，包含监督/文件/流服务，独占串口及属性恢复 PASS |
| 新 Pi 5 运行 | NOT RUN；首次 GPIO 与新平台服务的联合候选已准备，尚未写卡 |

栈审查 QUALIFIED、最坏界 NOT_PROVEN。Pi 5 启动直接链 55,824/60,304 字节，异常链 6,112/9,920 字节另加 304 字节帧；控制器最大直接链 56,640 字节。EL0 platform 2,800/2,848 字节，files 1,216 字节，streams 304/336 字节，处于 4KiB 用户栈内。原始扫描器报告的 streams `begin_read` 向后分支经精确反汇编确认是进入共享 32 字节入口、恢复后返回的无环路径；原告警与逐地址核对保留。间接调用、递归、IRQ 重叠和切栈仍不属于最坏界证明。

调试阶段一次阻塞/唤醒守恒检查失败保留在 `artifacts/streams-debug/20261010T114528.012260Z/raw.log`；修正终止放弃的计数后重新完成上述整套验证，不覆盖旧失败。

## 上板候选与后续

冻结 GPIO/cache-on 包：system `artifacts/pi5-kernel-boot/20261010T120432Z-774ba820`；manifest SHA-256 `bc25443eddf3adeb5142012478bbd051b9a063f427c7cfa660315af4aae58d0f`，build-id `100bf537fce62f04da6568c0544939749534837d`，ELF SHA-256 `905899e3646e7b0a4f998d295f513b854152d40523137426a9b0331ffddb49b4`，已核对为软件验收的同一 ELF。用户已确认具备 1kΩ 电阻和跳线；接线和运行仍待实际确认。

T02 为 COMPLETE / PASS（适用单核软件范围）。限一个固定会话、一个应用，不是一般应用/Job runtime 或 GUI；无真实熵、不支持持久状态恢复，SMP 和受控物理性能另验。T03 进入实现，先补齐 M04/T06 的 GPIO 实机前置，再验普通驱动 EL0 交接；T04 真实存储/掉电及 T05 更新恢复保持开放，M06 未完成。

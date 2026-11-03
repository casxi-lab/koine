# 共享等待所有者与 T05 单核验收

日期：2026-10-09（America/Los_Angeles）。任务：`system/M05/T05`，对应研究执行切片 1b；实现提交 `4d9ac9f535c0465b21d1a9053061c6151aa95475`。本记录仅覆盖单核软件适用门；任务定义见 [System 计划](../../../plans/archive/system.md)，当前状态见 [System 项目](../../archive/system.md)。

## 实现范围

- `src/waits/` 组合私有通知、IPC 与 join 注册表，保留原生结果/截止语义，共用 `(registry, sequence)` 身份、进程准入/额度和普通/控制容量。完成但未交付的结果继续占用容量；每个观察线程有明确持有引用，死亡后显式放弃。
- 每个线程最多一个未排空的共用等待。跨 call/join 的依赖环被拒绝；通知/receive 没有可知生产者边，不声称任意应用协议无死锁。普通 call/receive 仍受共用容量门约束，服务需要事先取得相应准入；T06 的每主体节点/IPC 专用预留不由本门代替。
- 实验 ABI v0 增加 `WAIT_QUERY` (64)、`WAIT_CANCEL` (65)、`JOIN` (66)。取消/查询要求重新解析 Thread 的 OBSERVE|CONTROL；等待编号本身没有权限，旧编号不能取消其他类型或复用槽中的新等待。JOIN 需要 OBSERVE 和可信根登记的目标。
- `block` 要求旧调度段已结清；`resume` 在改变执行状态前验证调度器可唤醒，再一次性唤醒、排空原生结果和引用。CPU 消耗不由唤醒清零；失败结果不被后来事件覆盖。
- `src/user/waiting/` 通过实际 EL0/SVC 路径运行混合脚本，使用真实页表、guard 栈、ASID 和完整寄存器/TLS/FP 状态。核实独占所有者与所有静态计数器仍为单 CPU；IRQ 不借用该状态，多核仍须同步协议。
- 保持单 Cargo package，新代码按所有者、准入、完成、执行适配器、ABI 和固定脚本分目录；实现仓文档/注释全英文且不含阶段台账。

## 验收

最终收据位于 system `artifacts/shared-wait-validation/20261010T064333Z/acceptance.json`，SHA-256 `110db921dbf113b08e31c66fb1be62a4a2826ba6eba8618e7aa54e1fe3aa568c`。它绑定 438 个已提交源文件、命令、日志哈希、冻结 ELF 与完整 QEMU 输出。原始日志和实现留在 system，不复制到本仓。

| 检查 | 结果与范围 |
| --- | --- |
| Rust 主机 | 620 PASS；包括 16 个等待类型替换组合、16 个共享额度组合、同刻超时/取消、保留结果、控制预留、引用回滚、跨类型依赖环、身份耗尽、线程槽复用和结算前拒绝唤醒 |
| 固件夹具 | 5 个显式本地 FDT 测试 PASS，固件/实际 overlay 环境路径在收据中；不是新上板测试 |
| Python | 405 PASS；新增 11 个协议测试拒绝缺字段、重复/额外输出、旧轮次、伪覆盖和资源未回收 |
| 构建/lint | 默认 virt、物理入口 cache-on/off、Pi 5 GPIO cache-on 四种构建和相应 lint、主机 lint、格式 PASS |
| 单核原生模型 | 24,300 条轨迹、194,400 次状态比对 PASS；保持 1a 的独立原生模型范围，不声称证明共用控制器 refinement |
| QEMU virt | Cortex-A76，固定 icount，三次启动，每次两轮完整负载 PASS |
| QEMU 物理入口 | 泛型 virt 的物理计时/入口，缓存 on/off 各一次启动、各两轮 PASS；不是 Pi 5 板级模拟 |
| 文档 | 27 份英文文档、204 个本地文件链接及空白检查 PASS |
| 栈 | 精确 Pi 5 ELF 直接链清单加限定人工复核 QUALIFIED；原清单 REVIEW_REQUIRED，最坏栈界 NOT_PROVEN |

十轮混合负载共 140 个场景，310 对进程/线程创建与回收、550 次系统调用、170 次唤醒、60 次取消结果、40 次超时和实际 deadline IRQ、30 次迟到取消拒绝、40 次死亡观察者放弃、10 次保留控制等待及唤醒。每轮另交错运行通知/IPC/capability/quota/join/budget/scheduler/context/isolation、共享对象回收、新鲜串口挑战和 IRQ 进展。所有页、域、ASID、等待、准入、退出记录、capability 和对象引用归还基线。

14 个 EL0 场景包括通知→call→join 管线与受权关闭、一个线程连续切换四种等待并遭遇迟到取消、四进程混合容量耗尽/控制进展、四类用户生成截止时间、四类死亡观察者、服务退出、目标故障与退出记录关闭。兄弟线程共用额度、线程槽复用和非法调度顺序在主机验证；EL0 仍每进程单线程、固定链接程序。

## 精确制品

| Profile | 冻结 ELF SHA-256 | QEMU 结果入口 |
| --- | --- | --- |
| virt | `ca7d3affb79b3ff47be7010b76d4c4a8c2a81b8a9c721bce47f57b47a0ebe9b9` | `artifacts/qemu-waits/20261010T064507.976296Z-virt/summary.json` |
| physical-cached | `89c2a961a9bae51bc96250aafeb18bd0f62d93aa841315b677f80293ba461f14` | `artifacts/qemu-waits/20261010T064515.199956Z-physical-cached/summary.json` |
| physical-uncached | `7246227ebc2310304fbc789515adac946ba59abfe5fe3c9ac770a3f9b6c679ce` | `artifacts/qemu-waits/20261010T064517.880887Z-physical-uncached/summary.json` |
| Pi 5 GPIO cached | `abc37ca53a8b30a4e5edf7b3bed1ed79e5f4afa0a98457743722c1a939f5b08a` | 仅构建/指令检查/栈复核；实机 NOT RUN |

物理 QEMU runner 在冻结源 ELF 上修改测试入口，执行 ELF 的独立哈希也在收据中；没有将修改后的执行 ELF 混记为源 ELF。冻结镜像位于验收目录；本次未写卡，旧 BAR/SYSINFO 安装和独立 GPIO 包保持各自身份。

## 栈与修正边界

最终直接链清单：启动 53,904 / 58,336 字节（正常/含错误路径），异常入口 6,128 / 9,936；三域替换脚本 25,120 / 29,616，四域容量脚本 24,112 / 28,608。共用控制器在恢复永久根和启动栈后执行；异常仍使用独立域内核栈。大场景构造函数保留独立调用帧，避免四域局部值扩大其他场景的调用链。清单不证明间接调用、递归、IRQ 重叠、栈切换和任意最坏输入的上界。

开发中修正并保留回归的行为包括：关闭权限验证只比较线程池/槽/代次，不把信息查询附带的弱权限算入身份；复用对象槽必须重新获得等待准入；引用排空在所有等待放弃后才回收端点。首次完整开发镜像的软件收据 `artifacts/shared-wait-validation/20261010T063950Z/` 保留，后续仅调整大场景栈帧并重新执行最终验收；早期开发冒烟与编译/夹具失败均不计入上述通过数量。

## 状态与后续

`system/M05/T05` 记为 COMPLETE / PASS，仅限任务定义的单核软件门。M05 整体仍 IN PROGRESS；本次没有完成设备实机、多对象 wait-any、futex/std adapter、IRQ 生产者、Job 范围等待额度、通用装载、SMP/弱内存、同步预算转借或 E01 全部实验。

按已记录顺序，下一执行切片为 `system/M05/T08`：同步服务预算转借与优先级传播，优先验证唯一预算持有者、嵌套/超时/死亡/取消后的结算与原有债务保留。T06 可依赖 T05 独立开展，T07 仍在转授/回滚之后；跨核和真实语言消费者审计保持必需要求。

本次仅本地提交实现与协调记录，未推送、合并、同步 Linear 或操作 SD/串口。旧制品的实机 PASS 不转移到本次镜像。

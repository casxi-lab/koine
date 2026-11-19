# 固定域跨核调度与总预算结算

日期：2026-10-12（America/Los_Angeles）。system 本地提交 `84726cde3e8ba3c7fe2441e3b95abe539afb2666`，分支 `feat/runtime-foundations`。M08/T02 的四个固定 EL0 域分派、迁移和共享账本子范围 PASS；任务保持 IN PROGRESS / QUALIFIED。真实 IPC/取消/唤醒竞争、控制与后台容量、跨核失效回收、Pi 5 四核和实际应用性能仍未验收。未合并、推送或修改 Linear。

## 实现范围

`smp-scheduler-test` 是独立制品配置，继承完整内核的 QEMU 1/2/4 核入口。CPU0 先建立四个独立地址空间和完整上下文，冻结域管理器的创建/修改/销毁接口，再使独占 Controller 失效并发布共享事务访问。

分派在短事务中取得唯一 CPU/线程/代次凭据和父账本额度，带出不含管理器借用的拥有型状态包；真正 EL0 进入、抢占、完整寄存器捕获均在事务之外。返回永久页表及前台栈后才提交 Stopped；同一次事务内结清实际计费后才可重新 Ready。对象池拒绝同一线程双重运行、同一核重复占用和旧回报释放新凭据。主机另测取消保留、非法上下文及准入失败回滚。

固定负载轮流迁移到每个已准入 CPU，实际检查通用寄存器、TLS、全部 FP/SIMD 状态和私有栈。一个父账本统一预留与结算；实际计费包含上下文进入/返回与异常路径，不含初始屏障、空闲和返回后的检查。超支保留债务，超时不会释放凭据或 backing。这是功能性计费验证，不是性能收益或严格最坏耗时证明。

四个域退出后活动线程和未结算额度归零，但域、ASID、页和栈仍固定保留。仅元数据取消的主机通过不代表目标并发取消通过；此阶段不开放动态回收。

## 验证与绑定

聚合 `artifacts/parallel-validation/20261012T084110.141261Z/summary.json`，SHA-256 `b7831be7f16835908678b2511ddbf61cbcd4a80f1908aa0c049fc345217268cd`，completed_checks=PASS，整体 QUALIFIED。相邻 acceptance 核对 862 个提交文件逐字节一致且工作区干净，SHA-256 `005c8a1d6303e624e289ca98dbd54f90beccf08c15f92e98ff606f4d5f58d7dd`。

- Rust 900 PASS / 6 忽略，Python 606 PASS；适用 host/target lint、格式、324 个本地文档链接和空白检查 PASS。
- 33 次 QEMU 启动 PASS：18 次新分派矩阵（1/2/4 核、单/多线程 TCG、各三次），12 次既有启动/失败保留回归，缓存/无缓存/virt 各一次完整 CRT（各两轮）。新矩阵共 144 次跨核迁移、72 次真实定时抢占，后续每核计时/idle 与新鲜 UART 回显通过。
- 新矩阵 `artifacts/qemu-parallel/20261012T082251.723622Z/summary.json`，SHA-256 `38398571bbd5fde8ef61c45c4788ffa1c58201948822442528b7bb4a4e128952`。
- 115 项静态状态、149 个 unsafe/汇编文件、741 处。词法清单仍为 parallel_admission=DENIED；共享准入以固定配置的具体事务/执行契约为界，不由词法覆盖自动授予。
- 限定栈链：新多核次核 7,840/12,048、主入口 56,608/61,056、异常 5,264/9,088 字节；单核缓存主入口 56,016/60,512，Pi 5 56,064/60,560，异常 5,296/9,120；向量另计 304 字节。整体最坏界 NOT_PROVEN。

首次编译遇到私有可见性和四域主机夹具的元数据容量不足，均在限定模块/夹具修正；lint 的条件合并及源绑定启动包过期先修正/重建再复验。保留原失败日志于 `work/scheduler-stage/`。协议校验器也改为明确识别结果中的文本字段，不把 PASS 等文本当数值；负向输入继续拒绝。

## Pi 5 CPU0 回归

六次网络冷启动 PASS：三次 CRT（每次两轮），三次 RP1 GPIO/IRQ、lease 交接、隔离、UART/等待回归。模拟和限定栈复核之后才发布这一精确制品；只验 CPU0，不访问 SD 测试区。

- 包 `artifacts/pi5-kernel-boot/20261012T083329Z-3f593c2a`，bundle SHA-256 `d3b1476ab5befb7812c5bcdb214880e6dd810ce90e6ac8428d1f44252b8a94b1`。
- ELF `84148e6363a95ed84e9a0b16f37b4daf9e7014714cab1b2113235adf2273558a`；镜像 `d58c49f55af86d1dc7711597e2eeb693f4579ea66ba0860abe183b1dcfcb6618`，2,199,560 字节；build-id `0eba78cfe41ac7effd848580a96fe73340761e1c`。
- 矩阵 `artifacts/pi5-parallel-regression/20261012T083331.557707Z/summary.json`，SHA-256 `5a4ab1bf4fb10c7c0a47418c7411091e8865560338375a0913f6230272b8cc68`；每轮源码冻结、TFTP 回读、串口独占/身份和先开采集再上电均通过。
- 最后 session `artifacts/pi5-local-irq-hardware/20261012T083857Z-5ab69496`，结束 OFF 收据 `artifacts/pi5-relay/20261012T084006Z-fe31231b`，状态 COMMAND_SENT，无电气反馈。TFTP 留在该候选。

继续按既定次序接入实际调度通知、IPC/取消竞争与严格父预算，再执行停止→失效确认→引用排空→回收，随后接入 Pi 5 SMC/Aff1 四核。M07 的授权 I/O 和 Rust/C/C++/Go 标准库切片、E07 完整审计及真实 CAS/UI 实验保持原要求。

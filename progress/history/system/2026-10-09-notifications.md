# 通知与可靠等待：软件子范围

日期：2026-10-09（America/Los_Angeles）。对应 `system/M05/T05`，工作状态仍为 IN PROGRESS、总体 QUALIFIED；下列明确软件子范围 PASS，新增实机范围 NOT RUN。

## 实现与语义

- system 提交：`db9e6a64bf533c41c5c09efcfd91f01cbeeaaf51`，`feat(notifications): add authorized events and retained waits`。
- 新增八槽 Notification 对象、独立八槽等待/完成表及 process-local 类型化权限；对象固定绑定一个接收线程并保留其引用，信号使用 capability 固定的非零 64 位 badge，按 OR 合并，不能作为消息计数。
- 实验 ABI v0 增加 SIGNAL=32、WAIT_NOTIFICATION=33、NOTIFICATION_CLOSE=34；检查完整 64 位输入、保留寄存器、权利/类型/namespace 和实际接收线程，错误清零返回载荷。
- 先到信号保留 pending bits，先到等待保留完成记录；完成后再来的信号留给下一轮。精确截止时间先超时，旧 wait ticket/错误 registry 无法取消后续等待。
- 取消、超时、关闭和接收线程死亡单次完成；信号/完成/清理无需额外分配，完成记录在消费前继续持有槽及引用。capability close/revoke 不撤回已准入等待或已经发布的信号。
- 真实 EL0 控制器在上下文返回、调度计费后登记/唤醒；最早 deadline 约束派发和 idle，唤醒保留已消费额度。IRQ/fatal 不借用注册表；仍为独占单 CPU 实现。
- IPC 与通知共享标量脚本夹具，仍保持一个 Cargo package；功能和测试分别位于 `src/objects/notifications*`、`src/notifications/`、`src/capabilities/notifications.rs`、`src/abi/notification*`、`src/user/notifying/`。
- 技术接口与复现入口为 system `docs/notifications.md`。实现仓库仅维护英文技术文档，本记录留在 build。

## 软件验证

| 验证 | 结果与范围 |
| --- | --- |
| Rust 主机 | 561 PASS；通知新增 29 项，包含原生引用/代次/容量、完成顺序、信号位、权限、撤权和拒绝原子性 |
| 显式本地固件夹具 | 5 PASS，使用锁定 source DTB 和已生成 overlay；首次调用因缺少两个必需环境变量失败，补齐输入后重跑通过，失败输出保留 |
| Python | 380 PASS，包含新增 9 项通知协议测试；拒绝缺字段、重复字段、错误覆盖量、回放周期、资源漂移与源码身份遗漏。其他已有探针制品仍按各自身份检查，不声称全部重建 |
| 构建 | 默认 virt、通用物理入口 cache-on/cache-off、Pi 5 cache-on/RP1 GPIO 共四种配置 PASS；Pi 5 构建不构成上板验收 |
| 静态检查 | fmt、主机 Clippy、默认目标 Clippy、Pi 5 GPIO 目标 Clippy、变更文档本地链接及 whitespace PASS |
| QEMU 默认 | 3 次启动，每次 2 个通知循环，共 6 轮 PASS |
| QEMU 物理入口 | 缓存 on/off 各 1 次 EL2→EL1/Non-secure CNTP 启动，每次 2 个通知循环，共 4 轮 PASS |
| 运行负载 | 总共 10 轮、80 个通知场景；每轮 16 对 Process/Thread，全部创建/回收，共 160 对。先运行完整旧 IPC/capability/quota/join/budget/context/isolation，再交错通知、IPC、对象复用、IRQ 与新鲜串口回显 |
| Pi 5 新 ELF 栈清单 | REVIEW_REQUIRED；已生成反汇编/直接链清单。最大列出直接链 53,856 字节，含失败路径 58,288 字节；异常入口分别 6,128/9,936 字节。不是最坏栈界证明，间接调用、循环、栈切换/异常和递归限制保留 |
| 实机 | NOT RUN；本轮没有打开实机串口、写 microSD 或替换冻结启动包 |

每个通知循环由 EL0 比较六个返回寄存器，覆盖等待先到、信号先到、重复/多位合并、精确定时 IRQ、受信取消、关闭、等待者强杀以及类型/namespace/权限拒绝。固定要求为 22 次 syscall（9 signal、11 wait、2 close）、7 次直接拒绝、5 次 wake、2 次立即完成、4 次 signalled、各 1 次 timeout/cancel/peer-close/abandon、13 次正常退出与 3 次强杀；另有必须为正的抢占/计费计数。IRQ 指标与固定 icount 仅证明模拟功能，不是硬件性能结论。

## 精确收据

以下路径均相对 `casxi-system`；原始日志和冻结 ELF 不复制进 build。

- 汇总：`artifacts/notification-validation/20261010T003315Z/acceptance.json`。
- 汇总 SHA-256：`cd5586225c1dc9c028cf551562f8976de1076ccb21fafedab97d6e6ee4d7c315`。
- 默认 QEMU：`artifacts/qemu-notifications/20261010T002812.921298Z-virt/summary.json`。
- 物理/cache-on：`artifacts/qemu-notifications/20261010T003030.437399Z-physical-cached/summary.json`。
- 物理/cache-off：`artifacts/qemu-notifications/20261010T003030.437053Z-physical-uncached/summary.json`。
- 新 Pi 5 ELF：`artifacts/notification-validation/20261010T003315Z/pi5_gpio_cached.elf`；SHA-256 `6e71fdef7ec067fb3a2d35164365fa378fb1f35408e0cd2253e480bc9dc447eb`。仅软件冻结，无新的启动卡包。
- 栈清单：`artifacts/notification-stack-review/inventory.json`，`worst_case_bound=NOT_PROVEN`；重跑前错误文件名调用的失败日志不是一次有效清单检查，最终清单绑定上列 ELF。

汇总内含其余三个冻结 ELF、测试/构建日志和三个 QEMU 收据的 SHA-256。QEMU 验证前后核对源文件、ELF 和原始日志身份；正式统计不包含首次单启动/单循环探索运行。物理入口 runner 使用修改入口地址的专用 fixture ELF，其哈希与未修改输入 ELF 分开保存。

## 保留边界与续作

T05 尚缺用户取消/时间查询、每主体等待配额和控制等待容量、一般等待所有权集成；多对象等待、设备 IRQ 生产者交接、SMP、硬件时序与真实应用负载均无新增验收。关闭/取消 ABI 的权利和服务级作业取消协议不能由受信测试操作代替。后续 T06–T10 的转授、共享缓冲、预算转借、一般装载和设备授权仍按原计划推进。

已装卡及已验收的 BAR/SYSINFO 包仍为 `2272924`；待 GPIO 的冻结包仍为 `55dbb7f`，各自保持原验证范围。新增代码没有继承这些镜像的实机通过。system 用户已有的 `AGENTS.md`、`README.md`、`docs/application-platform.md` 修改按进入本轮时的哈希保持原样且未提交；本轮未写 Linear，build 中并行 CAS 工作亦未纳入提交。

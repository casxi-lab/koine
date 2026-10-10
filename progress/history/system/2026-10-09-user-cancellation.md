# 受权用户取消与精确通知等待

日期：2026-10-09（America/Los_Angeles）。对应 `system/M05/T05` 的通知等待取消子范围；软件 PASS，任务仍 IN PROGRESS / QUALIFIED，新实机范围 NOT RUN。

## 实现边界

- system 提交：`0fbb20c47a78d2987bb0e2a7d83396c8c0ba2723`，`feat(notifications): authorize exact user wait cancellation`；沿用 `feat/user-monotonic-clock`，前置提交为 `eebbeb7`。
- 实验 ABI v0 新增 `NOTIFICATION_WAIT_QUERY=35` 与 `NOTIFICATION_WAIT_CANCEL=36`。查询通过目标 Thread capability 返回保留等待的 registry/sequence 两个全宽标量；取消必须同时匹配目标线程的对象池、槽位、代次和这两个标量，不会作用于同线程后续等待。
- 每次调用重新解析实际调用者命名空间中的 Thread capability，要求 OBSERVE|CONTROL，掩码 3。查询所得标量不是独立权限；关闭或撤销 capability 后取消被拒绝。此组合权限也允许既有线程终止操作，尚无取消专用的衰减授权。
- 查询不消费结果、不推进时间、不预约下一次等待；保留的已完成结果也可被观察。取消只在实际提交 Cancelled 时返回成功。已完成结果拒绝覆盖；事件时新到期的 deadline 或新观察到的 peer 死亡优先完成，并向取消者返回相应状态。
- 取消保留 pending 事件位、等待结果引用和槽位，直到正常交付或放弃；原执行所有者统一结算取消者 CPU 时间并协调唤醒，取消成功不表示等待者已经恢复或资源已经回收。生产者副作用不回滚。
- 查询和取消自身不分配等待槽，满表时仍可处理；这不等于实现每主体等待配额或控制等待预留容量。
- 三个实际 EL0 场景覆盖成功取消、对替代等待使用旧编号、权限拒绝。编号由用户指令从 SVC 返回寄存器取得并保存，控制器不注入。旧取消被拒绝时独立检查替代等待仍阻塞，随后普通 signal 成功唤醒。
- 注册表仍归单核控制器独占；IRQ 不借用其状态，未增加全局可变状态。实现保持单 Cargo package，分别放在 `src/notifications/cancellation.rs`、`src/abi/notification/cancellation.rs` 和 `src/user/notifying/cancellation.rs`，相关测试随模块存放。英文契约见 system 的 `docs/notifications.md`。

## 最终候选验证

| 验证 | 结果 |
| --- | --- |
| Rust 主机 | 584 PASS；新增 13 项测试覆盖 native/ABI 身份、撤权、错误权限/类型/命名空间、非就绪调用者、保留参数、全宽标签、序号耗尽、时钟倒退、满表与精确资源保留 |
| 竞争次序 | signal/cancel/close/death 的全部 24 种串行次序，分别在无 deadline 和同刻到期下测试，共 48 种；验证唯一最终结果，不作为 SMP 并发证明 |
| 固件夹具 | 5 PASS，显式指定锁定 source DTB 与保留 overlay 输入；普通主机 584 项之外执行，总计 589 项 Rust |
| Python | 382 PASS；通知记录版本 3，要求取消查询/请求/提交/陈旧拒绝覆盖量，并检查记录不超过控制台容量 |
| 格式和 lint | fmt、主机/默认目标/Pi 5 GPIO 目标 Clippy、whitespace 通过；26 份 Markdown 的 186 个本地链接及锚点通过 |
| 构建 | virt、通用物理入口 cache-on/cache-off、Pi 5 cache-on/RP1 GPIO 共四种配置通过 |
| QEMU | 默认虚拟计时 3 次启动、物理计时缓存 on/off 各 1 次；每次 2 轮，共 10 轮、110 个通知场景、220 对进程/线程创建回收 |
| 取消覆盖 | 合计 60 次查询、60 次取消请求、30 次用户取消成功、10 次旧编号取消被拒绝；每轮仍覆盖受信取消、关闭/死亡、超时、完整整数/TLS/FP 状态、调度结算及资源回收 |
| 既有回归 | 40 次时间查询、10 次用户计算 deadline 的超时，以及交错的 IPC、capability、额度、join、budget、调度、上下文、隔离、对象终检、IRQ 进展和新鲜回显通过 |
| 栈清单 | REVIEW_REQUIRED，最坏界 NOT_PROVEN；限定直接调用链见下文 |
| 实机 | NOT RUN；没有写卡、开启实机串口或生成新的启动卡冻结包 |

Pi 5 精确 ELF 的启动直接链为 53,888 字节，包含失败路径为 58,320；异常入口为 6,128/9,936 字节。通知控制器入口 `scenarios::run` 的直接链为 19,056/23,552 字节；调度/系统调用控制器在返回永久内核根及启动栈后运行，不能将这条链当作每域 16KiB 异常栈上的调用链。清单仍有间接调用、循环、栈切换和异常叠加限制，列出调用链不是最坏栈界证明。未新增 IRQ 借用路径，也未宣称一般用户程序或 SMP 栈安全已验收。

QEMU 使用 Cortex-A76、单 CPU、固定 icount，分别核对各配置的空闲量恢复；它提供功能证据，不是 Pi 5 板级模型或实机时延数据。首次单次冒烟单独保留，不叠加到上述最终矩阵统计。

## 精确收据

路径相对 `casxi-system`，均保存在 Repository 盘上的组件仓库；build 不复制原始实现、日志或 ELF。

- 最终汇总：`artifacts/user-cancellation-validation/20261010T041319Z/acceptance.json`。
- 汇总 SHA-256：`df2e58b266aca51a1fc59858be75eff50e7c20256ee88199e358c50031b6a99f`。
- 命令、日志和 403 个源文件摘要：同目录 `validation.json`，SHA-256 `d65d6df4b7f3c04d229c3b1196fa5492c882cccca81bccd93c6bfb9515142e6d`；提交后内容逐一匹配。
- 四个 ELF 冻结在同目录；Pi 5 `pi5-gpio-cached.elf` 的 build-id 为 `31ac061a7d9fb15150806576257296fcb43c140c`，SHA-256 `d2db5d8d4d96da2f40e104230a60bb621b212dbc5cb3c0d7e77a57a8d761aa15`。
- 栈清单、通知直接链及完整反汇编：同目录 `stack/inventory.json`、`stack/notification-chains.json`、`stack/disassembly.txt`；文档校验为 `documentation.json`。
- `virt`：`artifacts/qemu-notifications/20261010T041417.634426Z-virt/summary.json`；3 次启动、6 轮。
- `physical-cached`：`artifacts/qemu-notifications/20261010T041423.980913Z-physical-cached/summary.json`；1 次启动、2 轮。
- `physical-uncached`：`artifacts/qemu-notifications/20261010T041426.403391Z-physical-uncached/summary.json`；1 次启动、2 轮。
- 初次冒烟：`artifacts/qemu-notifications/20261010T041026.053909Z-virt/summary.json`；不计入最终 5 次启动。

源文件、命令日志、冻结 ELF、QEMU 输入/实际运行 ELF、原始输出与文档摘要均已独立回读核对。物理入口测试保留入口改写前后的两个 ELF 身份。

## 剩余范围

本次只实现通知等待的受权取消，不等于 IPC/join 的统一取消或整个 CAS Job 停止。T05 仍需每主体等待配额、控制等待容量及跨等待类型的所有权集成；多对象等待、设备 IRQ 生产者交接和 SMP 同步仍未验收。后续转授/回滚、共享缓冲与同步预算转借按既有依赖继续。

已装卡仍是 `2272924` BAR/SYSINFO 包；GPIO 待验冻结包仍为独立的 `55dbb7f`，二者旧验收不自动适用于新代码。本轮无 Linear 写入，未改变并行 CAS 实现或其状态记录。

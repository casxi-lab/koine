# 通知等待配额与控制预留容量

日期：2026-10-09（America/Los_Angeles）。对应 `system/M05/T05` 的通知等待准入子范围；软件 PASS，任务仍 IN PROGRESS / QUALIFIED，新实机范围 NOT RUN。

## 实现边界

- system 提交：`8c145c7e1eb3d147a29a20bacb6f651fe79b1398`，`feat(notifications): enforce wait quotas and control reserves`；沿用 `feat/user-monotonic-clock`，前置为 `0fbb20c`。
- `notifications::Registry<N, Q>` 分别限制等待记录和主体登记数量。受信控制器凭完整原生 Process 权限登记不可变类别与等待上限；主体匹配对象池、进程槽位和代次，实际等待从接收线程推导所属进程，EL0 无法通过 syscall 参数选择类别或计费主体。
- 同一进程的兄弟线程共享上限。Pending 与已完成但未消费的记录都计入额度；正常交付或 abandon 才归还。额度/容量拒绝不消费事件位、不增引用或序号，也不推进注册表时间；标量 ABI 返回 NO_CAPACITY，缺少主体登记返回 PERMISSION_DENIED。
- 普通与控制等待记录、主体登记分别划定范围，均不互相借用。控制主体上限总和不超过保留记录数；普通上限是共享池中的硬性个人上限，不承诺同时可用。普通登记洪泛不能耗尽控制主体登记槽。
- 当前固定诊断配置为 `Registry<3, 4>`：2 个普通等待槽、1 个控制等待槽，3 个普通主体登记槽和 1 个控制主体登记槽。它们是内部验证配置，不冻结为 ABI 常量，也不提供一般应用的最终容量。
- 主体登记保留 Process 的 Wait 资源引用，即使当前没有等待也禁止进程或域被回收。存在任意保留结果时不得释放登记；清理先 drain 等待，再释放登记/权限引用与通知对象，最后销毁域。序号、进程代次、已完成结果与引用均保留既有保护。
- 新状态归同一单核持久注册表独占，IRQ 无新增借用，扫描由 N/Q 上限约束，无堆分配或新 crate。机制、ABI/生命周期测试和四进程集成按功能目录分开；英文技术契约在 system 的 `docs/wait-capacity.md`。

## 最终候选验证

| 验证 | 结果 |
| --- | --- |
| Rust 主机 | 596 PASS；新增 12 项测试，覆盖兄弟线程共享上限、等待完成后仍计费、两类记录与登记隔离、控制上限不超卖、拒绝原子性、权限/对象池/进程代次、死亡清理、引用溢出及域回收门 |
| 固件夹具 | 5 PASS，显式指定锁定 source DTB 与保留 overlay；普通主机之外执行，Rust 总计 601 项 |
| Python | 386 PASS，包含 4 项新增容量协议负例；缺少容量记录、次序错误、旧周期、错误计数、非法字段或未归零结果均拒绝 |
| 格式和 lint | fmt、主机/默认目标/Pi 5 GPIO 目标 Clippy 与 whitespace 通过；27 份 Markdown 的 193 个本地链接/锚点通过 |
| 构建 | virt、通用物理计时 cache-on/cache-off、Pi 5 cache-on/RP1 GPIO 共四种配置通过 |
| QEMU | 默认虚拟计时 3 次启动，物理计时缓存 on/off 各 1 次；每次 2 轮，共 10 轮、120 个通知场景、260 对进程/线程创建回收 |
| 容量覆盖 | 四个实际 EL0 进程：两个普通等待占满普通池，第三个普通等待被拒绝，控制进程仍登记等待并在普通池保持满时被唤醒；随后用户取消两个旧等待并重新使用普通容量。最终矩阵共 10 次普通拒绝、10 次控制登记与 10 次控制唤醒 |
| 既有回归 | 合计 80 次取消查询、80 次取消请求、50 次用户取消成功、10 次旧编号拒绝、40 次时间查询和 10 次用户生成截止时间的超时；完整旧 IPC/权限/额度/join/budget/上下文/隔离、对象终检、IRQ 进展及新鲜回显交错通过 |
| 栈清单 | REVIEW_REQUIRED，最坏界 NOT_PROVEN；限定直接链见下文 |
| 实机 | NOT RUN，没有写卡、打开实机串口或生成新启动卡冻结包 |

控制等待类别和 CPU 优先级独立；四进程容量场景采用相同 CPU 类别以固定初始请求顺序。这里验证等待准入和回收，不单独承诺 GUI、整机控制时延或多核并发性能。当前实际 EL0 域仍每进程单线程，兄弟线程共享配额由 native/ABI 主机测试覆盖，不能记作同地址空间多线程应用已运行。

Pi 5 启动直接链为 53,888/58,320 字节，异常入口为 6,128/9,936 字节；前者每组第二值包含失败路径。通知双进程控制器为 18,512/23,008 字节，四进程容量控制器为 22,400/26,896 字节，均在切回永久内核根和启动栈后运行。间接调用、循环、异常叠加及栈切换仍限制清单结论，不声称证明了最坏栈界。

## 精确收据

以下路径相对 Repository 盘上 `casxi-system`，原始源码、日志与 ELF 不复制到 build。

- 最终汇总：`artifacts/wait-capacity-validation/20261010T043652Z/acceptance.json`，SHA-256 `ae79aee7413efa6a866fb1ca951da6bd7c99e78fb1a4c4bfab73d4615f3e07ab`。
- 构建/测试与 411 个源文件摘要：同目录 `validation.json`，SHA-256 `2c305fdad8287c324a81f24a70b07903bd2cb48a257cc33120637b1560c40000`；提交后内容逐一匹配。
- 四个 ELF 冻结在同目录；Pi 5 `pi5-gpio-cached.elf` 的 build-id 为 `8defae4c3245439ac8d3a0312e26f8b6cca6e83b`，SHA-256 `e1a480b9868e5928cb435633643229ac0e467eeab6f24f1d3e6f4719318fe22d`。
- 栈清单、控制器直接链、反汇编与文档校验：同目录 `stack/inventory.json`、`stack/notification-chains.json`、`stack/disassembly.txt`、`documentation.json`。
- `virt`：`artifacts/qemu-notifications/20261010T043818.803534Z-virt/summary.json`；3 次启动、6 轮。
- `physical-cached`：`artifacts/qemu-notifications/20261010T043825.340682Z-physical-cached/summary.json`；1 次启动、2 轮。
- `physical-uncached`：`artifacts/qemu-notifications/20261010T043827.831055Z-physical-uncached/summary.json`；1 次启动、2 轮。

摘要、原始输出、构建/实际执行 ELF、源文件与测试脚本均已回读核对。QEMU 为 Cortex-A76、单 CPU、固定 icount，只作为功能验证。首次单次冒烟 `artifacts/qemu-notifications/20261010T043253.397193Z-virt/summary.json` 单独保留，不叠加至最终矩阵。编写期间的测试声明拼写、旧构造器参数和新增资源字段适配错误已在编译阶段修正；没有被计入通过结果。

## 剩余范围

当前配额和预留仅覆盖通知注册表。跨 IPC/join/通知的统一等待所有权、取消与准入仍需集成；IPC/权限表的控制预留、转授/撤权回滚按后续任务实现。尚无 Job/父子域累计等待预算、用户态通用准入服务、设备 IRQ 生产者交接或 SMP 同步，本轮不关闭 T05。

已装卡仍为 `2272924` BAR/SYSINFO 包，GPIO 待验冻结包仍为独立 `55dbb7f`；旧硬件结论不继承到新 ELF。本轮无 Linear 写入，未改变并行 CAS 的代码或状态记录。

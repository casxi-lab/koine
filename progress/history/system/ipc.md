# System 历史证据：权限、ABI 与 IPC

归档于 2026-10-09（America/Los_Angeles）。以下保留原日期、编号、检查点措辞及限定结论；“当前”“下一步”均指记录当时。最新状态以 [System 项目](../../projects/system.md) 为准，编号迁移见 [对照表](../../../plans/id-migration.md)。

## M05-E 有界端点消息与回复子项通过

2026-10-08，system 提交 `0456383c0517703fb1f6e1aa341a9446a4a7fcef`，分支 `feat/user-address-spaces`。**M05-E IN PROGRESS，Endpoint capability / 双字 call-receive-reply 子项 PASS，限定单核 QEMU virt/Cortex-A76、固定链接 EL0 负载及受信控制器。** M05-0/A/B/C 的限定完成结论保持；notification、消息权限转授、共享缓冲、预算转借/优先级传播仍未实现，M05、R01 和整个 System Project 均不关闭。

对象池增加8个端点槽，绑定完整服务线程代次并持有强引用。capability 派生节点支持 Thread/Endpoint 类型，SEND/RECEIVE 与原 OBSERVE/CONTROL 复用位1/2，类型错误拒绝；初始授权的 badge 不可由应用伪造或经派生改变。RECEIVE 即使转授也必须由端点绑定的实际线程调用。关闭祖先、跨空间撤销与混合对象引用释放保持事务性；目标代次在引用排空前不能回收。

`src/ipc/` 持久 `Registry<8>` 分别保留8个 call 槽和8个 receive 槽，避免调用排满后服务端无槽接收。消息为复制的两个 `u64`，每线程最多一个未消费操作；完成记录仍占槽并持有端点/参与线程引用，直到 take 或 abandon。FIFO 以不复用的 token 排序，一次性 reply token 绑定精确服务线程和原调用；伪造、重放、超时或销毁后的 token 不能完成新请求。自调用和同步调用依赖环在发布前拒绝。

ABI v0 增加 CALL=16、RECEIVE=17、REPLY=18、ENDPOINT_CLOSE=19。返回经验证保存上下文的 x0–x5，错误清零后五寄存器；接收携带 reply token、badge 与两个消息字，x6以上 GPR/TLS/SIMD 保留。调用者来自真实分派线程，无用户指针或 Rust 布局。现成消息直接返回；待定操作接入 execution 的拥有者等待票据和 scheduler Waiting，先停止/计费活动分派再交付同伴完成，唤醒不刷新消费。服务用自身预算，没有隐式转借或优先级继承；分派之间的完成交付属于控制器开销。

绝对 deadline<=事件时间先于回复/取消/关闭完成，终态不可改写；端点关闭按关闭时间确定结果，晚一次轮询不能把先前 PeerClosed 改为 TimedOut。死亡在恢复永久根后的受信边界观察并排空。已接收消息不因调用者超时而撤回，服务副作用不自动回滚；晚回复拒绝。capability close/revoke 撤去未来权限，已准入操作持有的权限直到完成/取消/端点关闭/死亡才结束。取消目前是受信控制器操作，未提供用户取消 syscall。端点最终回收先要求 Closed+零引用，再释放服务线程 pin。

新的 `:` 诊断运行12种真实EL0场景：先接收/先调用往返、排队/交付后超时、排队/交付后取消、服务退出/故障/强杀、调用者强杀、端点关闭、空接收超时。双字内容与全部六个返回寄存器由用户代码比较；普通定时IRQ跨越忙循环，核对GPR/TLS/SIMD。两种call超时均要求忙服务在调用者精确deadline发生IRQ；故障核对准确PC、读取综合征与FAR=0。`!`继续保留原BRK诊断。

| 验收 | 结果 |
| --- | --- |
| Rust 主机测试 | PASS 399/399；新增73项：对象/端点权限20、IPC24、IPC ABI24、六寄存器提交5 |
| Python 工具与协议 | PASS 229/229；新增13项精确字段/覆盖计数、资源漂移与完整源码清单反例 |
| 格式、host/target Clippy、构建与 ELF 校验 | PASS |
| 同一 ELF 的完整 QEMU | PASS 43/43：foundations5、smoke3、IRQ3、memory5、runtime3、userspace3、context3、scheduler3、budget3、join3、quota3、capabilities3、ipc3 |
| IPC 专项 | PASS 3次启动×2轮；144对进程/线程创建并回收，186次真实请求：call66、receive72、reply42、端点关闭6；42次即时预期拒绝 |
| 完成与生命周期 | 120次完成=72次唤醒+48次立即接收；超时18、取消12、PeerClosed24、abandon6；正常退出108、强杀30、真实故障6；12次精确deadline IRQ，6576次总抢占、6876次分派、154972292 counter ticks |
| 交错回归与资源 | 每轮IPC24对、capability8、额度8、join19、预算12、轮转10、上下文5、隔离24、元数据6，共116对；六轮696对。free_before=free_after=131301376，端点/消息记录/持有引用/权限空间/节点/等待/分配/域/ASID归零，root Process/Thread=1/1 |
| 文档与审查 | 18份英文Markdown、相对链接、空白检查 PASS；独立核心/ABI/控制器/协议审查完成；单Cargo package，新增文件按功能分拆 |

完整收据 `artifacts/ipc-validation/20261009T013804Z/summary.json`，身份审计 `artifacts/ipc-validation/20261009T013804Z/audit.json`；专项 `artifacts/qemu-ipc/20261009T013850.892074Z-44317/summary.json`。ELF SHA256 `76329629e9396353e15beeca3eb7da59900e9ab4db1c6cf36d0610e579e5f5b3`，build-id `62b62929e1bb64ed1459f12874fcdb86a4ca44af`；入口 `0x40200000`，image_end `0x402c8000`，三个装载段，启动栈65536字节。Rust1.99.0（stable）、QEMU11.1.2、仓库venv Python3.14.8。专项157项源码/测试哈希、十三组共935条源码哈希（158个不同文件）逐项匹配当前文件；34条已记录输出哈希与16条输入哈希一致，43次启动ELF/build-id与Cortex-A76一致；六轮原始IPC串口与JSON逐项一致。旧smoke/IRQ/runtime的9份输出仍无已记录哈希，直接核对原始CPU/build-id，不冒充记录哈希。生成物本地保存、Git忽略。

下一步继续 **M05-E notification 与等待集成**，再推进消息 capability 转授及失败回滚、共享缓冲、同步预算转借/优先级传播、reply-receive组合及性能门。每主体保留节点额度、控制表/IPC预留、用户时钟/取消接口、一般服务准入/装载/自动恢复、映射/IRQ/DMA撤权排空未实现。Python、本地形式化编译/运行/检查、Pi5和SMP未验收；固定icount结果不承诺硬件IPC时延。D/F/G、M04/M06/M07仍NOT RUN；本次没有同步Linear、接板或写microSD。

## 历史检查点 M05-E Thread capability 与标量 ABI 子项通过

2026-10-08，system 提交 `c0201b091b815df340282b0a48120ef7d19290f6`，分支 `feat/user-address-spaces`。**M05-E IN PROGRESS，逐进程 Thread capability / 标量 ABI v0 子项 PASS，限定单核 QEMU virt/Cortex-A76、固定链接负载和受信控制器。** M05-0/A/B/C 已完成的限定结论保持；E 的 IPC/共享缓冲/预算转借等仍未实现，M05、R01 和整个 System Project 均不关闭。

`src/capabilities/` 新增持久 `Registry<8, 64>`，每个权限空间绑定完整 Process 身份，用户只持有本空间的非零 `u64` token。token 全局单调、节点槽复用不复用 token；空间凭据另含注册表/槽/代次，耗尽时拒绝而不回绕。初始授权和跨空间直接派生由受信拥有者执行。OBSERVE、CONTROL、GRANT、REVOKE 分离，同空间用户派生只能衰减权限，解析只返回本操作所需的原生权限；调用者不能通过参数选择进程或表。

每个派生节点持有一个 Thread 强引用。`close` 只关闭本地权力；仍有后代时保留不可查找的祖先节点及引用。`revoke` 同步移除全部后代，包括跨空间和关闭祖先路径，保留来源节点；返回移除节点数，含关闭节点。退出/故障/强杀后显式 `close_space`，保留仍有效的向外派生；已死亡调用者在清理前即失去操作权。目标即使已终态仍可查询，但强引用未排空前不能回收 backing/对象。清理先汇总验证全部引用，再释放，失败不部分改变表。

`src/abi/` 定义实验 v0：授权域通过 `svc #0`，x8 为操作，x0–x5 为参数，x6 保留为0，x7 为版本0；x0 返回状态，x1 返回结果，错误时结果为0。QUERY/DERIVE/CLOSE/REVOKE/TERMINATE 分别为1–5；未知版本/操作、无效标量、权限/句柄/状态/容量/溢出各有独立错误码。SVC 只捕获完整上下文，恢复永久根及启动栈后，控制器使用实际分派域身份查表；操作、结果提交与终态表清理计入该线程的分派预算。自我终止撤去调度项并清理权限，不能恢复到用户代码。

新 `|` 诊断覆盖三组：跨空间关闭祖先与后代撤销、受限派生/非法调用/受权终止及终态查询；真实 EL0 空地址故障后的向外权限保留和进程槽复用；CONTROL-only 自我终止。四个标量脚本中三个在 EL0 检查返回值后退出，第四个终止自身不再返回，另有一个真实故障进程。每次调用间的非合作忙循环使用普通定时 IRQ，核对上下文和持续 CPU 计量；对象回收在引用未排空时明确拒绝。

| 验收 | 结果 |
| --- | --- |
| Rust 主机测试 | PASS 326/326；新增16项 capability 配额/身份/派生/回收与11项 ABI 参数/授权/生命周期用例 |
| Python 工具与协议 | PASS 216/216；新增21项完整字段、精确操作/拒绝计数、资源基线与源码清单反例 |
| 格式、host/target Clippy、构建与 ELF 校验 | PASS |
| 同一 ELF 的完整 QEMU | PASS 40/40：foundations5、smoke3、IRQ3、memory5、runtime3、userspace3、context3、scheduler3、budget3、join3、quota3、capabilities3 |
| capability 专项 | PASS 3次启动 × 2轮；48对进程/线程创建并回收；162次标量调用，84次预期拒绝 |
| 标量操作 | 查询96、派生18、关闭18、撤销6、终止18次，另6次未知操作；计数含返回错误的调用 |
| 生命周期与运行 | 正常退出18、真实故障6、自我终止6次；带引用回收拒绝18、终态调用/旧表凭据拒绝30次；1092次实际抢占、1272次分派，共计27211008 counter ticks |
| 交错回归与资源 | 每轮capability8对、额度8对、join19对、预算12对、轮转10对、上下文5对、隔离24对、元数据6对，共92对；6轮552对。free_before=free_after=131346432，权限空间/活capability/派生节点/持有引用/分配/域/ASID归零，root Process/Thread为1/1 |
| 文档与审查 | 17份英文Markdown、相对链接、空白检查 PASS；独立核心/EL0控制器审查无阻塞项；单Cargo package，新增实现按功能目录分拆 |

完整收据 `artifacts/capability-validation/20261009T011144Z/summary.json`；专项 `artifacts/qemu-capabilities/20261009T011217.101342Z-40639/summary.json`。ELF SHA256 `ac1047d4376009c764c097f74d7c60a49197c1a3f3a5380228d7e6647ef0d634`，build-id `40544d84bc258efe6bea0759d8d42c284368c5ce`；入口 `0x40200000`，image_end `0x402bd000`，三个装载段，启动栈65536字节。环境：Rust1.99.0（stable）、QEMU11.1.2、仓库 `.venv` Python3.14.8。生成物本机保存、Git忽略。专项127项源码/测试哈希、十二组共710条源码哈希（128个不同文件）已逐项匹配当前文件；31条已记录输出哈希和16条输入哈希一致。全部40次启动的ELF/build-id与Cortex-A76 MIDR一致，专项原始串口行及汇总计数与JSON一致。旧smoke/IRQ/runtime未记录9份输出哈希，直接核对原始CPU/build-id，不冒充已记录哈希。

本次只有 Thread 类型 capability；没有 endpoint/reply/notification、IPC capability copy/move、共享缓冲、映射/IRQ/DMA 撤权排空或同步预算转借/优先级传播。每空间限额只计存活 capability，关闭祖先仍占共享节点池；每主体保留节点额度与控制表预留尚未实现。强引用可能保留已终态目标的物理 backing；不能将权限引用清理当作映射/TLBI/DMA 排空。表清理由控制器显式执行，不是 ObjectPool 的自动回调。标量 ABI 可变，稳定兼容仍须运行时门；QEMU 功能不提供硬实时/Pi5/SMP 结论。

下一步继续 **M05-E endpoint / reply / notification 与有界 IPC**，先实现等待、回复、超时/取消和端点死亡清理，再接消息转授、共享缓冲与预算转借。D/F/G、M04/M06/M07 仍 NOT RUN；Python 与本机形式化编译/运行/检查仍为必需目标。本次未同步Linear、未接板或写microSD。

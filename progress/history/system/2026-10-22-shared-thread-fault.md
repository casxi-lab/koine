# 固定共享线程组真实故障实验

日期：2026-10-22（America/Los_Angeles）。独立提案 [SYS-GROUP-FAULT-EXP-001](../../../docs/proposals/shared-thread-fault.md)；当前状态只维护在 [System 项目页](../../projects/system.md)。

## 源码与行为

- system `work/shared-thread-cancel@7ea7571e4bc5ab5390a846f2cdc00a3b02da23d4` 已推送并精确回读；实现父提交为 `00d2af3965ff19064018cd0f502dccdec20d2e92`。累积审阅仍使用原 `bd5112b4c07d96b0c96c6e49f647caa21eac1d53`，原审计分支不变。本批是 M08/T02–T03 的实际内核实验及 M07 机制前置，不增加 T00 审计批数。
- 新显式 `--threads-fault` 先完成原共享计数 16384、cohort 15、完整 GPR/NZCV/TLS/FP/SIMD/栈窗口及迁移预热。CPU0/thread3 执行真正的 EL0 空地址 load；其余 1 / 3 核在故障前已有真实 timer observation。2 核另有两个 Ready sibling，4 核没有。
- 原 ESR/ELR/FAR 与精确故障指令、有效完整 context、同 root PAR 分别检查；从实际 Event::Fault 产生 Outcome::Fault，直接消费 complete_fixed 返回的 sibling_stops。源和全部此前存活 siblings 保留 Fault 首因。没有调用 cancel_group_fixed 代替故障关闭。
- 每个实际捕获后、原 grant 结算前检查 retirement Busy，共 2 / 4 次；随后原 Reservations → Manager → remote mailbox ack，源没有虚构 notice。CPU 引用、Manager/grant 和 backing 分别在真实 quiesce、settlement 和 retirement 释放。最终沿用全部 CPU 失效、延迟 ack、每核十个旧映射 fault、103 页/421888 字节清零和一次共享回收。
- 新增四条宿主回归：有效上下文的显式 Fault；已 capture 未 complete 的晚 notice；已 complete 未 settle 的 Stopped owner；先取消/退出再故障的首次原因保留。使用实际预算组件的原 slice，检查一次结算、overrun 保留、CPU 引用和 Manager active 的不同释放时点。
- 独立审阅修正新增 tbnz 的可中断 PC 范围，保持普通 gate1 的完整 oracle；新增对 elr/expected_pc 同时伪造成相同错误地址的反例，由实际 ELF 符号校验拒绝。新条件契约绑定 27 个输入、五项审阅、SGF-R00–05 与八项 OPEN 实际证明义务。旧并发/取消 manifests 未刷新。

## 最终源码验证

- Rust 库 **1027 PASS、6 ignored**；并行协议 **55 PASS**；宿主和目标 clippy `-D warnings`、fmt、build、空白检查通过，均保留完整最终命令日志和前后源码绑定。
- **53 次最终镜像 QEMU PASS**：真实故障 13 次（先行四核 1 次、2/4 核 × 两种 TCG × 三轮 12 次），提供 13 次实际源故障与 27 次 remote 捕获/结算；原整组取消 12 次、正常共享线程 18 次、私有取消 4 次、IPC 6 次。每次均验证独立启动代次、镜像及对应模式的完整记录；三类共享线程配置另验证整组退休。
- 最终汇总 `artifacts/shared-thread-fault/20261023T010153Z/summary.json`，SHA-256 `25f4ea5b6b0f3a03ff0cfa431714394603dc7435e679d5542b24233ad072701c`，绑定 1623 个最终输入。ELF SHA-256 `0c181502aba6202ec7811e4d9c2a7e39ea1339b580ef1581d4f9fc3be899e952`，build-id `f5a7b8fab0d54898c8ab7ebd6c8e3314e0e08132`；build.json SHA-256 `1ac6cee30ff16c01ad37392ec27b656a00470091e5a8ebc9e161dabc5df93d36`。

| 运行范围 | 启动数 | 原始汇总 | SHA-256 |
| --- | --- | --- | --- |
| qemu-cancel | 12 | `artifacts/qemu-parallel/20261023T010408.023193Z/summary.json` | `2f9538b621c641abb3c04a3fc81946149d71e785c0e4ab19d9ae05ac9319fc15` |
| qemu-fault | 12 | `artifacts/qemu-parallel/20261023T010354.498611Z/summary.json` | `252c514dbce1dde11a518d4983d3ff3e000eeb1ccf9e09f1ae6c9e5905557414` |
| qemu-first | 1 | `artifacts/qemu-parallel/20261023T010325.216166Z/summary.json` | `41878f2e6904ba4a225f6ae4aaee2c2b043c636cc8de5572888483c6f79a77d3` |
| qemu-ipc | 6 | `artifacts/qemu-parallel/20261023T010440.334841Z/summary.json` | `18ede6481970a765c2fac876ce3ce0e2bda2af009a901b87345f58d3a52929a6` |
| qemu-normal | 18 | `artifacts/qemu-parallel/20261023T010420.051059Z/summary.json` | `a4ce33e450921e86f5a6f74ec9c9717743fac2c5149a52b7636ce00aa090d5af` |
| qemu-private-cancel | 4 | `artifacts/qemu-parallel/20261023T010434.745675Z/summary.json` | `7fee641cfd88b0d4d5c9b62e03d441337e64c8c089484bdd61699b4fd6f49ad7` |

早期验证另保留：首次 bundle 构建因并行编辑 host test 而正确拒绝输入漂移（控制台观察，无伪造 raw log）；目标 clippy 的 needless_range_loop 失败日志已保存，改为 iterator/enumerate 后重新构建并通过。修正前已有一轮四核运行成功，但不计入上述 53 次最终镜像；已启动的旧 formal 因该源码变化而显式中止，其收据与旧目录保留在最终汇总的 pre-final 记录中。全部最终检查重新执行，未覆盖失败。

## 形式化与剩余边界

- 完整 required 门使用固定安装 `shared-group-stop/work/formal-20261017/installation.json`，SHA-256 `6422334960eb82e2d92b99a68d47983f56b16995260af8cc129427b9f5e08ff6`。本次实际结果 **REJECTED**：`Complete proof runner failed: thread-references; see /Volumes/Repository/projects/calculator/repos/casxi-system/artifacts/formal/references/20261023T010713.314648Z-thread-references-launch.log`。wait-core 的实际执行与 thread-references/object-waits 的失败或未运行以该汇总和完整原始收据为准，不继承旧成绩。
- 功能门仍 **REJECTED**：`Ambiguous or changed proven signature: pub fn activate(`。元数据检查仅为 METADATA_ONLY，列出累积实验分支的未证明生产变化；八项 SGF-O01–08 和原取消的七项义务仍 OPEN，`formal_acceptance=false`。不以源绑定、既有 proof 或有限运行代替真实控制器/调用组合证明。
- 新 wait-core 收据为 `artifacts/formal/runs/20261023T010200Z-7a0c6cc8/receipt.json`，状态 VERIFIED_SCOPED_REFINEMENT；thread-references 实际 Charon E0432/E0433 日志为 `artifacts/formal/references/20261023T010713.314648Z-106a26c6/baseline/charon.log`。其失败汇总还报告 `Proof obligation mapping changed`，不能把该包装错误当有效证明负例；object-waits 因前一目标拒绝而为 NOT RUN。聚合 gate 与编译日志摘要均已绑定最终 summary。
- 下一步只读定位表明：REF 的生成入口只声明 objects，需为真实 smp/scheduler 依赖补齐一致的快照、复制及提取输入，同时保留原 retain/release 根和负例；activate 的旧注册路径及单 activation 表示与当前多核源不同，需要独立语义/证明迁移，不能仅改路径或刷新哈希。本批未修改这些源码、门或证明登记，也未运行任意池状态的疑似 panic 反例。
- 两种 capture-before-fault 交错仅有 host 模型回归，native NOT RUN；Blocked/先前 terminal/重复关闭、持有 sibling 引用阻止回收也不由本矩阵推定原生覆盖。动态线程/join/原子等待/VM、完整并发服务撤销、pthread/Rust/Go 适配、Pi 5 新范围、弱内存、机器对应、公平性/WCET/性能保持开放。
- CPU0 等待 remote observation 的进展依赖既有 10 ms 前台扫描；故障模式量子 100 ms、父/类别/线程预算总额不增加。actual return 必须早于原 reservation deadline；之后的 metadata settlement 保留独立争用边界，不额外声称 settled<deadline。
- M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**，原六十四批审计与七个未完成 Python 根不变。本轮以直接依赖推进实际内核机制，不将全部生态审阅作为实现开工条件。未合并、未同步 Linear、无新硬件或完整生态原生构建成绩。

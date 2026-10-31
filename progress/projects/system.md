# casxi · System：当前状态

- 计划补充（2026-10-31，America/Los_Angeles）：依 [计划缺口审阅](../history/system/2026-10-31-plan-gap-review.md) 与 [ADR-0015](../../docs/decisions/0015-system-plan-gap-closure.md)，新增 system/M15–M19 与 system/V07–V09，修订 M04/T07，拆分并改接 M07–M14、M20 与 V00–V04 的部分任务；新增任务均为 PLANNED / NOT RUN。M07/T00、M14/T00 按 ADR-0013 决策 6 暂停（状态保持 IN PROGRESS，说明列注明暂停）；新拆出的有界冻结 M07/T05、M14/T08 同受该暂停约束。另依 2026-10-22 [Owner 停止回执](../history/system/2026-10-22-owner-receipt-proofs.md) 的既有证据补登 system/V03/T00 状态行（IN PROGRESS / QUALIFIED），属登记补正，不是新验收。本次只改计划与登记，不改变任何已有验收结果。
- 更新时间：2026-10-28（America/Los_Angeles）；[services 大类第一批迁移](../history/system/2026-10-26-services-documentation-batch.md) 已在 `work/docs-services-batch@7e60580` 完成（九份功能文档、测试与套件迁移、34 个源码标注、级联重固定），`cargo xtask check --skip-python` PASS，PR #7 经用户批准合入 `main@841663a`；[本次 main 集成](../history/system/2026-10-25-runtime-checkpoint-integration.md) 已通过 system PR #4 合入并回读 `6d5674463b9d88c5f0d5fc14298024ea4714756f`，与冻结候选源码树一致。1,070 项 Rust、26 次共享线程 QEMU 和 12 类默认内核回归通过；完整 Python 3,152 项中仍有一个旧 activate 登记错误，feature 仍 REJECTED。新工具已封存，完整 required 已结束为 REJECTED：wait-core／REF 通过，OW 在 Aeneas 生命周期约束处失败、尚未进入 Lean 证明；未授予 T00、动态共享生命周期或正式功能验收。 同日按用户决定开始 [casxi-system 文档与测试约定及试点](../history/system/2026-10-25-docs-test-conventions.md)：英文约定、`xtask` 检查入口与文档校验、迁移映射及 UART 服务功能文档与 runtime-audit-closure 记录的全流程试点已在 `work/docs-test-conventions@61541ef` 完成并推送，宿主检查 PASS；按大类的批量迁移待在途 Python 分支合入后开始，main 既有的两份复核漂移、unsafe 清单漂移与一个 feature-gate 测试错误另列。 随后按用户指令完成 [两次 main 集成](../history/system/2026-10-25-python-runtime-and-conventions-integration.md)：PR #5 合入五个 Python 运行时批次（`b2b0e0a`），PR #6 合入文档与测试约定及试点（`4a8795d`）；合入前宿主检查 PASS，完整 Python 主机测试仅含 main 既有的一个错误。 随后用户决定测试全部改写为 Rust并暂停按大类迁移，取舍与分阶段方案见 [Rust 改写方案](../history/system/2026-10-26-rust-test-rewrite-plan.md)，四项决定待用户确认后进入阶段 0。 四项决定已确认（纯 Rust 锁定依赖入库、立 system/M20 与 [ADR-0013](../../docs/decisions/0013-system-rust-test-tooling.md)、解释器内夹具保留、改写优先而生态审计暂停），阶段 0 进行中。 首批依赖已核对并批准（最小集 + ruff 解析器，`rustpython-parser` 因 LGPL 组件不采用）；[M20/T01 第一步](../history/system/2026-10-26-m20-t01-qemu-core.md) 的工具 crate 与烟雾套件双跑一致，PR #9 已合入 `b39936e`；用户授权后续 PR 自行合并。 随后 [运行时时钟套件改写](../history/system/2026-10-26-m20-t01-runtime-clock.md) 完成导入链第二层：`kernel/runtime-clock` 套件与 Python 版本三次启动的收据在确定性字段一致，`system.kernel.runtime-clock` 功能文档落地，宿主检查 PASS，PR #10 按授权合入 `main@ad86ea4`。 随后 [中断套件改写](../history/system/2026-10-26-m20-t01-interrupts.md) 完成 `kernel/interrupts` 套件与 `system.kernel.interrupts` 功能文档，双跑一致，宿主检查 PASS，PR #11 按授权合入 `main@8f26122`。 随后 [基础设施套件与符号化器改写](../history/system/2026-10-26-m20-t01-foundations.md) 完成 `kernel/foundations` 套件、`cargo xtask symbolize` 与 `system.kernel.foundations` 功能文档，套件与符号化器均双跑一致；同一 PR 的第二个提交完成 [用户态执行套件改写](../history/system/2026-10-26-m20-t01-user-execution.md)（`kernel/user-execution` 套件、共享探针库模块与 `system.kernel.user-execution` 功能文档，双跑一致，并修复前一提交漏刷的 `Cargo.toml` 清单摘要）；宿主检查 PASS，PR #12 按授权合入 `main@2179412`。 随后 [六个周期套件改写](../history/system/2026-10-26-m20-t01-cycle-suites.md) 以一个规格驱动的引擎完成 context／scheduler／budget／join／quota／capabilities 六个套件与四份功能文档，六对双跑一致，宿主检查 PASS，PR #13 按授权合入 `main@90cdfc3`。 随后 [IPC、通知与混合等待套件改写](../history/system/2026-10-26-m20-t01-ipc-waits.md) 以引擎的工作负载形态、`Session` 与分层运行器完成 `kernel/ipc`／`notifications`／`waits` 三个套件与三份功能文档，含 physical-cached／physical-uncached 入口 profile 的双跑一致，宿主检查 PASS，PR #14 按授权合入 `main@a64f46d`。 随后 [同步预算、能力传递与共享页套件改写](../history/system/2026-10-26-m20-t01-lending-sharing.md) 把分层机制抽入引擎并以回归诊断参数化，完成 `kernel/lending`／`transfers`／`sharing` 三个套件与三份功能文档（`docs/shared-buffers.md` 因 libffi 契约按路径绑定暂留），含 sharing 两个物理入口 profile 的双跑一致，宿主检查 PASS，PR #15 按授权合入 `main@47dd5f2`。 随后 [服务层七个套件改写](../history/system/2026-10-26-m20-t01-services.md) 完成 `services/bootstrap`、`kernel/devices`、`services/channel`／`platform-services`／`files`／`streams`／`uart-service` 与 `system.kernel.device-authority` 功能文档，六份 services 功能文档改列 Rust 套件与测试，含 uart-service 两个物理入口 profile 与 channel `--order alternating` 的双跑一致，宿主检查 PASS，PR #16 按授权合入 `main@14d474e`；至此 T01 的 `uart_service` 试点目标达成，T02 开始。 随后 [T02 第一批](../history/system/2026-10-26-m20-t02-runtime.md) 完成 `runtime/crt`／`stdio`／`rust-std`／`cpp-std` 四个套件与新建 `runtime` 区的四份功能文档，含 cpp-std 两个物理入口 profile 的双跑一致，宿主检查 PASS，PR #17 按授权合入 `main@871e5aa`。 随后 [T02 第二批](../history/system/2026-10-26-m20-t02-threads.md) 完成 `kernel/threads`（含 `--api`）与 `kernel/script-timing` 两个独立运行器套件及 `system.kernel.threads` 功能文档，双跑一致，宿主检查 PASS，PR #18 按授权合入 `main@ecfa447`。 随后 [T02 第三批](../history/system/2026-10-26-m20-t02-boot.md) 完成 `platform/boot-entry` 与 `platform/physical-kernel`（含 `--cached`）两个独立运行器套件及 `system.platform.physical-entry` 功能文档，双跑一致，宿主检查 PASS，PR #19 按授权合入 `main@f014c9d` 随后 [T02 第四批](../history/system/2026-10-26-m20-t02-memory.md) 完成 `kernel/memory` 套件及 `system.kernel.memory` 功能文档（`docs/memory.md` 改写），双跑一致，宿主检查 PASS，PR #20 按授权合入 `main@a5b36c2` 随后 [T02 第五批](../history/system/2026-10-26-m20-t02-availability.md) 完成 `services/rp1-availability`／`sdio-availability`／`storage-availability` 三个分层套件及 `system.services.rp1-service`／`sd-card-service` 功能文档（RP1／SDIO 接收端检查移植为 Rust），双跑一致，宿主检查 PASS，PR #21 按授权合入 `main@16838e4` 随后 [T02 第六批](../history/system/2026-10-26-m20-t02-media.md) 完成 `services/persistent`／`recovery` 两个 VirtIO 介质套件（含存储协议与恢复包编码的接收端检查），双跑一致，宿主检查 PASS，PR #22 按授权合入 `main@eb87073` 随后 [T02 第七批](../history/system/2026-10-26-m20-t02-smp.md) 完成 `kernel/smp-probe`／`kernel/smp` 两个多核套件、`check-elf` 契约检查的移植及 `system.kernel.smp-startup`／`integrated-smp` 功能文档，双跑一致，宿主检查 PASS，PR #23 按授权合入 `main@90f3ef9` 随后 [T02 第八批](../history/system/2026-10-26-m20-t02-parallel.md) 完成 `kernel/parallel` 套件、十个并行协议检查器及 `system.kernel.parallel-dispatch` 功能文档，双跑一致，宿主检查 PASS，PR #24 按授权合入 `main@b2c239b`。 随后 [T02 第九批](../history/system/2026-10-26-m20-t02-parallel-docs.md) 完成 parallel 其余七份文档向 `system.kernel.parallel-{reservations,lending,protocols,retirement,threads}` 五份功能文档的改写与五个 `test_parallel_*_protocol.py` 宿主测试的 Rust 移植，重建镜像后 14 种工作负载双跑一致，宿主检查 PASS，PR #25 按授权合入 `main@16ab2a6`。 随后 [T02 第十批](../history/system/2026-10-26-m20-t02-full-ram.md) 完成 `kernel/full-ram` 与 `kernel/gic-authority` 两个检查的改写（后者同时修复 main 上因 `gic_sgi` 未绑定而失效的 Python 检查），双跑一致，宿主检查 PASS，PR #26 按授权合入 `main@130d8f6`。 随后 [T02 第十一批](../history/system/2026-10-26-m20-t02-kernel-serial.md) 完成 `platform/kernel-serial` 套件（POSIX tty 传输层）的改写，两种镜像双跑一致，宿主检查 PASS，PR #27 按授权合入 `main@edddfb8`。 随后 [T02 第十二批](../history/system/2026-10-26-m20-t02-channel-analyses.md) 完成 `services/channel-baseline`／`channel-experiment` 两个分析与精确统计模块的改写，输出与 Python 逐字节一致，宿主检查 PASS，PR #28 按授权合入 `main@c34a997`；至此全部 QEMU 运行器、协议检查器与分析均有 Rust 对应物。 随后 [T02 第十三批](../history/system/2026-10-26-m20-t02-python-deletion.md) 删除 36 个已有 Rust 对应物且不再被保留模块导入的 Python 运行器／协议模块／分析与 24 个对应测试文件（迁移映射记 `rewritten`），十份复核清单重指向 Rust，宿主检查 PASS，PR #29 按授权合入 `main@5798114`。 随后进入阶段 3：[T03 第一批](../history/system/2026-10-26-m20-t03-archive.md) 落地流式归档读取（gzip／xz）、记录校验器公共模块与 `cargo xtask record`，并把第一个校验器 `glibc_errno_abi` 改写为 Rust 并迁入记录布局，双跑一致，宿主检查 PASS，PR #30 按授权合入 `main@8dcdb4b`。 随后 [T03 第二批](../history/system/2026-10-26-m20-t03-glibc-contracts.md) 把 `glibc_ioctl_abi`／`glibc_stack_abi`／`glibc_scheduler_abi` 三个校验器改写为 Rust 并迁入记录布局，清单助手抽入共享模块，六次双跑一致，宿主检查 PASS，PR #31 按授权合入 `main@672af2a`。 随后 [T03 第三批](../history/system/2026-10-26-m20-t03-go.md) 把 `go_native_configuration`／`go_bootstrap_selection` 两个校验器改写为 Rust 并迁入记录布局，归档模块新增整档流式摘要扫描，四次双跑一致，宿主检查 PASS，PR #32 按授权合入 `main@7424704`。 随后 [T03 第四批](../history/system/2026-10-26-m20-t03-gnu-llvm.md) 把 `llvm_runtime_configuration`／`native_runtime_providers`／`gnu_runtime_audit` 三个校验器改写为 Rust 并迁入记录布局，归档模块新增 bzip2 单流解压与 SHA-512，五次双跑一致，宿主检查 PASS，PR #34 按授权合入 `main@a2a677f`。 随后 [T03 第五批](../history/system/2026-10-26-m20-t03-glibc-stubs.md) 把 `glibc_stub_dispositions` 规则引擎改写为 Rust 并迁入记录布局，两种模式双跑一致，宿主检查 PASS，PR #35 按授权合入 `main@cd6ed13`。 随后 [T03 第六批](../history/system/2026-10-26-m20-t03-rust-unix.md) 把 `rust_unix_conditions` cfg 评估引擎改写为 Rust 并迁入记录布局（用户批准引入 `fancy-regex`），两种模式双跑一致，宿主检查 PASS，PR #36 按授权合入 `main@1357cdd`。 随后 [T03 第七批](../history/system/2026-10-26-m20-t03-stdlib-partition.md) 把 `python_stdlib_partition` 分区引擎改写为 Rust 并迁入记录布局（Python 专用夹具测试迁至 `tests/host/python/`），两种模式双跑一致，宿主检查 PASS，PR #37 按授权合入 `main@ebb0f96`。 随后 [T03 第八批](../history/system/2026-10-26-m20-t03-glibc-native.md) 把 `glibc_native_configuration`（含 `glibc_platform_data` 助手）改写为 Rust 并迁入记录布局（记录 frontmatter 新增 `modules` 键），两种模式双跑一致，宿主检查 PASS，PR #38 按授权合入 `main@e0415f6`。 随后 [T03 第九批](../history/system/2026-10-26-m20-t03-engine-contract.md) 把 `engine_target_contract` 契约校验器改写为 Rust 并迁入记录布局（常量表机械生成，归档模块新增 zip 读取器），单模式双跑一致，宿主检查 PASS，PR #39 按授权合入 `main@1faab01`。 随后 [T03 第十批](../history/system/2026-10-26-m20-t03-lean-pal.md) 把 `lean_pal_audit` 源码审阅校验器改写为四个 Rust 模块（toml 1.1.8 入库）并迁入记录布局，引擎契约的 Lean 审阅输入改绑七个记录文件，单模式双跑一致，宿主检查 PASS，PR #40 按授权合入 `main@54c2f12`。 随后 [T03 第十一批](../history/system/2026-10-26-m20-t03-hub.md) 把 hub 簇（`runtime_target_contract`＋`runtime_build_tool_audit`＋`runtime_seed_audit`）三个校验器改写为 Rust 并迁入记录布局，默认与四个重模式双跑一致，hub 的配置审阅改绑 Rust 记录文件，宿主检查 PASS，PR #41 按授权合入 `main@280bf34`。 随后 [T03 第十二批](../history/system/2026-10-26-m20-t03-layout.md) 把已改写校验器的八个下划线兄弟文件整理为所属校验器的子模块，删除 hub 常量表的 14 个无读取方常量与两个导入守卫，文档检查新增子模块位置、归属与封印规则，受影响记录全部模式的回执与基线一致，宿主检查 PASS，PR #42 按授权合入 `main@32cf13c`。 随后 [T03 第十三批](../history/system/2026-10-26-m20-t03-registry.md) 以 `Record` 注册表取代元组表，并把调用前导、清单读取、已加载代码封印与常量表访问收拢为公共机制（engine／gnu／hub 先采用），回执与用法输出与基线一致，宿主检查 PASS，PR #43 按授权合入 `main@c937b0d`。 随后 [T03 第十四批](../history/system/2026-10-26-m20-t03-test-support.md) 新增共享测试支持层（仓库文档、临时树、类型化 JSON 路径、带消息片段的拒绝断言与 `rejections!` 宏），engine／gnu／hub 三份测试按新风格重写，每个拒绝断言目标规则的消息，回执与前批一致，宿主检查 PASS，PR #44 按授权合入 `main@501907a`。 随后 [T03 第十五批](../history/system/2026-10-26-m20-t03-scheduler-name.md) 按用户确认把 `glibc_scheduler_abi` 校验器与测试改名为 `glibc_scheduler_contract`，文档检查新增单记录校验器按记录命名的规则，hub 重绑 3 行加 2 项，回执与前批一致，宿主检查 PASS，PR #45 按授权合入 `main@232b499`。 随后 [T03 第十六批](../history/system/2026-10-26-m20-t03-concurrency.md) 把 22 份内核并发审阅移植为 `docs/records/kernel/` 下由一个 Rust 校验器服务的记录，同一棵树上 Python 与 Rust 回执逐字段一致后删除 Python 校验器，门禁实时校验全部 22 份，共享 JSON 解析器改为严格遵循 RFC 8259，宿主检查 PASS，PR #46 按授权合入 `main@dd85444`。 随后 [T03 第十七批](../history/system/2026-10-26-m20-t03-glibc-mechanics.md) 让 glibc errno／ioctl／scheduler／stack 四个校验器采用公共入口、清单读取与封印，并把它们的测试改写到测试支持层（每个拒绝断言目标规则的消息），回执与前批一致，宿主检查 PASS，PR #47 按授权合入 `main@f21b9aa`。 随后 [T03 第十八批](../history/system/2026-10-26-m20-t03-runtime-mechanics.md) 让 stub／go-native／go-bootstrap／rust-unix 四个校验器采用公共机制并改写测试，回执与前批一致，宿主检查 PASS，PR #48 按授权合入 `main@699627f`。 随后 [T03 第十九批](../history/system/2026-10-26-m20-t03-build-seed-mechanics.md) 让 build-tool 与 seed 审计校验器采用公共入口、封印与常量表访问器并改写测试，回执与 G0 基线的结果字段一致，宿主检查 PASS，PR #49 按授权合入 `main@a6b4427`。 随后 [T03 第二十批](../history/system/2026-10-26-m20-t03-lean-partition-mechanics.md) 让 Lean PAL 与 stdlib 分区校验器采用公共入口、封印与常量表访问器并改写测试，回执与前批一致，宿主检查 PASS，PR #50 按授权合入 `main@38ce539`。 随后 [T03 第二十一批](../history/system/2026-10-26-m20-t03-native-mechanics.md) 让 LLVM、native provider 与 glibc-native 校验器采用公共机制并改写测试，过渡注册宏随之删除，回执与 `main` 的结果字段一致，宿主检查 PASS，PR #51 按授权合入 `main@f61d087`。 随后 [T03 第二十二批](../history/system/2026-10-26-m20-t03-cleanup.md) 把各记录测试重复的辅助收进测试支持层、要求每个拒绝写明规则消息、在 testing.md 记载测试支持层与记录测试写法，并修复内核 foundations 测试的临时目录泄漏；对照起点 `280bf34` 的最终门禁（回执矩阵、内核记录、投影与绑定、测试清单、泄漏）全部通过，宿主检查 PASS，PR #52 按授权合入 `main@bcdc1ac`，记录校验器与测试的 Rust 风格重构至此完成。
- 审计线当前（2026-10-25，America/Los_Angeles）：生态审计／执行交接推进到第七十批，最新为 [固定 Python provider 源码自举](../history/system/2026-10-25-python-source-bootstrap.md)。Flit 4.1.0、packaging 26.3、pyproject-hooks 1.3.3、pyproject-metadata 0.12.1 和 build 1.6.1 已完成实际离线源码构建，双份源码生成相同 wheel，安装后的 Flit 复现种子，新构建前端完成真实 hook 构建；动态依赖反例被拒绝。66 项回归、source/backend/engine 绑定及 1,668 个源码输入回读通过。System `711bfb3361368370b7e12db78b25d23f63684833` 已提交推送并精确回读，本批未合入 main。仅正式影响检查 METADATA_ONLY，完整 required/feature 本次 NOT_RUN，既有失败不变；独立 v15 工具候选仍未资格化，实际内核特化后五个类型错误仍阻止 source audit。[前批 truststore 执行](../history/system/2026-10-25-truststore-system-ca.md) 的 33/34 原根、57 个独立用例及 64 个实际运行保留其限定范围。Pygments 产品选择待回复；六组 packaging AUDIT_OPEN 保持。标准库仍为 56/289 模块、274 组语义、233 行未映射；M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED。
- 内核实现已推进到 [共享线程真实故障实验](../history/system/2026-10-22-shared-thread-fault.md)：`work/shared-thread-cancel@7ea7571` 已推送回读；53 次最终 QEMU、1027 Rust 与 55 协议测试通过。真实 EL0 fault 触发 exact sibling 停止，原预算结清后整组回收；原 normal/cancel 检查保留。两个 capture-before-fault 交错仅有 host 回归，动态生命周期及实际证明仍 OPEN；required/feature 均 REJECTED，整体保持实验 QUALIFIED。
- 前批[线程引用编译闭包修复](../history/system/2026-10-23-reference-compilation-closure.md)：`718aef2` 的精确提交已推送回读，REF 24 个定理与四项真实源码负例及正式收据验证通过；该批完整 required 在 OW 提取阶段拒绝，feature 仍拒绝。其收据保留历史输入身份，不外推至后续生产修复。
- 前批[激活准入修复](../history/system/2026-10-23-activation-admission.md)：依据 [SYS-ACT-001](../../docs/proposals/activation-admission.md) 复用 owner 完整身份与原始 CPU 范围修复。原实现 40 项聚焦回归中 21 项失败，新增两项 `P=0` 均触发越界 panic；修复后 42 项通过。候选完整 Rust 1,069 passed／6 ignored、55 项协议回归、格式／双 Clippy／双构建与 14 次共享线程加一次 legacy scheduler QEMU 通过；两份并发契约 BINDINGS_VALID。formal 元数据仅 METADATA_ONLY，feature check/run 因旧 activate 签名登记而 REJECTED；提交前完整 required 为 REJECTED；wait-core 的 36 个定理与 REF 的 24 个定理／7 项义务／4 项真实源码负例获 scoped 验证。OW 的 Charon 提取编译因缺少 `crate::smp` 退出 2，Lean 为 NOT RUN；外层另报 `Proof obligation mapping changed`，不将其记为语义负例，提交后精确 HEAD 形式化未重跑。最终 system `c5268598d079a03ff7b91c4c98df698d977a8646`；system 已推送到既有 `origin/work/shared-thread-cancel`，精确远端 ref 与上述提交一致，该次回读时本地工作区干净。两入口全域精化、旧／新兼容、quiesce_on 与生命周期／调用闭包仍 OPEN；完整形式化与 T00 未关闭，生态批数及缺口不变。
- 前批[对象等待编译与来源边界修复](../history/system/2026-10-23-object-wait-compilation-closure.md)：从 `c5268598` 修复 OW 提取缺少真实库依赖的问题，改为复制完整 684 文件并使用未改写的 `src/lib.rs`；716 个生产及冻结证明输入保持原字节，21 个根／66 个定理／13 项义务／14 项负例清单不变，编译输入不计作新增证明覆盖。聚焦工具回归：237 项，236 passed／1 error；该 error 为精确 c5268598 基线已复现的原始 feature 签名错误，全套未通过、未声称重跑；唯一错误已在精确 `c5268598` 基线的同一原始 feature 单测复现，不将其记为本批新增失败或全套通过。formal 元数据为 METADATA_ONLY，feature check/run 仍因旧 activate 签名登记而 REJECTED；完整 required：REJECTED；wait-core VERIFIED_SCOPED_REFINEMENT（36 个定理）；thread-references VERIFIED_SCOPED_REFINEMENT（24 个定理／7 项义务／4 项实际源码语义负例）；OW baseline FAILED；OW stages charon=SUCCESS、preflight=SUCCESS、source_stability=SUCCESS；OW proof_execution=NOT_RUN；OW 诊断：Aeneas extraction failed; this is not a proof rejection；聚合诊断：Complete proof runner failed: object-waits; see /Volumes/Repository/projects/calculator/repos/casxi-system/artifacts/formal/object-waits/20261024T042646.720371Z-object-waits-launch.log。最终 system `768429d2dcb9b65095894ec8d04ea9e5e2d26feb`；system 已推送到既有 origin/work/shared-thread-cancel，system-remote-readback.json 的精确远端 ref 与该提交一致，该次回读时本地工作区干净。精确最终提交形式化：NOT RUN；上述门针对提交前候选，不改写为最终提交执行。旧 OW-NEG-10／13 仍按冻结 anchor 拒绝，不计作语义负例成功；激活独立规格、兼容、完整生命周期与 T00 均未由本次工具修复关闭，生态批数和缺口不变。
- 目标校准：[核对结果与偏差](../history/system/2026-10-12-scope-calibration.md)；方向对齐，审计与一般应用入口落后于受限多核验证，M08/T00 历史冻结源码契约已关闭，本批实验新增路径只获得增量条件审阅；其余八项 Task 仍未完整关闭；按 [收敛与关闭检查](../../plans/system.md#本阶段收敛与关闭检查) 继续。
- main 既有证明工作（2026-10-25，America/Los_Angeles）：[共享组激活依赖修复](../history/system/2026-10-17-activation-migration.md) 的 40 项聚焦／1,064 项完整 Rust 检查和 52 次 QEMU 结果保留。最新 [初始化公共视图兼容桥](../history/system/2026-10-20-initializer-compatibility-bridge.md)：旧／新实际构造器的公共视图比较已通过六模块编译及 99 项公理审计，最终版本化证明另经编译和同组审计复核；源码已提交推送。该结果使用公开实例命名候选后端，保留私有枚举不支持、未封存及原 direct-alpha 条款未满足边界。[初始化负控](../history/system/2026-10-20-initializer-negative-review.md) 的两个正控、四项真实 Rust 语义负控和独立反例结论保留。[函数项绑定层级修复诊断](../history/system/2026-10-20-function-item-substitution-diagnostic.md) 已完成两版隔离构建：候选 72 项结构回归及 FnMut/FnOnce 实际完整签名检查通过，旧版精确复现 10 个指定错误 AST；候选07修复函数项内部区域误擦除后，已通过受限夹具的完整翻译与16项AST控制，原21组/37次后向类型回归保持通过；独立手写预期的表示检查15组/135次调用及27项精确拒绝全部通过，实际常量内部绑定保留且符号值构造返回。最新[真实 Rust 测试入口翻译](../history/system/2026-10-20-function-item-source-translation.md)已完成25根观察：25项 Charon 抽取成功，最终为10项正常生成、10项拒绝待语义验收及5项未决；其中三项在 compiler shim 来源审计停止，两项因未知外部定义 warning 被原输出协议拒绝。十项拒绝随后均经独立审查匹配精确预期诊断；固定 Lean 的三项 warning 拒绝控制已实际通过，12份实际生成模型及原 Spec 均已编译，68项公理查询完整匹配；iterator 仍依赖未证明的 any 公理，[独立语义正控](../history/system/2026-10-22-function-item-semantic-proofs.md) 已完成已有生成模型的全部 61 条原定理：七组 Option 26 条、算术七条、三组 fallible 15 条及 custom 13 条。最新 Custom 单 case 的七条命令全部 exit 0，四模块编译、精确公理审计及前后检查完整通过，并经独立复核；旧 48 条保留历史引用、不计作本次新增。后续三项错误契约负控已完成：七条完整 Result 反例定理及精确公理查询通过，Option 取反、丢失加一／溢出、虚构状态增量的三个错误方程均经原始命题与独立语义审查确认拒绝；11 条命令及前后校验完整结束，历史 61 条不重复计数。三项[闭包入口续作](../history/system/2026-10-20-function-item-source-translation.md#三项闭包入口续作与独立复核)已完成来源和翻译复核；最新[闭包模型检查](../history/system/2026-10-22-function-item-semantic-proofs.md#无捕获闭包证明与捕获模型类型失败)新增四条 closure 全域定理及精确公理审计，连同旧 61 条共 65 条工具夹具局部定理，覆盖 12 个正控 Rust 根及算术依赖。captures 原样模型实际出现 FnOnce／FnMut／twice 三处返回接口类型错误，未计作语义负控通过；原全域规格保留。七条命令及前后校验完整结束，独立完整性与语义复核通过。最新[捕获专化候选严格构建](../history/system/2026-10-22-function-item-semantic-proofs.md#捕获专化候选严格构建成功)仅清理未使用 helper 后，Charon release bins、17 项分类测试、Aeneas／AdapterFixture 构建及四项动态链接检查均实际通过；13 条命令及前后校验完整结束，独立完整性与终态范围复核通过。接受范围仅为未资格候选构建及分类测试，AdapterFixture 未执行、专化来源与完整语义未验收；原失败收据保持。最新[捕获专化原始 LLBC 收集](../history/system/2026-10-22-function-item-semantic-proofs.md#捕获专化原始-llbc-收集成功)补齐预设前置参数后，三条命令全部 exit 0；生成 175,248 字节原始 LLBC，has_errors=false、完整选项及实际调用向量精确匹配，独立终态复核通过。只读图观察已定位真实专化关系。最新[来源审查正控](../history/system/2026-10-22-function-item-semantic-proofs.md#捕获来源审查正控的合成局部位置拒绝)已在修复 TrackCaller 属性解码后重跑；两个正控均在编译器合成 tupled_args 的 0:0 位置被拒绝，38 项反控及两项辅助观察全部未运行。完整失败证据与直接生成来源已复核，限定合成位置修复通过独立静态审查，尚未实际执行；来源图、Aeneas／Lean 与语义验收仍开放。原配置失败和路径差异记录保留。完整 13 根计划仍缺 captures，iterator 未知 any／原 warning 与工具封存／完整资格继续开放。原中断收据和失败尝试保持原状态。[REF 重验](../history/system/2026-10-17-reference-source-closure.md)和 [OW 完整源码与初始化叶子](../history/system/2026-10-17-object-wait-source-closure.md) 的限定结论保留，完整 OW 仍在工具边界失败、14 个 OW 负控未运行。required 注册、激活兼容与完整构造链未完成，检查点完整 required 已在独立固定候选结束为 REJECTED，wait-core／REF 通过限定范围，OW 在 Aeneas 生命周期约束处失败且未进入 Lean，终态见 [main 集成记录](../history/system/2026-10-25-runtime-checkpoint-integration.md)；feature 元数据仍 REJECTED，15 项父义务及六个激活子依赖全部 OPEN，M08 未完成。仅以前置核实直接相关审计为门槛；M07/T00、M14/T00 完整生态审计保持未完成（2026-10-26 起按 ADR-0013 决策 6 暂停，见对应任务行），最新独立审计见 [剩余审计收敛](../history/system/2026-10-15-audit-convergence.md#glibc-原生身份与构建选项)。
- main 前批[真实 Owner 停止回执与结算证明](../history/system/2026-10-22-owner-receipt-proofs.md)：新增 15 条全域辅助定理已通过严格编译、公理查询与独立复核。后续真实 Rust 负控重新提取完整基线并重验旧取消五条／回执 15 条；四个精确源码变异的八条完整返回值反例、按模型计数的 20 项公理审计，以及对应原 refinement 拒绝均完成独立核对，限定四项语义负控通过。42 条命令与前后校验完整结束；原失败及 PENDING 收据保留，下游 frame／终态不重复计作单独拒绝。实际 capture／预算／调用组合及全部父义务仍开放；本批无新增生产 Rust、运行时或完整形式化验收。
- main 前批[main 进展检查点](../history/system/2026-10-25-shared-group-main-checkpoint.md)：system PR #3 已合入并回读 `main@70a8db653ec25a17da65385dc1b98294b05f73da`，合并树与候选相同；协调记录见 build PR #49。新 Rust／格式／主机 lint 通过；完整 Python 套件失败、缓存／镜像前置缺失、时序复验及正式门未完成均按实际结果保留，合并不关闭 M08。
- main 既有漂移（2026-10-26，America/Los_Angeles）：[清单漂移复核与 feature-gate 测试错误根因](../history/system/2026-10-26-main-drift-review.md)。kernel-state 的 7 个共享线程 static、unsafe 清单的 3 个文件，以及 serial-policy／supervisor 两份并发复核的 8 个前置清单摘要，均先按现行源码复核再修复；三项检查器与 22 份复核绑定全部通过，宿主检查 PASS，完整 Python 3,044 项仅余该一项既有错误，PR #33 按授权合入 `main@c16a765`。按用户决定，`test_feature_gate` 错误暂不修，只记录根因与修复条件：`features.json` 中 `fully_proved` 的 `ObjectPool::activate` 范围（旧 OW-13）仍指向 `lifecycle.rs`，而 `84726cd` 已把它迁到 `activation.rs` 并改为每核 receipt。feature 仍 REJECTED，激活迁移仍 OPEN。
- 本阶段范围：聚焦审计/并发契约与运行时/多核实现；E03、E05/E06 暂缓，已有结果保留，详见 [当前推进顺序](../../plans/system.md#当前推进顺序)。这不关闭尚未完成的实验或完整里程碑。
- 项目键：`system`；实现仓库：`casxi-system`；工作状态：IN PROGRESS。
- 里程碑/任务定义的唯一来源：[System 计划](../../plans/system.md)；外部 ID 与同步边界：[Linear 登记](../linear.md)。
- 已验收轮询基线：本地 `feat/platform-services@1a9d45ddf118391e1e4596c6b7bae9fe18dd633c`；747 Rust/5 固件/493 Python、九种构建和五次 QEMU PASS，限定栈 QUALIFIED、最坏界 NOT_PROVEN。精确 RP1 EL0 候选三次独立网络冷启动、六轮既有回归、正常交接及故障隔离 PASS，见 [RP1 网络实机验收](../history/system/2026-10-11-rp1-netboot.md)。该次发布记录为 `4d9ac9f535c0465b21d1a9053061c6151aa95475`。此前源码 checkpoint 已经 [system PR #2](https://github.com/erthoaers/casxi-system/pull/2) 合入远端 main `75dd5e11f82a89ba935534de4648a03dbfad9b9e` 并回读；本地已同步相同源码树。该合并不授予新的实机或完整形式化验收。
- 内核形式化已列为持续主目标，以独立编号的形式化里程碑序列 system/V00–V09 与 M00–M20 功能路线并行；采用 Lean 4 + Charon/Aeneas 的实现证明主线，V06 将提案、独立规格、依赖追踪与功能准入纳入开发；Verus 比较仅保留历史，真实等待状态已通过同包源码精化与组合验收，见 [架构契约](../../docs/architecture/kernel-formal-verification.md)、[ADR-0008](../../docs/decisions/0008-kernel-formal-verification.md) 和 [首阶段记录](../history/system/2026-10-11-kernel-formal-baseline.md)。M14 的设备端 Lean/Lake 能力保持独立。
- 形式化既有 main 合并：已于既有记录经用户批准，通过 [system PR #1](https://github.com/erthoaers/casxi-system/pull/1) 合入至 `2d64c78516779885d8200a4d5fe02430372b5b2f`；合并树与撤销 CI 后的候选 dbfe3c8 一致。该合并不关闭尚未完成的新工具资格、完整 required/feature 或 `system/V00/T02`、`system/V00/T04`、`system/V00/T05`，精确记录见 [停止点与合并](../history/system/2026-10-12-formal-validation-stop-point.md#用户批准后的-main-合并)。

- 已验收中断基线：本地 `c8a091f63be6227c43aa78ac1636ed6591158aa2`；767 Rust/5 固件/496 Python 及完整软件门 PASS，同一镜像三次独立网络冷启动、27 次捕获/24 次消费/3 次故障丢弃 PASS。M04/T06 与 M06/T03 的既定单核范围结案，限定栈仍 QUALIFIED / 最坏界 NOT_PROVEN，见 [RP1 中断验收](../history/system/2026-10-11-rp1-interrupts.md)。T04 的后续文件/块服务验收见下文。

## 功能里程碑状态

| ID | 工作状态 | 验证结果 | 当前范围与缺口 |
| --- | --- | --- | --- |
| system/M00 | COMPLETE | PASS | QEMU 启动/回显/BRK，限定模拟范围 |
| system/M01 | COMPLETE | QUALIFIED | 固定 icount/主机通过；原宿主时间派生模式 FAILED，根因待查，不代表硬件时序 |
| system/M02 | COMPLETE | PASS | QEMU 返回型 IRQ/GPR/栈/FP 禁用；不含 EL0/抢占/完整 FP 切换 |
| system/M03 | COMPLETE | PASS | 限定主机/QEMU FDT/页堆/权限，高 PA；cache-off 与低 128MiB 池 |
| system/M04 | IN PROGRESS | QUALIFIED | 有限探针、完整内核/RAM/cache、内部 PCIe 与 RP1 BAR/SYSINFO、GPIO17/27 临时回环均有三次冷启动通过；RAM 限边界采样，UART/RP1 EL0 交接及设备 IRQ 已通过；T07 板级诊断未完成 |
| system/M05 | COMPLETE | QUALIFIED | T00–T11 既定单核范围完成，软件门及新候选三次实机冷启动/六轮完整回归 PASS；追踪/溢出与真实计数器入口通过。限定栈审查 QUALIFIED、最坏界 NOT_PROVEN；PERF-01 完整物理比较及 SMP 另验 |
| system/M06 | COMPLETE | QUALIFIED | T00–T05 既定单核范围完成；EL0 服务/驱动/持久文件与有界更新恢复通过软件及实机门。八次新冷启动、五处断电、两次正常关机 PASS；栈最坏界 NOT_PROVEN，通用包分发、SMP/完整运行时另验，见 [恢复验收](../history/system/2026-10-11-service-recovery.md) |
| system/M07 | IN PROGRESS | QUALIFIED | 初始 CRT/TLS、授权堆、newlib 分配／所选数学／格式化／文件／标准流及正常／立即退出通过模拟和 Pi 5；初始 C sysroot 双次重建一致。初始线程 Rust std 集合／文件／流／时间及 C++ 容器／析构通过；C++ sysroot 的 1,694 文件重建一致。完整审计、一般入口、独立 SDK 和 Go 切片仍开放 |
| system/M08 | IN PROGRESS | QUALIFIED | 146 项静态（本批新增三项）；固定域调度/预算/停止/ASID 复用与[预创建共享线程整组回收](../history/system/2026-10-12-parallel-threads.md) 已验；[Pi 5 固定映射四核](../history/system/2026-10-12-pi5-smp.md) 三次冷启动通过。[共享组 fault/cancel](../history/system/2026-10-16-shared-group-stop.md) 原生矩阵通过、正式证明 OPEN；动态运行时创建、完整竞争/共享撤权与板级应用负载仍开放 |
| system/M09 | PLANNED | NOT RUN | 文档、作业与 GUI 桥接；实现/运行验收未开始 |
| system/M10 | PLANNED | NOT RUN | POSIX/GNU、shell 与 Linux 兼容；实现/运行验收未开始 |
| system/M11 | PLANNED | NOT RUN | 动态装载与插件；实现/运行验收未开始 |
| system/M12 | PLANNED | NOT RUN | 网络与 TLS；实现/运行验收未开始 |
| system/M13 | PLANNED | NOT RUN | 桌面应用框架；实现/运行验收未开始 |
| system/M14 | IN PROGRESS | QUALIFIED | T00/T01 的固定 Python、Lean/Lake 主机参考通过实际构建、运行和错误证明拒绝；完整库集/目标依赖与设备链路未完成 |
| system/M15 | PLANNED | NOT RUN | 通用内核机制与常驻系统；现有 EL0 能力仍由串口诊断控制器以固定容量运行，常驻拓扑与通用机制未开始 |
| system/M16 | PLANNED | NOT RUN | Pi 5 设备平台与 DMA；Pi 5 DMA、USB、显示、温控、熵与 RTC 均未实现 |
| system/M17 | PLANNED | NOT RUN | 工程质量门与验证基建；三仓无 CI 与远端保护，Pi 5 上电与发布为手工流程 |
| system/M18 | PLANNED | NOT RUN | 持久化、包与更新安全；现有持久化为 M06 的有界快照与 A/B 映像选择 |
| system/M19 | PLANNED | NOT RUN | 主机集成、交换与采集；后期范围，未启动 |
| system/M20 | IN PROGRESS | QUALIFIED | 测试体系 Rust 化，见 [ADR-0013](../../docs/decisions/0013-system-rust-test-tooling.md) 与 [Rust 改写方案](../history/system/2026-10-26-rust-test-rewrite-plan.md)：阶段 0（T00）与阶段 1（T01，工具 crate 与 `uart_service` 导入链试点）完成，阶段 2（T02，套件与主机测试）与阶段 3（T03，校验器）进行中；阶段 2–4 期间 M07/T00、M14/T00 生态审计暂停，有界配置冻结 M07/T05、M14/T08 同受此约束 |

## 形式化验证里程碑状态

| ID | 工作状态 | 验证结果 | 当前范围与缺口 |
| --- | --- | --- | --- |
| system/V00 | IN PROGRESS | QUALIFIED | wait core、实际 Thread 初始化/写回、CONTROL 查找与真实等待 wrappers 曾在历史候选上通过 Lean 源码精化和本地 required 门；当前门状态见 system/V07 行。通用权限/衰减、完整生命周期与干净 bootstrap 仍开放；CI 复现移至 V07/T05 |
| system/V01 | PLANNED | NOT RUN | 权限、共享等待、IPC 与预算的实际顺序精化及组合安全 |
| system/V02 | PLANNED | NOT RUN | 内存、架构/用户边界、设备撤权与顺序系统安全 |
| system/V03 | IN PROGRESS | QUALIFIED | T06 已实际探测 IRQ、guard 与原子发布：工具/ISA 缺口明确，7 条寄存器块定理及源码负例通过；仍无共享或 IRQ 原语的完整对应，SMP/弱内存/跨核回收与联合门开放 |
| system/V04 | IN PROGRESS | QUALIFIED | T00 生产编译/ABI/链接/unsafe/工具来源契约与真实方法探测已验收；T01 源码/二进制对应、T02 发布证明包及 T03 声明闭包仍开放 |
| system/V05 | COMPLETE | PASS | T00 历史同源选型、T01 REF required 与 T02 实际状态连接分别验收；Lean+Aeneas 三目标完整门及真实等待组合通过，活动比较工程已归档，见 [最终收据](../history/system/2026-10-11-proof-development.md)；不外推其它 Rust/unsafe/SMP 范围。PASS 只对历史候选成立，当前门状态与工具再资格见 system/V07 行 |
| system/V06 | COMPLETE | PASS | [开发规范](../../docs/governance/proof-development.md)、[提案模板](../../templates/feature-proposal.md)、需求/依赖登记、未证明变化拒绝与 [SYS-WAIT-001](../../docs/proposals/object-wait.md) 本地端到端门均通过；仅验收既定本地流程；本轮 CI/远端保护已撤销，后续统一配置与完整验收按 V00/T02 另列（2026-10-31 起该 CI 部分由 V07/T05 承接，见 [迁移对照](../../plans/id-migration.md#2026-10-31-计划缺口补充)）；当前门状态见 system/V07 行 |
| system/V07 | PLANNED | NOT RUN | 主线证明门恢复与工具再资格。当前 main 上完整 required 与 feature 门为 REJECTED：object-waits 在 Aeneas 提取阶段失败，激活迁移后的登记路径与规格未更新，见 [main 集成](../history/system/2026-10-25-runtime-checkpoint-integration.md) |
| system/V08 | PLANNED | NOT RUN | 并发与 AArch64 系统语义后端资格；现有低层后端不能表达 DAIF、acquire/release 与独占对指令 |
| system/V09 | PLANNED | NOT RUN | 时间界与进展；栈最坏界、WCET、公平性与最终排空尚无证明 |

## 已执行任务

未列出的计划任务一律 PLANNED / NOT RUN。状态只覆盖下列任务定义，原 M05-E 的剩余工作迁入 T05–T08，原 E 不再另维护一份活动状态。

| Task ID | 工作状态 | 验证结果 | 证据与边界 |
| --- | --- | --- | --- |
| system/M04/T00 | COMPLETE | PASS | 最小 EL2/UART 三轮冷启动及新鲜回显，见 [Pi 5](../history/system/pi5.md) |
| system/M04/T01 | COMPLETE | PASS | EL1/FDT 独立有限探针三轮，见 [Pi 5](../history/system/pi5.md) |
| system/M04/T02 | COMPLETE | PASS | GIC/物理 IRQ/异常返回独立有限探针三轮，见 [Pi 5](../history/system/pi5.md) |
| system/M04/T03 | COMPLETE | PASS | MMU/有界分配旧探针三轮；cache-off、32KiB 页池/8KiB 堆及高 RAM 一页，见 [Pi 5](../history/system/pi5.md) |
| system/M04/T04 | COMPLETE | PASS | 第四候选三次独立冷启动、每次两轮完整固定负载 PASS；单 CPU/cache-off/低 128MiB 池，限定栈审查 QUALIFIED、不证明最坏情况上界，见 [实机记录](../history/system/2026-10-09-kernel-hardware.md) |
| system/M04/T05 | COMPLETE | PASS | 全 bank/cache-on 精确候选三次 Pi 5 冷启动、六轮完整负载通过；高地址页表/数据/栈及完整 free 基线核对 PASS；数据限 bank 边界采样，栈仍 QUALIFIED/最坏界未证明，见 [完整 RAM 记录](../history/system/2026-10-09-full-ram.md) |
| system/M04/T06 | COMPLETE | PASS | 实际 PCIe/ranges/复位/时钟、BAR/SYSINFO、GPIO17/27 与 legacy INTA 261 三次冷启动；[设备 IRQ 与故障排空](../history/system/2026-10-11-rp1-interrupts.md) 27 次 capture/24 次 consume/3 次 discard 通过。SoC UART 与 RP1 分开，普通协议已交接 EL0；首次 DMA 另验 |
| system/M05/T00 | COMPLETE | PASS | 持久对象/诊断，见 [用户态历史](../history/system/userspace.md) |
| system/M05/T01 | COMPLETE | PASS | 动态资源/EL0 隔离限定范围，四个固定链接域、每域 88 页、每进程单线程；见 [用户态历史](../history/system/userspace.md) |
| system/M05/T02 | COMPLETE | PASS | 完整整数/TLS/FP/SIMD 上下文，限定单核，见 [用户态历史](../history/system/userspace.md) |
| system/M05/T03 | COMPLETE | PASS | 单核调度/join/四域父子总额度；受信控制器显式创建/清理，见 [调度历史](../history/system/scheduling.md) |
| system/M05/T04 | COMPLETE | PASS | Thread/Endpoint 权限、标量 ABI v0 与双字 call/receive/reply 子范围；见 [IPC 历史](../history/system/ipc.md) |
| system/M05/T05 | COMPLETE | PASS | 单核通知、时间/截止、跨通知/call/receive/join 的身份、进程额度/控制预留、受权取消与结算后唤醒；主机和实际 EL0 混合场景、代次/退出/容量回收通过，见 [共享等待验收](../history/system/2026-10-09-shared-waits.md)。限定栈审查 QUALIFIED；集成候选的 Pi 5 混合回归 PASS；SMP、一般多对象等待及 IRQ 生产者不在本门 |
| system/M05/T06 | COMPLETE | PASS | 单核 copy/move 接收事务、衰减/回滚/撤权排空、主体节点预约与控制容量；651 Rust、5 固件夹具、423 Python、五次 QEMU/50 个新增场景通过。栈 QUALIFIED；集成候选 Pi 5 六轮回归 PASS，见 [权限消息验收](../history/system/2026-10-10-capability-transfers.md) |
| system/M05/T07 | COMPLETE | PASS | 有界 Frame 权限、全部可写别名（含直接映射）封存、描述符/背压/控制取消与撤权/退出回收；668 Rust、5 固件夹具、432 Python、五次 QEMU/90 次预期用户故障通过。栈 QUALIFIED；集成候选 Pi 5 六轮回归 PASS，见 [共享缓冲验收](../history/system/2026-10-10-shared-buffers.md) |
| system/M05/T08 | COMPLETE | PASS | 单核已送达同步 call 的唯一预算源、八条边的深度上限与环拒绝、有界优先级传播、原作用域/类别计费及回复/取消/超时/死亡归还；主机与九类实际 EL0 场景通过，见 [同步预算验收](../history/system/2026-10-10-synchronous-budgets.md)。栈 QUALIFIED；集成候选 Pi 5 六轮回归 PASS；SMP、每核额度包和异步 Job 仍未验 |
| system/M05/T09 | COMPLETE | PASS | 实际 EL0 Rust root 解析只读包中的静态 ELF，受权标量装载、代码缓存发布、三个子进程及精确 W^X 故障和回收；674 Rust/5 固件夹具/444 Python、五次 QEMU 通过，见 [静态引导验收](../history/system/2026-10-10-static-bootstrap.md)。栈 QUALIFIED、集成候选 Pi 5 六轮 root 装载回归 PASS |
| system/M05/T10 | COMPLETE | PASS | QEMU virt 真实 EL0 PL031 驱动、白名单 Device 页、IRQ/原生等待/屏蔽重启、pending 强杀/旧 epoch/洪泛与撤权；三次 virt/六轮设备负载通过，physical-entry/Pi 5 catalog 不可用。见 [设备授权验收](../history/system/2026-10-10-device-authority.md)，栈 QUALIFIED；Pi 5 实机确认 catalog UNAVAILABLE，用户态板级驱动由 M06/T03 验收 |
| system/M05/T11 | COMPLETE | PASS | 实际 EL0 客户/服务的队列→阻塞→借预算→抢占强杀→撤权→同命名空间重启→资源恢复；518 源文件、685 Rust/5 固件夹具/467 Python、五次 QEMU 加两次 pseudo-TTY 完整回归通过。追踪及溢出/原始计数器入口通过，见 [联合生命周期与上板准备](../history/system/2026-10-10-channel-lifecycle.md)。栈 QUALIFIED；[Pi 5 三次冷启动/六轮联合回归](../history/system/2026-10-10-channel-hardware.md) PASS，完整性能比较另验 |
| system/M06/T00 | COMPLETE | PASS | 实际 EL0 拓扑/epoch/权限、App/Session/Job 范围、结果未知、同一账本异步 CPU 计费、就绪退避及 supervisor 故障清理通过。699 Rust/5 固件夹具/471 Python、五次 QEMU/十轮新服务门；栈 QUALIFIED、[Pi 5 六轮回归 PASS](../history/system/2026-10-10-gpio-uart-hardware.md)，见 [服务监督验收](../history/system/2026-10-10-platform-supervision.md) |
| system/M06/T01 | COMPLETE | PASS | 独立 EL0 文件服务与真实 IPC、授权目录/只读包/tmpfs、短 I/O/配额/替换/取消/重启回收通过；717 Rust/5 固件/475 Python、五次 QEMU 十轮文件服务；栈 QUALIFIED，[Pi 5 六轮回归 PASS](../history/system/2026-10-10-gpio-uart-hardware.md)，见 [文件服务验收](../history/system/2026-10-10-file-services.md) |
| system/M06/T02 | COMPLETE | PASS | 实际 EL0 会话流、原生等待/背压/取消/EOF、单调时间及不可用挂钟/熵，监督者故障引用排空；726 Rust/5 固件/479 Python、五次 QEMU 与两次完整 pseudo-TTY 通过；栈 QUALIFIED，[Pi 5 六轮回归 PASS](../history/system/2026-10-10-gpio-uart-hardware.md)，见 [标准流验收](../history/system/2026-10-10-session-streams.md) |
| system/M06/T03 | COMPLETE | PASS | 已支持单核 UART/RP1 普通驱动在 EL0，唯一 owner/正常交接、通知权限、设备 IRQ、故障停机/排空/永久隔离及回收通过；[三次网络冷启动](../history/system/2026-10-11-rp1-interrupts.md)。栈 QUALIFIED、未启用 DMA，首次 DMA 的隔离/一致性/引用排空仍为前置门 |
| system/M06/T04 | COMPLETE | PASS | [持久文件与块服务验收](../history/system/2026-10-11-persistent-files.md)：独立 EL0 文件/SD/VirtIO、15 次真实 QEMU 块启动、10 次 Pi 5 冷启动与 20 轮既有回归；六处断电、在途故障/取消/损坏及有界容量门通过。栈 QUALIFIED；不外推 Pi 5 DMA、缓存开启卡、SMP 或通用文件系统 |
| system/M06/T05 | COMPLETE | PASS | [服务恢复验收](../history/system/2026-10-11-service-recovery.md)：版本化包/文档及权限分离，实际 ELF 健康确认/失败回退，五处断电后的字节恢复，保存→停算→排空→power-ready；26 次恢复模拟、八次新 Pi 5 冷启动。栈 QUALIFIED，不外推任意包安装或整机升级 |
| system/M07/T00 | IN PROGRESS | QUALIFIED | 按 [ADR-0013](../../docs/decisions/0013-system-rust-test-tooling.md) 决策 6 在 system/M20 阶段 2–4 期间暂停，有界部分移至 M07/T05；已有成果：已固定 [GCC／宿主来源](../history/system/2026-10-13-provider-selection-fixture.md)、[Perl DBM／crypt](../history/system/2026-10-13-host-dbm-compiler-flags.md)、[Texinfo 提供库](../history/system/2026-10-13-texinfo-audit-scope.md)、[LLVM 运行库配置交接](../history/system/2026-10-13-runtime-configuration-handoff.md)及[Go 七种构建模式与 GNU／LLVM 原生提供者交接](../history/system/2026-10-13-go-provider-tag-handoff.md)。完整 C++ 配置、static/shared 测试与 CRT／atomic 适配责任明确；Go 纯 Go／cgo 选择、外部链接规则、四个动态套件和单一 unwind／atomic 域已有明确端口责任。[Rust 原生目标／标准库配置](../history/system/2026-10-13-rust-native-configuration.md)已固定 14 项目标选项、三个 feature、七个测试入口及 15 处必需移植修改（8 处在固定源码下无法编译或链接）。[Go bootstrap](../history/system/2026-10-13-go-bootstrap-selection.md)已选定 go1.24.13 官方归档为两宿主外部二进制信任根并固定摘要、静态工具与跨归档一致性；[glibc 配置图](../history/system/2026-10-13-glibc-native-configuration.md)已固定三元组识别、Hurd 式端口目录、ABI 身份、启动向量、加载器与 NPTL 内核接口并经独立复核修正。[Rust unix 条件处置](../history/system/2026-10-13-rust-unix-conditions.md)已在整 crate 模块树（646 文件、Casxi 下编译 192 个）内按记录的目标选项评估 69 文件中全部 938 处 cfg 站点与 42 处 `cfg_select!`，经独立复核修正：被包含代码引用的 26 处排除与 1 处排空模块全部映射到已记录的参数捕获／线程／当前可执行文件／OS 扩展模块移植修改，12 处默认臂有显式处置，并测得 323 个 libc 符号面。[glibc 桩处置](../history/system/2026-10-13-glibc-stub-dispositions.md)经独立复核修正后把 358 个桩名（355 个公开接口）机械分为复用通用实现 83／消费者要求原生实现 173／仅 POSIX 要求 38／变体 24／保留不支持 40，并记录实际失败行为、每个复用文件的桩依赖与 Linux 参考；[Linux 层处置](../history/system/2026-10-13-glibc-linux-layer-dispositions.md)已把 128 个 Linux 层头文件分为通用对应 58／占位替换 2／通用源需要 7／CPython 包含的 Linux 专有接口 4／排除 57，并把线程库 31 处系统调用站点（67 处出现）映射到原生原语，[九项接口选择](../history/system/2026-10-15-glibc-linux-layer-decisions.md)已确定，初始不提供优先级继承互斥。[剩余审计收敛](../history/system/2026-10-15-audit-convergence.md)已规定 58 行通用头／24 项替换 ABI 与线程调用、亲和性／详细调度契约，libc 配置采集和真实源码对应工具已通过宿主资格。七组原生共享声明／存储／链接规则已规定，固定编译器的原生目标 JSON 查询通过；最低十一种记录的 50 个叶字段与正反验收已定义，六种模式的声明编译／独立字段库存通过。glibc 私有 ABI note／符号版本／加载器与缓存身份及 16 项配置选择已有九组正反验收，均按 SPECIFIED_NOT_RUN 交接；完整原生 libc／补充测试对应、平台数据生成／安装、完整工具链依赖／许可、发出 helper／OpenMP 互操作及系统环境仍开放；已审清的适配可按 SPECIFIED_NOT_RUN 交接。实际原生生态构建未运行，通用上游算法不逐函数重审；共享 libffi 回调八组契约、48 导出／十族接口、raw 适配及选中运行器／160 行原生测试交接已规定；精确原生 configure／Libtool／源码选择补丁和生成输入归属亦已规定；两族派生宏来源／通知要求亦已规定；原生后端／board 未实现，ctypes Python 包已有来源与测试对应，选中原生调用／回调的十一组适配与正反验收已规定；选中存储／缓冲区八组契约及 clone 清理补丁亦已规定；类型／布局／转换／模块九组交接及完整存储真值补丁亦已规定；完整 _ctypes 入口／配置／测试已合并对应，共享提供者／工具仍开放；mmap 两核心文件与 63 个测试已对应，12 组 VM／缓冲／失败验收和四项移植责任已规定，原生实现未验 |
| system/M07/T01 | IN PROGRESS | QUALIFIED | 初始 CRT/TLS、授权页面／newlib 堆、共用原生启动已验；CRT break 容量对齐既有八页授权，内核配额不变；[C stdio／标准流与退出](../history/system/2026-10-12-native-stdio.md) 接入真实服务、16 KiB 栈及回调／析构／刷新，模拟与 Pi 5 通过；[新增线程元数据准入](../history/system/2026-10-12-thread-admission.md) 已绑定预算并保留进程资源；[共享页表双线程](../history/system/2026-10-12-thread-groups.md) 已在单核验证独立栈／TLS／完整上下文和整组回收；[标量三线程创建／join／退出](../history/system/2026-10-12-thread-api.md) 在单核实际运行，首线程退出保留进程权限，准入失败不留半成品；[预创建线程跨核执行](../history/system/2026-10-12-parallel-threads.md) 已验，动态并行创建仍开放；M07/T05 有界配置冻结、M15/T00 常驻拓扑、一般应用入口和独立 SDK/sysroot 仍开放 |
| system/M07/T02 | IN PROGRESS | QUALIFIED | [newlib 分配器](../history/system/2026-10-11-native-libc.md)、[所选数学／浮点环境](../history/system/2026-10-12-native-math.md) 和 [C 格式化／文件／标准流](../history/system/2026-10-12-native-stdio.md) 已运行于 EL0 并完整回收；[初始线程 Rust std](../history/system/2026-10-12-native-rust.md) 的集合／文件／时间及退出已验；[C++ 容器／析构](../history/system/2026-10-12-native-cpp.md) 已验；Go 切片已拆至 M07/T06，T01 一般入口前置门仍开放 |
| system/M08/T00 | COMPLETE | PASS | [当前本地并发审计关闭](../history/system/2026-10-13-concurrency-scope-closure.md)：二十份完整源码及实际调用组合审查，涵盖 scalar ABI、串口入口、SMP 持续路径和支持的 feature/bin/镜像生产组合；83 个旧开放项有具名解析。143 静态／911 unsafe 库存用于查漏，不代替语义论证。第三方运行时审计仍属 M07/M14；新增并行准入前须更新契约，未授予一般运行时或实机验收 ；[合并等待状态差异复核](../history/system/2026-10-13-runtime-audit-checkpoint.md)与二十份绑定通过，历史冻结范围结论保留；[本次新增取消路径](../history/system/2026-10-22-shared-thread-cancellation.md) 只作增量条件审阅，未刷新全仓结论；[本次真实故障路径](../history/system/2026-10-22-shared-thread-fault.md) 同样只作增量条件审阅；完整证明门另列未通过；main 的 [共享组关闭增量](../history/system/2026-10-16-shared-group-stop.md) 保留当时 146 项声明及 20 份绑定的直接语义复核，人工结论仍有条件，不外推本轮合并源码；[合并后清单漂移复核](../history/system/2026-10-26-main-drift-review.md) 补齐取消／故障实验的 static 与 unsafe 所有权并按复核刷新两份并发清单的前置摘要，仍只是增量条件审阅，不授予并行准入 |
| system/M08/T01 | IN PROGRESS | QUALIFIED | [集成多核](../history/system/2026-10-12-integrated-smp.md) 已验；新增 [EL1/EL2 平台绑定与 Pi 5](../history/system/2026-10-12-pi5-smp.md)，1/2/4 核、两种 TCG、启动失败与持续进展通过；固定映射 CPU0 连续轮询控制台，次核独立 IRQ/计时/WFI。T00 历史冻结源码契约已关闭；本任务完整验收按当前推进顺序及自身依赖复核，checkpoint 合并不关闭剩余范围 |
| system/M08/T02 | IN PROGRESS | QUALIFIED | 固定域迁移/通知、[标量等待](../history/system/2026-10-12-parallel-ipc.md)、[可复用停止](../history/system/2026-10-12-reusable-stops.md) 和 [类别/线程预留](../history/system/2026-10-12-parallel-reservations.md) 已验；[饱和后预留进展](../history/system/2026-10-12-parallel-saturation.md) 57 个成功周期通过；[已送达调用的并行转借](../history/system/2026-10-12-parallel-lending.md) 76 条全撤回。[运行中借用者停止](../history/system/2026-10-12-remote-borrower-stop.md) 13 次原生取消通过；[捕获后 SVC 竞争](../history/system/2026-10-12-scalar-stop-races.md) 13 次通过；[共享根四线程](../history/system/2026-10-12-parallel-threads.md) 的原子数据/完整上下文/迁移已验；新增 [整组取消实验](../history/system/2026-10-22-shared-thread-cancellation.md) 已有真实停止／结算的限定 QEMU 证据，尚无正式证明准入；[真实故障实验](../history/system/2026-10-22-shared-thread-fault.md) 已验证 fault→精确停止→原 grant 结算；动态创建（跨核部分由 M08/T07 验收）、多条 teardown 和完整竞争仍开放；另保留 main [共享组原生故障／取消](../history/system/2026-10-16-shared-group-stop.md) 的精确停止、迟到确认与一次结算模拟证据，正式证明仍开放 |
| system/M08/T03 | IN PROGRESS | QUALIFIED | [终止域逐核回收](../history/system/2026-10-12-parallel-retirement.md)、[锁外初始化与原子发布](../history/system/2026-10-12-domain-publication.md) 已接入；[实际换绑与再次回收](../history/system/2026-10-12-parallel-reuse.md) 验证 72 个新代次私有域，保留父／类别预算；[共享进程整组回收](../history/system/2026-10-12-parallel-threads.md) 已验，全部兄弟停止与引用排空后才释放。[整组取消实验](../history/system/2026-10-22-shared-thread-cancellation.md) 已检查捕获未结算时禁止退休，并沿用全核失效／清零；[真实故障实验](../history/system/2026-10-22-shared-thread-fault.md) 同样验证源及 remote 捕获未结算时禁止退休；任意共享撤权与完整终态并发仍开放；main [原生整组终止后回收](../history/system/2026-10-16-shared-group-stop.md) 的模拟结果保留，正式证明仍 OPEN |
| system/M08/T04 | IN PROGRESS | QUALIFIED | [固定映射四核前置](../history/system/2026-10-12-pi5-smp.md) 三次网络冷启动通过，实际 FDT/SMC/EL2、每核计时、缓存/栈及 192 次 SGI、9 次长回显通过；T03 完整门、板级应用调度与并发回收未闭合 |
| system/M14/T00 | IN PROGRESS | QUALIFIED | 按 ADR-0013 决策 6 在 system/M20 阶段 2–4 期间暂停，首个垂直样例的有界配置冻结移至 M14/T08；已有成果：[CPython 六项配置与 CApath 交接](../history/system/2026-10-13-runtime-configuration-handoff.md)已完成限定来源／接口核对；[原生 wheel tag 与 pip 准入](../history/system/2026-10-13-go-provider-tag-handoff.md)已交接为 SPECIFIED_NOT_RUN，含 3.14 必需的 `abi3t` 排除。provider 锁／生命周期／模块隔离、认证信任更新与 pip 信任组合、backend／样例图和包／GUI 依赖仍开放。ctypes Python 包的十文件／17 组语义、原生库名补丁与八项补充验收已规定，完整 _ctypes C 扩展与 mmap 已完成整体对应；标准库 56 模块／274 组语义已对应、233 必需模块未映射；locale／_locale 的类别快照、ABI 与缓冲适配及十一项补充验收已规定；日历／时间解析的缓存与 locale 适配及十项补充验收已规定；time／共享时间与截止契约及十项补充验收已规定，原生适配／执行仍 NOT_RUN；select／selectors 已规定等待／重试／所有权与两项移植要求，具体后端测试及九项补充验收仍 NOT_RUN；[分层分区](../history/system/2026-10-13-python-stdlib-partition.md)已按授权应用：249 行按机械规则绑定 909 个源文件与 1,251 个测试文件（含套件数据目录与自由线程套件），分为 NATIVE_EXTENSION 78／PLATFORM_CONDITIONAL 41／PURE_PYTHON_PLATFORM_CONSUMER 116／PURE_VALUE 6／FOREIGN 8，带六个行为 cluster 与关闭条件，`semantic_mapping` 不变；原生行深映射、41 行 508 处平台标记处置、消费者随记录关闭及 7 个无测试行验收仍开放；Lean 1,246 来源／150 家族／135 测试记录保留。完整 PAL、包安装／原生扩展及配置后的来源／许可／测试仍需完成，原生构建和运行未验收；共享 libffi 回调八组契约、48 导出／十族接口、raw 适配及选中运行器／160 行原生测试交接已规定；精确原生 configure／Libtool／源码选择补丁和生成输入归属亦已规定；两族派生宏来源／通知要求亦已规定；原生后端／board 未实现，ctypes Python 包已有来源与测试对应，选中原生调用／回调的十一组适配与正反验收已规定；选中存储／缓冲区八组契约及 clone 清理补丁亦已规定；类型／布局／转换／模块九组交接及完整存储真值补丁亦已规定；完整 _ctypes 入口／配置／测试已合并对应，共享提供者／工具仍开放；mmap 两核心文件与 63 个测试已对应，12 组 VM／缓冲／失败验收和四项移植责任已规定，原生实现未验 |
| system/M20/T00 | COMPLETE | PASS | ADR-0013 与计划任务已落地；casxi-system `work/m20-stage0@cc1879724950f0d31760ca95548730fee1d2579d`（PR #8 经用户批准合入 `main@6c248ba`）把测试约定改写为 Rust 布局、类别、依赖登记与 vendoring 规则及双跑替换规则，文档约定与 `xtask docs check` 接受 Rust 的 tests／suites／verifier 路径并保留过渡期 Python 路径，迁移映射新增 `rewritten`；`cargo xtask check --skip-python` PASS（收据 `20261026T074517Z`，SHA-256 `6f7c8239…`）。依赖候选核对与工具 crate 骨架属 T01 |
| system/M20/T01 | COMPLETE | PASS | [工具 crate 骨架与 QEMU 核心试点](../history/system/2026-10-26-m20-t01-qemu-core.md) 与 [运行时时钟套件改写](../history/system/2026-10-26-m20-t01-runtime-clock.md)：`casxi-tools`（qemu／serial／receipt／report／sha256／suites）、`cargo xtask suite`、入库依赖 `libc`、`platform/qemu-boot`、`kernel/runtime-clock`、`kernel/interrupts`、`kernel/foundations`、`kernel/user-execution` 、六个周期套件（`kernel/context-switch`／`scheduler`／`budget`／`join`／`quota`／`capabilities`）、`kernel/ipc`／`notifications`／`waits` 、`kernel/lending`／`transfers`／`sharing`、`services/bootstrap`、`kernel/devices` 与 `services/channel`／`platform-services`／`files`／`streams`／`uart-service` 共二十四个套件、`cargo xtask symbolize` 及 Rust 主机测试；各套件与 Python 版本在同一镜像上三次启动的收据在全部确定性字段一致；`system.platform.qemu-boot`、`system.kernel.runtime-clock`、`system.kernel.interrupts`、`system.kernel.foundations`、`system.kernel.user-execution`、`system.kernel.scheduling`、`system.kernel.joins`、`system.kernel.quotas`、`system.kernel.capabilities`、`system.kernel.ipc`、`system.kernel.notifications`、`system.kernel.waits`、`system.kernel.synchronous-budgets`、`system.kernel.capability-transfer`、`system.kernel.shared-buffers`、`system.kernel.device-authority` 功能文档落地；`work/m20-t01-qemu-core@67ce0f3` 经 PR #9 合入 `main@b39936e`，`work/m20-t01-runtime-clock@6fec8e7` 经 PR #10 按用户授权合入 `main@ad86ea4`，[中断套件改写](../history/system/2026-10-26-m20-t01-interrupts.md) `work/m20-t01-interrupts@446fd28` 经 PR #11 合入 `main@8f26122`，[基础设施套件与符号化器改写](../history/system/2026-10-26-m20-t01-foundations.md) 与 [用户态执行套件改写](../history/system/2026-10-26-m20-t01-user-execution.md) `work/m20-t01-foundations@4a20087`＋`a4391de` 经 PR #12 合入 `main@2179412`，[六个周期套件改写](../history/system/2026-10-26-m20-t01-cycle-suites.md) `work/m20-t01-cycles@df469a5` 经 PR #13 合入 `main@90cdfc3`，[IPC、通知与混合等待套件改写](../history/system/2026-10-26-m20-t01-ipc-waits.md) `work/m20-t01-ipc@3f84fec` 经 PR #14 合入 `main@a64f46d`（`kernel/ipc`／`notifications`／`waits` 三个套件与 `system.kernel.ipc`／`notifications`／`waits` 功能文档，含物理入口 profile），[同步预算、能力传递与共享页套件改写](../history/system/2026-10-26-m20-t01-lending-sharing.md) `work/m20-t01-lending@f20560a` 经 PR #15 合入 `main@47dd5f2`（`kernel/lending`／`transfers`／`sharing` 与 `system.kernel.synchronous-budgets`／`capability-transfer`／`shared-buffers` 功能文档），[服务层七个套件改写](../history/system/2026-10-26-m20-t01-services.md) `work/m20-t01-services@5ceeb10` 经 PR #16 合入 `main@14d474e`（`services/bootstrap`、`kernel/devices`、`services/channel`／`platform-services`／`files`／`streams`／`uart-service` 与 `system.kernel.device-authority` 功能文档；T01 共 24 个套件）。`uart_service` 试点目标达成；被替换的 Python 文件因 T02 其余 harness 仍导入而暂留，随 T02 各批删除并记 `rewritten` |
| system/M20/T02 | IN PROGRESS | QUALIFIED | 套件与主机测试替换：[第一批](../history/system/2026-10-26-m20-t02-runtime.md) `work/m20-t02-runtime@1de3c27` 经 PR #17 合入 `main@871e5aa`（`runtime/crt`／`stdio`／`rust-std`／`cpp-std` 与 `system.runtime.native-startup`／`c-stdio`／`rust-std`／`cpp-std` 功能文档，`Layer` 增事件规则与 echo 消息对），[第二批](../history/system/2026-10-26-m20-t02-threads.md) `work/m20-t02-threads@6c53aaf` 经 PR #18 合入 `main@ecfa447`（`kernel/threads`／`script-timing` 与 `system.kernel.threads` 功能文档），[第三批](../history/system/2026-10-26-m20-t02-boot.md) `work/m20-t02-boot@9617001` 经 PR #19 合入 `main@f014c9d`（`platform/boot-entry`／`physical-kernel` 与 `system.platform.physical-entry` 功能文档），[第四批](../history/system/2026-10-26-m20-t02-memory.md) `work/m20-t02-memory@31170fc` 经 PR #20 合入 `main@a5b36c2`（`kernel/memory` 与 `system.kernel.memory` 功能文档），[第五批](../history/system/2026-10-26-m20-t02-availability.md) `work/m20-t02-availability@6cf56a4` 经 PR #21 合入 `main@16838e4`（`services/rp1-availability`／`sdio-availability`／`storage-availability` 与 `system.services.rp1-service`／`sd-card-service` 功能文档），[第六批](../history/system/2026-10-26-m20-t02-media.md) `work/m20-t02-media@52f59f7` 经 PR #22 合入 `main@eb87073`（`services/persistent`／`recovery`），[第七批](../history/system/2026-10-26-m20-t02-smp.md) `work/m20-t02-smp@94fd5a1` 经 PR #23 合入 `main@90f3ef9`（`kernel/smp-probe`／`smp` 与 `system.kernel.smp-startup`／`integrated-smp` 功能文档），[第八批](../history/system/2026-10-26-m20-t02-parallel.md) `work/m20-t02-parallel@e4abd3d` 经 PR #24 合入 `main@b2c239b`（`kernel/parallel` 与 `system.kernel.parallel-dispatch` 功能文档），[第九批](../history/system/2026-10-26-m20-t02-parallel-docs.md) `work/m20-t02-parallel-docs@ade1e6d` 经 PR #25 合入 `main@16ab2a6`（parallel 其余五份功能文档与四个协议宿主测试模块），[第十批](../history/system/2026-10-26-m20-t02-full-ram.md) `work/m20-t02-full-ram@276a550` 经 PR #26 合入 `main@130d8f6`（`kernel/full-ram`／`gic-authority`），[第十一批](../history/system/2026-10-26-m20-t02-kernel-serial.md) `work/m20-t02-kernel-serial@541bad9` 经 PR #27 合入 `main@edddfb8`（`platform/kernel-serial`），[第十二批](../history/system/2026-10-26-m20-t02-channel-analyses.md) `work/m20-t02-channel-analyses@5c69836` 经 PR #28 合入 `main@c34a997`（`services/channel-baseline`／`channel-experiment` 与 `tools/src/stats.rs`），[第十三批](../history/system/2026-10-26-m20-t02-python-deletion.md) `work/m20-t02-python-deletion@c8ace39` 经 PR #29 合入 `main@5798114`（删除 60 个 Python 文件并重指向复核清单）；随后核心运行器库与周期套件的 Python 随 T04 删除，测试 `scripts/` 的宿主测试随 T03 迁移；每批双跑一致后删除 Python 并记 `rewritten` |
| system/M20/T03 | IN PROGRESS | QUALIFIED | 归档与校验器：[第一批](../history/system/2026-10-26-m20-t03-archive.md) `work/m20-t03-archive@d684561`（`fa78388`＋级联补充 `d684561`）经 PR #30 合入 `main@8dcdb4b`（`tools/src/archive.rs` 流式 tar／gzip／xz 读取，`tools/src/records` 公共模块与 `cargo xtask record`，`glibc_errno_abi` 校验器改写并迁入 `docs/records/runtime/glibc-errno-abi/`，绑定者沿链重固定）；[第二批](../history/system/2026-10-26-m20-t03-glibc-contracts.md) `work/m20-t03-glibc-contracts@c478bcc` 经 PR #31 合入 `main@672af2a`（ioctl／stack／scheduler 三个校验器改写并迁入 `docs/records/runtime/`，共享清单助手，绑定者沿链重固定）；[第三批](../history/system/2026-10-26-m20-t03-go.md) `work/m20-t03-go@e398b50` 经 PR #32 合入 `main@7424704`（Go 原生配置与 bootstrap 选择两个校验器改写并迁入 `docs/records/runtime/`，整档流式摘要扫描，hub 重固定）；[第四批](../history/system/2026-10-26-m20-t03-gnu-llvm.md) `work/m20-t03-gnu-llvm@f187608` 经 PR #34 合入 `main@a2a677f`（LLVM 配置、原生 provider 与 GNU 审计三个校验器改写并迁入 `docs/records/runtime/`，bzip2 单流解压与 SHA-512，绑定者沿链重固定）；[第五批](../history/system/2026-10-26-m20-t03-glibc-stubs.md) `work/m20-t03-glibc-stubs@c38bc85` 经 PR #35 合入 `main@cd6ed13`（`glibc_stub_dispositions` 规则引擎与 C 文本扫描器改写并迁入 `docs/records/runtime/`，hub 与 provider 审计重固定）；[第六批](../history/system/2026-10-26-m20-t03-rust-unix.md) `work/m20-t03-rust-unix@9d34dc3` 经 PR #36 合入 `main@1357cdd`（`rust_unix_conditions` cfg 评估引擎改写并迁入 `docs/records/runtime/`，`fancy-regex` 入库，stub 记录与 libc ABI 链重固定）；[第七批](../history/system/2026-10-26-m20-t03-stdlib-partition.md) `work/m20-t03-stdlib-partition@ebb0f96` 经 PR #37 合入 `main@ebb0f96`（`python_stdlib_partition` 分区引擎改写并迁入 `docs/records/runtime/`，宿主夹具测试由引擎契约绑定，两个 dispositions 记录与引擎契约、hub 重固定）；[第八批](../history/system/2026-10-26-m20-t03-glibc-native.md) `work/m20-t03-glibc-native@e0415f6` 经 PR #38 合入 `main@e0415f6`（`glibc_native_configuration`＋`glibc_platform_data` 改写并迁入 `docs/records/runtime/`，无根 tar 读取器，记录 `modules` 字段，两个 dispositions、libc ABI、stdlib 审计、ctypes、provider 审计、引擎契约与 hub 重固定）；[第九批](../history/system/2026-10-26-m20-t03-engine-contract.md) `work/m20-t03-engine-contract@1faab01` 经 PR #39 合入 `main@1faab01`（`engine_target_contract` 改写并迁入 `docs/records/runtime/`，常量表机械生成，zip 读取器，分区、cpython 原生配置、两个 dispositions 与 hub 重固定）；[第十批](../history/system/2026-10-26-m20-t03-lean-pal.md) `work/m20-t03-lean-pal@54c2f12` 经 PR #40 合入 `main@54c2f12`（`lean_pal_audit` 改写为四个 Rust 模块并迁入 `docs/records/runtime/`，toml 1.1.8 入库，引擎契约的 Lean 审阅输入改绑七个记录文件）；[第十一批](../history/system/2026-10-26-m20-t03-hub.md) `work/m20-t03-hub@529f792` 经 PR #41 合入 `main@280bf34`（hub 簇三个校验器改写为 Rust 并迁入 `docs/records/runtime/`，hub 的配置审阅改绑 Rust 记录文件）；[第十二批](../history/system/2026-10-26-m20-t03-layout.md) `work/m20-t03-layout@b5f9b53` 经 PR #42 合入 `main@32cf13c`（下划线兄弟文件改为子模块，文档检查强制子模块布局）；[第十三批](../history/system/2026-10-26-m20-t03-registry.md) `work/m20-t03-registry@d1fc82a` 经 PR #43 合入 `main@c937b0d`（`Record` 注册表与公共机制）；[第十四批](../history/system/2026-10-26-m20-t03-test-support.md) `work/m20-t03-test-support@0a4a205` 经 PR #44 合入 `main@501907a`（共享测试支持层，engine／gnu／hub 测试改写）；[第十五批](../history/system/2026-10-26-m20-t03-scheduler-name.md) `work/m20-t03-scheduler-name@9a121e9` 经 PR #45 合入 `main@232b499`（调度器契约校验器改名与单记录命名规则）；[第十六批](../history/system/2026-10-26-m20-t03-concurrency.md) `work/m20-t03-concurrency@a92b726` 经 PR #46 合入 `main@dd85444`（内核并发审阅移植为 22 份 Rust 记录）；[第十七批](../history/system/2026-10-26-m20-t03-glibc-mechanics.md) `work/m20-t03-glibc-mechanics@4593685` 经 PR #47 合入 `main@f21b9aa`（glibc 契约组采用公共机制、测试改写）；[第十八批](../history/system/2026-10-26-m20-t03-runtime-mechanics.md) `work/m20-t03-runtime-mechanics@25ef7c3` 经 PR #48 合入 `main@699627f`（stub／Go／rust-unix 组采用公共机制、测试改写）；[第十九批](../history/system/2026-10-26-m20-t03-build-seed-mechanics.md) `work/m20-t03-build-seed-mechanics@5d7f276` 经 PR #49 合入 `main@a6b4427`（build／seed 组采用公共机制、测试改写）；[第二十批](../history/system/2026-10-26-m20-t03-lean-partition-mechanics.md) `work/m20-t03-lean-partition-mechanics@3cb1053` 经 PR #50 合入 `main@38ce539`（Lean PAL／stdlib 分区组采用公共机制、测试改写）；[第二十一批](../history/system/2026-10-26-m20-t03-native-mechanics.md) `work/m20-t03-native-mechanics@fec0904` 经 PR #51 合入 `main@f61d087`（LLVM／provider／glibc-native 组采用公共机制、测试改写，`adapted!` 删除）；[第二十二批](../history/system/2026-10-26-m20-t03-cleanup.md) `work/m20-t03-cleanup@82e604f` 经 PR #52 合入 `main@bcdc1ac`（测试支持层收尾、testing.md、最终门禁通过）；随后其余 38 个校验器按"无归档→gz→xz／bz2→pyscan"顺序改写，每个随记录迁入记录布局并沿绑定链重固定，bzip2／toml／pyscan 依赖首次使用时入库 |
| system/M14/T01 | IN PROGRESS | QUALIFIED | 真实 Python 同源样例、Lake 原生构建/运行/任务/子进程、证明公理检查与错误证明拒绝通过；不含完整应用库集/资源压力，目标机 NOT RUN |
| system/V00/T00 | COMPLETE | PASS | [形式化契约](../../docs/architecture/kernel-formal-verification.md)、独立 wait 规范/投影及实际源码边界已核对；安全/活性/硬件/二进制义务分别登记，证明外层仍开放 |
| system/V00/T01 | COMPLETE | PASS | 原 wait core required 门已在最终三目标门中按自身工具身份重跑，13 项关键义务/36 个定理审计通过；新增 REF/OW 分别由 V05/V06 验收，CI/整核未验，见 [最终收据](../history/system/2026-10-11-proof-development.md)；历史门控/源变异证据保留 |
| system/V00/T03 | COMPLETE | PASS | 实际私有 Thread 构造、snapshot/apply 与 wait core 在同一 ObjectWait 提取工程中证明初始投影、不变式、双向 roundtrip 和无关字段 frame；OW-02 正向及写回破坏负例通过，见 [最终收据](../history/system/2026-10-11-proof-development.md) |
| system/V00/T02 | IN PROGRESS | QUALIFIED | 两条 hosted attempt 2 已因费用取消，冷构建/资格/seal 及叶子证据保留，完整 required/feature 未验收；dc00047 本地门因 OW 目标预算超时而 REJECTED，详见 [停止点](../history/system/2026-10-12-formal-validation-stop-point.md)。本轮 workflow 已禁用、保护恢复部署前无保护状态；CI/runner 只考虑自托管，2026-10-31 起由 V07/T05（依赖 M17/T00）承接，本任务只保留干净 bootstrap。e28c2c1 编辑器修复及后继候选尚无新资格或完整门验收 |
| system/V00/T04 | IN PROGRESS | QUALIFIED | 原等待切片验收保留；通用 requested-rights、查找和权限衰减定理及审查已完成。hosted 保存 14 个 OW 负例记录但完整门取消；dc 本地仅严格接受 13/14 后超时，扩展范围尚未正式验收，见 [停止点](../history/system/2026-10-12-formal-validation-stop-point.md) |
| system/V00/T05 | IN PROGRESS | QUALIFIED | REF 局部契约历史验收保留；空池初始化、四类资源计数与 activate 定理已有叶子证据，扩展全门因取消/超时未验收。全池不变量、创建/停止/quiesce/回收、引用账本及有限轨迹仍开放；下一次扩展所需迁移检查器仅有本地 metadata 验证，见 [停止点](../history/system/2026-10-12-formal-validation-stop-point.md) |
| system/V03/T00 | IN PROGRESS | QUALIFIED | 已有 20 条针对真实 `smp::ownership::Owner` 的辅助定理（`verification/group-stop/Ownership.lean`、`OwnerReceipts.lean`），见 [Owner 停止回执](../history/system/2026-10-22-owner-receipt-proofs.md)；限定条件：候选后端、未登记 required；正式目标、义务与 required 门 NOT RUN |
| system/V03/T06 | IN PROGRESS | QUALIFIED | 真实 IRQ/guard/publication 提取、13 个不支持指令实例与 LNSym 寄存器块证明已完成探测；仍缺共享或 IRQ 原语完整对应，不能关闭任务，见 [低层证据](../history/system/2026-10-12-formal-continuation.md) |
| system/V04/T00 | COMPLETE | PASS | 已固定生产/探测配置差异、ABI/链接/unsafe/外部依赖和工具来源，并将未闭合对应逐项分配；实际探测与独立审查通过，仅关闭设计契约，见 [低层证据](../history/system/2026-10-12-formal-continuation.md) |
| system/V05/T00 | COMPLETE | PASS | 同一生产源与 REF-01–07，两后端均 VERIFIED，各四种源码变异均在生成/类型检查后被目标证明拒绝；修复后的统一比较为 VERIFIED_COMPARISON。旧 UNSUPPORTED/首轮 INCONCLUSIVE 保留历史，不关闭 required 集成或状态连接，见 [修复与重验](../history/system/2026-10-11-aeneas-unwrap-repair.md) |
| system/V05/T01 | COMPLETE | PASS | REF-01–07 正式接入 required，固定 10 个公共定理/24 个自有定理与 4 个有效 Rust 负例通过；三目标完整门重新提取/类型检查/证明并核验工具、公理和输入稳定性；本地范围见 [最终收据](../history/system/2026-10-11-proof-development.md) |
| system/V05/T02 | COMPLETE | PASS | 同一 ObjectWait 工程连接真实 Thread、lookup、wait core 与三个 wrappers；OW-01–08、88 个自有定理/35 个 required 及 5 个实际 Rust 负例通过，含状态/机器整数/frame/前提保持与有限组合，见 [最终收据](../history/system/2026-10-11-proof-development.md) |
| system/V06/T00 | COMPLETE | PASS | 开发规范、模板和 SYS-WAIT-001 已通过文档/编号/链接/空白检查及独立需求与范围审查；本项只验收规范交付，不是执行证明，见 [流程落地记录](../history/system/2026-10-11-proof-development.md) |
| system/V06/T01 | COMPLETE | PASS | SYS-WAIT-001 的 WAIT-R01–08 到真实入口、OW 义务、required 定理及依赖已登记并审查；悬空/循环/遗漏/重复/目标降级拒绝样例与最终门通过，见 [流程验收](../history/system/2026-10-11-proof-development.md) |
| system/V06/T02 | COMPLETE | PASS | 历史等待试点冻结遗留代码及 3 个部分证明 helper，仅允许 14 个全域入口重验，拒绝样例与完整正常路径通过。后继 ae7048a 的范围迁移协议通过 103 项针对性测试与 METADATA_ONLY，真实 adapter 为空、无新增证明覆盖，见 [停止点](../history/system/2026-10-12-formal-validation-stop-point.md)；不扩大原关闭范围，完整 CI 仍按 V00/T02 单列 |
| system/V06/T03 | COMPLETE | PASS | SYS-WAIT-001 完整 feature 收据 VERIFIED_SCOPED_FEATURE；三目标、REF 4/4 与 OW 5/5 负例、851 项 Rust 测试、目标/ELF 与 QEMU 1 boot/2 cycles 通过；另 6 项 fixture 测试 ignored/NOT RUN，完整边界见 [最终收据](../history/system/2026-10-11-proof-development.md) |

## 协同实验状态

这里的 E01–E08 指 [内核候选实验](../../docs/research/kernel-experiments-2026-10.md)，不与已迁移到 T05–T08 的旧 M05-E 编号混用。下表不改变实验的完整验收要求。

| 实验 | 已有结果与尚缺范围 |
| --- | --- |
| E01 | 有界串行模型、单核等待/页面门，以及固定映射 1/2/4 核发布与执行观察通过；[停止邮箱](../history/system/2026-10-12-reusable-stops.md) 补充并发发布/复用主机测试及原生重复停止。新增 [Pi 5 固定映射四核](../history/system/2026-10-12-pi5-smp.md) 三次物理启动/持续进展；[共享线程执行及主机故障/取消组合](../history/system/2026-10-12-parallel-threads.md) 已补；[所选发布／停止／唤醒审查与 GIC 顺序反例](../history/system/2026-10-12-concurrency-review.md) 已补，[本轮整组取消与基本故障](../history/system/2026-10-22-shared-thread-fault.md) 已有有限原生证据；另保留 main [原生整组强制终止](../history/system/2026-10-16-shared-group-stop.md) 的模拟证据；正式证明、一般运行时终止、完整交错和弱内存仍开放；[启动／每核／回收语义审查](../history/system/2026-10-13-audit-coverage.md) 仅补源码论证，无新硬件成绩 |
| E02 | 单核同步预算、跨核统一父账本及原类别预留已验；[固定域饱和进展](../history/system/2026-10-12-parallel-saturation.md) 57 个周期通过。[固定嵌套并行转借](../history/system/2026-10-12-parallel-lending.md) 已验；[远端借用者停止](../history/system/2026-10-12-remote-borrower-stop.md) 已验有限标量循环；[捕获后 SVC 竞争](../history/system/2026-10-12-scalar-stop-races.md) 已验；[共享线程组](../history/system/2026-10-12-parallel-threads.md) 保留整组退出后的父/类别消耗；一般作用域、更多终态交错与每核额度包性能对照仍开放 |
| E03 | 本阶段暂缓；schema 3 分解计费/空闲/控制器时间；固定 16 字节同镜像 8 次 A/A 与 8 次新 A/B 冷启动 PASS，比较均 INCONCLUSIVE，未采用优化；50 ms 周期主导，完整载荷/批量/负载和环境观测仍开放，见 [计时与实机结果](../history/system/2026-10-11-audit-protocols.md) |
| E04 | [实际 ASID 换绑](../history/system/2026-10-12-parallel-reuse.md) 已验：18 次模拟、72 个替换域遍历全部接纳核并再次回收；同一最终源码另有首代回收与既有回归；[共享进程回收](../history/system/2026-10-12-parallel-threads.md) 18 次启动、42 次逐核确认及 420 次失效访问通过。任意共享撤权、完整终态并发及板级并行失效/回收仍开放，方案性能对照未运行 |
| E05 | 本阶段暂缓；本次真实 CAS 四 worker 只作为 std 依赖消费者；不代表 Job arena/worker 缓存或目标分配器性能验收，独立 CAS 性能状态见 CAS 项目页 |
| E06 | 本阶段暂缓；Pi 5 1/2/4 核与真实 CAS/UI 满载交互尚未运行；用户确认已有 HDMI 显示器和键盘/鼠标，后续再接线验收 |
| E07 | 真实 Rust/C/C++/Go/Python/Lean/Lake/CAS 主机参考及固定原始接口清单通过；Go 上游 API 检查及七包许可材料来源核验通过，完整语义/传递依赖审计、Linux 程序与设备本地编译/运行/检查仍开放；新增 [Go 配置和所选语义](../history/system/2026-10-12-go-configuration.md)，不计原生 Go 运行或完整语义审计；[Rust 配置与原生切片](../history/system/2026-10-12-native-rust.md) 和 [C++ 配置／切片／独立重建](../history/system/2026-10-12-native-cpp.md) 已验，完整许可／语义闭包仍开放；[引擎配置／熵接口探针](../history/system/2026-10-13-engine-configuration.md) 仅补源审计，未开放目标引擎能力；新增 [Unicode 许可修正与 Lean 实测映射](../history/system/2026-10-13-audit-coverage.md)，完整依赖／语义审计仍未关闭；[Cargo／CPython／Lean 源码契约](../history/system/2026-10-13-upstream-source-contracts.md)新增固定输入和实际测试对应，不授予原生执行或整体审计关闭；[构建链、命令和 I/O 契约](../history/system/2026-10-13-command-io-audits.md)补充精确来源、实际测试选择及独立复核，M07/M14 完整审计与原生执行仍开放 |
| E08 | 仍为独立密钥边界研究提案；本轮未开展、不并入 TLS 验收 |

## 当前检查点

system `0c082cbea71bc50d578eb1c903ab5874dbeba50c` 保存 [共享组故障／取消实现与证明缺口](../history/system/2026-10-16-shared-group-stop.md)：52 次 QEMU、1,024 Rust 与直接相关检查通过；五个真实 Owner 辅助引理通过，15 项父义务及 required/feature 门仍开放。system 与协调主题分支已推送回读；不表示形式化准入或 M08 结案。

system `e69ec28` 已完成并推送[本批审计增量](../history/system/2026-10-13-queue-context-resolver-audits.md)：实际离线解析、来源与契约核验通过；2,114 项完整 Python 回归保留两项既有错误，1,286 项输入与提交绑定一致。仅审计工具与记录变化，未开启新的运行时、多核或实机范围。

以下既有检查点保留当时源码、验证和执行边界；其中旧合并顺序只描述当时安排，当前授权以本页“下一步”和 System 计划为准。最新 [checkpoint](../history/system/2026-10-13-runtime-audit-checkpoint.md) 已合入 main `75dd5e1`：1,023 Rust／6 ignored、14 次 QEMU 与二十份并发绑定通过；2,037 项 Python 回归有两项形式化适配错误，完整 required/feature 未验收。

system `47fe4c7` 完成 [信号、构建钩子与测试提供库审计](../history/system/2026-10-13-signal-hook-provider-audits.md)：1,641 Python 工具测试、五组实际来源核验及 1,165 输入提交绑定通过。CPython 31 模块映射、258 必需模块未映射；M07/T00、M14/T00 继续优先审计，M08/T00 当前范围已关闭。该批仅本地提交；当前执行顺序以本页“下一步”为准。

system `7a84da2` 完成 [复制协议与原生提供库审计](../history/system/2026-10-13-copy-native-provider-audits.md)：1,555 Python 工具测试、五组实际来源核验及 1,161 输入提交绑定通过。CPython 29 模块映射、260 必需模块未映射；M07/T00、M14/T00 继续优先审计，M08/T00 当前范围已关闭。仅本地提交，三个审计全部关闭后先合并。

system `b7b9b2a` 完成 [依赖配置、所有权与测试来源审计](../history/system/2026-10-13-provider-ownership-audits.md)：1,484 Python 工具测试、五组实际来源核验及 1,159 输入提交绑定通过。CPython 25 模块映射、264 必需模块未映射；M07/T00、M14/T00 继续优先审计，M08/T00 当前范围已关闭。仅本地提交，三个审计全部关闭后先合并。

system `cef468e` 完成 [构建令牌、基础模块与压缩封装审计](../history/system/2026-10-13-foundation-provider-audits.md)：1,419 Python、五组真实来源核验及 1,157 输入提交绑定通过；CPython 23 模块映射、266 必需模块未映射。M08/T00 当前范围 COMPLETE / PASS，M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED；继续审计优先、全部关闭后先合并。仅本地提交，无新内核运行时或实机成绩。

system `2a3fa1b` 完成 [报告一致性修正](../history/system/2026-10-13-build-helper-codec-audits.md#状态复核与报告一致性)：76 项相关测试、268 个固定来源核验及父契约检查通过；输出数量由具名清单产生，当前为 18 个模块已映射、271 个必需模块未映射。三项 T00 状态及先审计后合并顺序不变，仅本地提交。

system `45be521` 完成 [编译辅助、Flit、归档与 CJK 提供库审计](../history/system/2026-10-13-build-helper-codec-audits.md)：1,351 Python、五组实际来源核验、1,153 输入提交绑定通过。M08/T00 当前实现 COMPLETE / PASS；M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED，继续优先收敛，三项全部关闭后先合并。第一轮输入漂移拒绝记录已保留，最终稳定输入重新全量验证；仅本地提交，无新运行时或实机成绩。

system `1c8ed22`（含 `c34257a`、`f8adf24`）完成 [构建链、Lake 命令与 Python I/O 审计](../history/system/2026-10-13-command-io-audits.md)：1,224 Python、五组实际输入核验、1,151 文件提交绑定通过。Lake 有限命令源码缺口已关闭，原生提供库仍开放；CPython 八模块已映射，281 必需模块未映射。M08/T00 保持 COMPLETE / PASS；M07/T00、M14/T00 尚未关闭，三项完成后先合并。仅本地提交，无新运行时／实机成绩。

system `f678087`（含 `df3b2bd`、`af9c202`、`9a6d736`、`f874691`）完成 [Cargo／CPython／Lean 源码契约整合](../history/system/2026-10-13-upstream-source-contracts.md)：1,124 Python、四组实际审计输入校验、1,144 文件提交绑定通过。M08/T00 保持 COMPLETE / PASS；M07/T00、M14/T00 尚未关闭，先补齐两项再合并。本地工作区干净，无新运行时／实机成绩。

system `e9e2dfd`（含 `9547c50`）完成 [当前本地并发审计关闭](../history/system/2026-10-13-concurrency-scope-closure.md)：二十份记录及 1,136 个提交输入绑定通过，1,018 Rust（6 ignored）／997 Python 通过；独立复核逐项解析 83 个旧开放项，无新增未审当前生产族。M08/T00 COMPLETE / PASS 限当前已启用源码与契约；M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED。仅本地提交，三项全部完成前不合并、不推进后续实现。

system `3287fbf`（含 `c13bd35`）完成 [本批线程／策略／归档语义审计](../history/system/2026-10-13-thread-policy-archive-audits.md)：1,132 个输入提交绑定、997 Python、十八份并发绑定及六份真实源归档核验通过。911 个库存站点全部有明确归属；安全调用与 feature 组合仍需收口。stage0 配置材料已核验保存；三项 T00 仍 IN PROGRESS / QUALIFIED，仅本地提交，全部关闭后先合并。

system `5cb4d49`（含 `2698649`）完成 [本批启动／串行控制器／引擎审计](../history/system/2026-10-13-boot-serial-engine-audits.md)：1,126 个输入提交绑定、977 Python、十五份并发绑定及真实源归档核验通过。Rust stage0 材料已核验保存；Lean 保留四组、M08 余 30 个库存站点及调用组合待审。三项 T00 仍 IN PROGRESS / QUALIFIED；仅本地提交，无新实机操作，三项关闭后先合并。

system `7178431`（含 `8e02a42`）完成 [本批 Lean PAL／并行控制器审查](../history/system/2026-10-13-pal-parallel-audits.md)：1,118 个输入提交绑定、974 Python、十一份并发绑定和真实源归档核验通过。固定并行 consumer 与诊断值语义已审；Lean 保留五组未闭合范围，Rust bootstrap 提案另存待整合。三项 T00 仍 IN PROGRESS / QUALIFIED；仅本地提交，无新实机操作，三项关闭后先合并。

system `18bc712`（含 `f30d8aa`、`5a01e37`）完成 [本批存储恢复／GNU 配置审查](../history/system/2026-10-13-storage-replay-audit.md)：1,116 个输入提交绑定、1,018 Rust（6 ignored）、946 Python、十份并发绑定、VirtIO 构建／Clippy 与完整持久存储模拟通过；两项快照重放错误已修复。三项 T00 仍 IN PROGRESS / QUALIFIED；仅本地提交，无新实机操作，先完成三项再合并。

system `5c7a27f`（含 `1ef604c`、`da11a28`、`2b0fb4b`、`f567c41`）完成 [本批种子／Lean／所有权审查](../history/system/2026-10-13-seed-lean-ownership-audits.md)：1,114 个输入提交绑定、938 Python、九份并发绑定、85 项服务主机测试与 12 组独立 SMP 模拟通过；修复 probe 构建接口。三项 T00 仍 IN PROGRESS / QUALIFIED；仅本地提交，无新实机操作，合并门保持关闭。

system `1b4c2c0`（含 `309530e`、`c907b3d`）完成 [本批构建工具／包管理／预算设备审查](../history/system/2026-10-13-build-packaging-concurrency.md)：1,097 个输入提交绑定、1,016 Rust／6 ignored、843 Python、目标构建及两轮 QEMU 转移回归通过。修复回复终态时钟同步，三项 T00 仍 IN PROGRESS / QUALIFIED；本地提交、工作区干净，未合并／推送，无新实机操作。

system `63c0124`（含 `ac15fd8`、`b418219`）完成 [本批运行库与资源审计](../history/system/2026-10-13-provider-resource-audits.md)：1,084 个输入提交绑定、1,014 Rust／最终 800 Python、目标构建及两轮 QEMU 转移回归通过；首次工具超时保留并在原条件复核。三项 T00 仍 IN PROGRESS / QUALIFIED；本地提交，未合并／推送，无新实机操作。

system `14bc023`（含 `6c72ed2`、`f5934ff`）完成 [本批有限审计修正](../history/system/2026-10-13-audit-coverage.md)：1,063 文件提交绑定，756 Python、配置探针、Lean 主机执行、许可包装与源码关系检查通过；无新固件／实机成绩。三项 T00 仍 IN PROGRESS / QUALIFIED，本地提交，未合并／推送。

system `d336d54` 新增 [有条件并发审查与 GIC 顺序检查](../history/system/2026-10-12-concurrency-review.md)：五条所选路径论证绑定 26 个输入；完整文件摘要不等于完整语义审查。1,047 文件提交绑定，1,009 Rust／最终 730 Python、主机 lint／格式及错序反例通过；首次符号工具超时保留，时限未变的独立及全量复核通过。生产固件未修改，无新 QEMU／实机结果；M08/T00 及 E01 完整范围保持开放。

system `403ef15` 完成 [预创建共享根线程跨核执行与整组回收](../history/system/2026-10-12-parallel-threads.md)：1,043 文件提交绑定，1,009 Rust／718 Python、35 次 QEMU 通过。四线程共享原子数据，保持独立完整上下文；全部兄弟停止/结算、全核失效确认及引用排空后整组回收，累计预算保留。首次最终读取 IRQ 断言失败已保留并修正。限定栈 QUALIFIED、最坏界 NOT_PROVEN；动态跨核创建、原生整组强制终止与一般共享撤权仍开放。本批无实机操作，Pi 5 仅构建验证。

system `87b3b59` 完成 [Pi 5 固定映射四核验证](../history/system/2026-10-12-pi5-smp.md)：1,034 文件提交绑定，1,003 Rust／714 Python、61 次 QEMU 与同镜像三次 Pi 5 网络冷启动通过。主核连续串口轮询、次核 WFI、实际 SMC/EL2 启动和全核 IPI 已验；首次回显截断失败保留，修正后9次96字节回显全部通过。限定栈 QUALIFIED、最坏界 NOT_PROVEN。T04 完整负载、共享根 SMP、一般撤权/回收和运行时适配仍开放；最后 OFF 已发送。

system `5ad45c7` 完成 [原生线程创建与退出等待](../history/system/2026-10-12-thread-api.md)：1,027 文件绑定、997 Rust／704 Python、最终采用 17 次模拟启动通过。单核三线程通过标量权限接口创建、join、抢占与回收，首线程退出后仍可创建兄弟，创建开销计入调用者调度片。限定栈 QUALIFIED、完整最坏界 NOT_PROVEN；一次 QEMU 清理超时保留，原条件重跑通过；一般运行时适配、共享根 SMP 和 Pi 5 四核仍开放，本批无实机操作。

system `6887c59` 完成 [实际 ASID 换绑与替换域执行](../history/system/2026-10-12-parallel-reuse.md)：1,001 文件绑定、977 Rust／675 Python、35 次模拟通过。72 个替换域采用新物理映射，保留累计预算并再次完整回收；任意共享撤权、完整竞争和 Pi 5 四核继续开放，本批无实机操作。

system `94bcddd` 完成 [新域初始化与原子发布元数据](../history/system/2026-10-12-domain-publication.md)：996 文件绑定，977 Rust／669 Python 和最终 13 次模拟回归通过；失败保留、预算准入与旧身份拒绝已验。新 API 的实际换绑执行和板级 SMP 另验，本批无实机操作。

system `261245c` 完成 [页面预留基础](../history/system/2026-10-12-page-reservations.md)：990 个提交文件绑定，966 Rust／669 Python 与 13 次模拟回归通过；唯一工作包支持锁外初始化和失败保留。原生新域发布与 ASID 复用尚未验收。

system `34af4ff` 完成 [终止域逐核失效与分阶段回收](../history/system/2026-10-12-parallel-retirement.md)：988 文件提交绑定，960 Rust／669 Python、最终 26 次模拟通过。184 次确认、736 次旧地址故障与精确回收已验；ASID 换绑、动态域及板级多核仍开放，本批无实机操作。

system `4e2014d` 完成 [标量事件保留与捕获后停止竞争](../history/system/2026-10-12-scalar-stop-races.md)：980 文件绑定，955 Rust／665 Python、46 次模拟通过；17 次精确停止及 92 条转借全部结算。一般 teardown、回收与 Pi 5 四核继续开放，本批无实机操作。

system `1d6242d` 完成 [运行中借用服务的远端停止](../history/system/2026-10-12-remote-borrower-stop.md)：979 文件绑定，954 Rust／664 Python、42 次模拟通过；13 次远端取消和 76 条转借回收通过。一般标量事件交错、回收与 Pi 5 四核继续开放，本批无实机操作。

system `84c4774` 完成 [已送达调用与原调用者预算的并行转借](../history/system/2026-10-12-parallel-lending.md)：975 文件提交绑定，954 Rust／661 Python、42 次模拟通过；19 次转借启动的 76 条关系全部撤回。原生脚本在最深服务返回后取消；运行中远端借用者的停止整合仍开放，本批无实机操作。

system `c136032` 完成 [普通额度饱和后的预留任务进展](../history/system/2026-10-12-parallel-saturation.md)：965 个提交文件绑定，943 Rust／658 Python、36 次模拟通过；57 个成功周期各有控制和后台实际执行。初始未完成周期单列计数；并行转借、一般竞争和回收仍开放，本批无实机发布或测试。

system `151775b` 完成 [跨核类别与线程 CPU 预留](../history/system/2026-10-12-parallel-reservations.md)：961 个提交文件绑定，943 Rust／654 Python、最终 25 次模拟通过。原类别计费、共同周期和实际超支保留已接入固定域，持续饱和进展／并行转借仍开放；本批无新实机发布或测试。

system `06e6883` 完成 [可复用跨核停止邮箱](../history/system/2026-10-12-reusable-stops.md)：953 个提交文件绑定，936 Rust／651 Python、最终 25 次模拟通过。36 次远程停止包含 24 次恢复及 12 次最终取消；未发布新实机镜像。CPU 预留／并行转借与安全回收仍开放。

system `5ecfb39` 完成 [固定域跨核标量 IPC 与等待](../history/system/2026-10-12-parallel-ipc.md)：950 个提交文件绑定，932 Rust／651 Python、33 次模拟及三次 Pi 5 CPU0 冷启动通过。实际等待结果在结算后交接，旧回复拒绝、控制等待容量和后台抢占已验；所有映射保留，T02 整体及 T03/T04 仍开放。

system `563cd3f` 完成 [原生 C++ 初始线程标准库](../history/system/2026-10-12-native-cpp.md)：941 个提交文件绑定，927 Rust／648 Python、四次最终源码模拟及五次 Pi 5 冷启动通过；1,694 个 sysroot 文件独立重建一致。容器、析构、授权文件／流、OOM 恢复和退出回收已验；完整库／审计、一般入口、Go 和 SMP 继续开放。

system `1d0ddac` 完成 [原生 Rust 初始线程标准库](../history/system/2026-10-12-native-rust.md)：929 个提交文件绑定，927 Rust／638 Python、四次最终源码模拟及五次 Pi 5 冷启动通过。std 集合、受权文件／流、单调时间、TLS 析构及三种退出路径已验；新配置不开放多线程 Rust，栈最坏界与完整审计仍未闭合。

system `d551c3b` 完成 [原生 C 标准流与退出](../history/system/2026-10-12-native-stdio.md)：894 个提交文件绑定，927 Rust／614 Python、33 次模拟及五次 Pi 5 冷启动通过。实际 newlib 文件／标准流、正常退出／立即退出和死亡接收者输出排空已验；一般入口、完整语义审计、其余标准库切片与 SMP 继续开放。

system `293cc6a` 完成 [共用原生启动与内存授权](../history/system/2026-10-12-native-admission.md)：884 文件提交绑定，918 Rust／609 Python、33 次模拟及四次 Pi 5 冷启动通过。真实 no_std 文件客户端的参数页失败回滚、授权堆、文件调用和完整资源排空已验；C stdio／标准流、一般 SDK、完整审计及 SMP 仍开放。

system `a52816c` 完成 [授权文件适配子范围](../history/system/2026-10-12-file-adapter.md)：878 文件提交绑定、918 Rust／609 Python、33 次模拟与四次 Pi 5 冷启动通过；真实 no_std EL0 文件消费者、阻塞服务停止和既有恢复回归已验。C 语言 I/O、一般入口、完整标准库及 SMP 仍开放。

system `7f9107a` 完成 [C 数学与浮点环境子范围](../history/system/2026-10-12-native-math.md)：871 文件提交绑定、905 Rust/609 Python、15 次模拟与四次 Pi 5 冷启动通过；所选上游对象重建一致。限定栈仍 QUALIFIED，完整标准库及 SMP 不由本范围关闭。

system `a3e1b38` 完成 [固定域运行中跨核取消](../history/system/2026-10-12-remote-cancellation.md)：905 Rust／608 Python、31 次模拟通过，866 个提交文件一致；停止凭据来自实际上下文返回，旧请求不匹配后续线程。映射保持固定；实机与 T03/T04 未验收。

system `94e43bf` 完成 [跨核工作通知](../history/system/2026-10-12-work-notifications.md)：903 Rust／606 Python、31 次模拟通过，864 个提交文件一致。持久工作标记与 IRQ/WFI 排序已接入；新 Pi 5 镜像硬件 NOT RUN，TFTP 仍保留上次已验收镜像。

system `84726cd` 完成 [固定域跨核分派](../history/system/2026-10-12-parallel-dispatch.md)：900 Rust／606 Python、33 次模拟和六次 Pi 5 CPU0 冷启动通过，862 文件提交一致。实际四域迁移与父账本结算已接入，地址空间全部固定保留；T02/T00 整体仍 IN PROGRESS / QUALIFIED，目标 IPC/取消竞争和 T03/T04 未验收。

system `820c8ea` 完成 [GIC 目标与跨核通知](../history/system/2026-10-12-ipi.md)：889 Rust／602 Python、36 次模拟和 504 次通知交换通过，852 文件提交一致。新 Pi 5 制品硬件 NOT RUN；下一步接入共享对象管理、实际 EL0 调度与累计预算。

system `c214bb6` 完成 [完整内核固定映射多核启动](../history/system/2026-10-12-integrated-smp.md)：883 Rust／598 Python、51 次模拟与六次 Pi 5 CPU0 冷启动通过；849 文件提交一致。M08/T01 的通用固定映射启动子范围通过，任务仍 IN PROGRESS / QUALIFIED，等待 T00 完整审查闭合；下一步 IPI、短事务共享调度与累计预算，跨核回收门前维持固定映射。完整 M08 保持 IN PROGRESS / QUALIFIED。

system `c9dfbe2` 完成 [本核定时器与 IRQ 路由迁移](../history/system/2026-10-11-local-irq-state.md)：883 Rust/591 Python、九次模拟与六次 Pi 5 冷启动通过；838 文件提交一致。该批次保持 CPU0；后续 GIC 权限拆分见上条，完整 M08 保持 IN PROGRESS / QUALIFIED。

system `7069790` 完成 [七包引擎许可输入核验](../history/system/2026-10-11-engine-notice-inputs.md)：15 项相关测试、实际固定源审计及 837 文件提交核对通过；明确材料缺口为 0，原始文件名缺口保留 7，完整 E07／M14 语义审计仍开放。本次未改内核，运行候选保持下列验收版本。

system `8cad106` 完成 [持续内核本核执行／故障状态迁移](../history/system/2026-10-11-local-execution-state.md)：883 Rust/584 Python、19 次单核模拟、三次 Pi 5 冷启动和六轮实机回归通过；834 文件提交一致。活动记录、完整上下文、usercopy 与精确故障槽归本核所有；定时器/GIC/路由和共享管理器仍需推进，M08 保持 IN PROGRESS / QUALIFIED。

system `1e30500` 完成 [CPU 本地返回与上下文子范围](../history/system/2026-10-11-cpu-continuations.md)：883 Rust/584 Python、36 次多核模拟、缓存开关回归及三次 Pi 5 单核冷启动通过；831 文件提交一致。生产 CPU0 共用新汇编；持续内核后续迁移见本页首项，M08 继续 IN PROGRESS / QUALIFIED。

system `c50a9d2` 完成 [有界元数据事务子范围](../history/system/2026-10-11-metadata-transactions.md)：883 Rust/584 Python、36 次多核模拟与缓存开关各两轮原生回归通过，828 文件提交一致。整体 QUALIFIED；生产仍为独占 Controller，未共享管理器，未新增 Pi 5 上板范围。

system `3f83135` 完成 [固定映射多核启动子范围](../history/system/2026-10-11-smp-startup.md)：36 次模拟、880 Rust/584 Python、单核入口与两轮完整原生回归通过；824 文件的提交验收一致。整体 QUALIFIED，M08/T01 尚未完成持续内核接入，新 Pi 5 多核 NOT RUN。

system `4b3642b` 已完成 [授权私有页面机制](../history/system/2026-10-11-private-pages.md)，包含失败失效时保留记账及真实 C 读写/退出回收；其后的 newlib/字节 break 和初始 C sysroot 见下列新记录；完整标准库环境仍待实现。

system `6996087` 已完成 [初始 C 库子切片](../history/system/2026-10-11-native-libc.md)，810 个已提交文件与验证输入一致；包含九次模拟/三次实机冷启动及 142 个 C sysroot 文件的独立重建一致性，不关闭完整 M07 或实际 SMP。

### 形式化既有验证与边界

两条固定候选 `verify/lean-wait-refinement@dc00047`、`verify/formal-main-integration@e1d424c` 的 hosted attempt 2 均已费用取消，完整 required/feature 未验收；dc 本地 full feature 也已因 OW 10,800 秒目标预算超时而 REJECTED。两条远端保留全部叶子及负例记录，本地最后 OW-NEG-14 被中断，不能拼接跨次证据补齐验收，详见 [停止点与归档](../history/system/2026-10-12-formal-validation-stop-point.md)。按最新指令，本轮 workflow 已禁用、远端保护恢复原先无保护状态，候选的 CI 配置和事件入口已撤销；103 项本地回归与实际 main 元数据检查通过。CI/runner 后续统一且只考虑自托管，不以未配置 CI 单独阻塞合并。本地证明要求保留；build PR #4 规范发布及历史保护部署/撤销不能替代 system 精确候选验收。

本地 `fix/formal-wait-editor@e28c2c1` 已保存隔离与工具复核修复，但新 qualification、seal 和完整门未验收；后继 `feat/formal-scope-migration@ae7048a` 的 103 项针对性测试与 METADATA_ONLY 通过，真实 adapter 全空，没有新增证明覆盖或正式范围释放。当时两者已随 CI 撤销提交 `dbfe3c8cb777c190b50806ed8fb11641a8e09618` 同步现有 system PR #1；当时 PR 为 draft/CLEAN、检查列表为空，未合并，不能继承旧候选的资格与验收。ae7048a 的独立普通回归已通过 851 项 Rust、84 项协议/ELF 测试和 QEMU 1 boot/2 cycles（另 6 项 fixture ignored），仅为普通回归，formal_acceptance=false。

[Lean 主线与流程落地](../history/system/2026-10-11-proof-development.md) 已完成真实等待提案到本地证明验收：最终 feature 收据 VERIFIED_SCOPED_FEATURE，V05/V06 与 V00/T03 按既定范围关闭。三目标必跑、REF 4/4 与 OW 5/5 实际 Rust 负例、103 项工具单测通过；Rust 主机为 851 passed、6 ignored（既有 Pi 5 固定 DTB/overlay fixture 测试，本轮 NOT RUN），目标/ELF、fmt、host/target clippy 与单 CPU QEMU 1 boot/2 cycles 分别通过。历史对照证据保留原范围，活动双后端工程已可恢复归档。

2026-10-12 续作补齐两个正式证明目录的 Lake 编辑器工程、隔离准备器与 17 项回归，最终三目标 required 重跑及 9 个 Rust 负例通过；最终后端 Lake 烟测通过，后续 GUI 因锁屏未重复。上述完整 feature/Rust/QEMU 成绩保留为前一轮历史输入验收，本次未重跑完整 feature runtime 门；编辑器修复与最新 required 收据见同一流程记录，V00/T02 仍开放。

历史证明基线为 `verify/lean-wait-refinement@cb2a8d7`、build 规范 `2d8a929`；当时的批准、后续提交与 CI 经过见 [批准后推进](../history/system/2026-10-12-formal-continuation.md)，当前执行授权以本页最新停止点为准。当时 system 形式化实现尚未合入 main 或更新功能开发工作树；后续 main 合并见本页开头及停止点记录。三目标 required 与真实等待 feature 只绑定本轮候选输入；引用函数体与前次核对主库 `4b3642b` 一致，整个仓库/固件不相同，合并后的集成验收仍开放。新 [unwrap 修复与证明记录](../history/system/2026-10-11-aeneas-unwrap-repair.md) 已确认统一比较 VERIFIED_COMPARISON：两后端分别完成七项契约与四个有效源码负例；这仍是串行独占、64 位、泛型容量的局部引用操作。最终 system 冻结输入由 wait-core、thread-references、object-waits 三目标完整 required 门复验，831 项输入在 feature 执行前后一致；旧收据保留当时输入范围。原 [失败根因复核](../history/system/2026-10-11-aeneas-failure-diagnosis.md)、[双工具对照](../history/system/2026-10-11-formal-backend-comparison.md) 和 [首阶段记录](../history/system/2026-10-11-kernel-formal-baseline.md) 不改写。

system `23714d0` 已完成 [原生 CRT 初始线程子范围](../history/system/2026-10-11-native-crt.md)：真实 C 消费者的 QEMU 与 Pi 5 验证通过，完整 M07/T01 尚未完成。以下保留其他已验范围的定位，不由 CRT 结果替代。

`feat/runtime-foundations@662b65a7ece59c79587505b0560fc85dc7842f2c` 完成固定来源清单和安全 Rust 协议切片；844 Rust、550 Python、三次 QEMU 通过，756 文件提交后与验证输入一致。完整审计和实际 SMP/CRT 尚未闭合，见 [本轮证据及边界](../history/system/2026-10-11-audit-protocols.md)。后续采用 [当前推进顺序](../../plans/system.md#当前推进顺序)。

`feat/runtime-foundations@55be56b6e2fc1d34dd6346a574855e89f952b4e5` 新增真实 Rust/C/C++/Python/Lean/Lake/CAS 主机消费者、109 项静态定义及并发所有权契约、通道全生命周期计时和 UART 终止诊断。修正后的同一镜像完成六次 Pi 5 网络冷启动。最终软件门绑定 726 源文件：829 Rust、532 Python、五次固定计时模拟和 26 次宿主块恢复启动通过；随后主机采集/profile 变更未改原生镜像。十九项检查有成功记录，整体 QUALIFIED；宿主时钟/结算失败保留开放、栈最坏界未证明。当前仅本地提交；M07/T00、M08/T00、M14/T00 的完整审计/目标实现仍开放，完整 E03/E07 与目标 std/SMP 不由本批次关闭，详见 [运行时与测量记录](../history/system/2026-10-11-runtime-foundations.md)。

system `70a042a11a8f069cadd44d5a3f1135c78e53c98e` 完成 T05 的版本化输入、受权服务激活/回退及关机恢复。最终软件门绑定 700 个已提交源文件；同一内核候选八次 Pi 5 网络冷启动、十六轮既有回归、五处真实断电与两次正常关机通过，M06 的 T00–T05 既定范围闭合。限定栈仍 QUALIFIED、最坏界 NOT_PROVEN。该阶段结束时测试卡保留程序修订 2 和文档修订 4，OFF 已发送；当时的 TFTP 候选及收据边界见 [服务恢复验收](../history/system/2026-10-11-service-recovery.md)。仅本地提交，尚未合并、推送或同步 Linear。

`1a9d45d` 完成当前网络固件的关闭地址基线：原生层有界关闭继承入站使能；普通 PCIe、BAR、SYSINFO 和 GPIO 协议仍由 EL0 执行。精确候选 build-id `d6eebcd49d2248c14ed268429e4e22f04bb87a18` 三次独立网络冷启动 PASS，正常 owner 交接、两次回环与第三实例故障隔离均通过。聚合收据 `artifacts/pi5-netboot-hardware-validation/20261011T083842Z/acceptance.json`，软件、逐轮源/制品/日志和恢复基线一起核对，详见 [RP1 网络实机验收](../history/system/2026-10-11-rp1-netboot.md)。旧候选的准入、BAR 和窗口恢复失败各保留原结论。

`321bf55` 的缓存开启 BAR/SYSINFO 集成候选已完成三次独立 Pi 5 冷启动、每次两轮完整回归，48 次新鲜回显和跨启动身份/资源核对 PASS。新 16MiB DTB 布局、可靠等待、预算转借、转授/共享、EL0 root 与服务强杀/撤权/重启均得到这份精确候选的实机证据。M05 的既定单核范围闭合；栈最坏界 NOT_PROVEN、完整性能与 SMP 保持独立。精确收据见 [实机验收](../history/system/2026-10-10-channel-hardware.md)，软件与安装见 [联合生命周期验收](../history/system/2026-10-10-channel-lifecycle.md)。

`2af2309` 完成 T10 的真实 EL0 PL031/MMIO、IRQ 原生等待、屏蔽/重启代次、强杀和撤权。507 个已提交源文件绑定收据，679 Rust/5 固件夹具/453 Python、三次 virt 的六轮设备负载通过；另两次 physical-entry 正确报告 catalog UNAVAILABLE。栈 QUALIFIED、新实机 NOT RUN。详见 [设备授权验收](../history/system/2026-10-10-device-authority.md)。其后的 T11 联合门与上板候选见本页新检查点。

`40608b5` 完成 T09 的 EL0 Rust root、只读 bundle、受权静态装载和实际 W^X 故障验证。499 个已提交源文件绑定收据，674 Rust/5 固件夹具/444 Python、五次 QEMU/十轮 root 通过，栈 QUALIFIED。详见 [静态引导验收](../history/system/2026-10-10-static-bootstrap.md)。后续 QEMU 设备授权见 T10 收据。

`f548289` 关闭 T07 的有界单核共享缓冲软件门；480 个已提交源文件绑定收据，别名/描述符/控制取消/撤权与资源恢复通过。非阻塞队列的通知义务已由 T11 联合控制器耦合，旧独立探针继续保留。详见 [共享缓冲记录](../history/system/2026-10-10-shared-buffers.md)。此后的静态装载见 T09 收据。

`e96f206` 关闭 T06 的适用单核软件门；466 个已提交源文件绑定收据，权限传递和控制容量回归通过。完整 Pi 5 内核 DTB 地址为 16MiB，后续 `321bf55` 集成候选已完成该布局的独立实机验收。详情见 [权限消息记录](../history/system/2026-10-10-capability-transfers.md)。其后共享缓冲和静态装载见 T07/T09 收据。

`78952a2` 完成执行切片 2 的单核同步预算门；已送达调用借用同一原始记账上下文，逐跳传播受限优先级，在唤醒/回收前撤回下游链，保留原祖先作用域和类别债务。639 Rust 主机测试加 5 项显式固件夹具、414 Python、四种构建及主机/目标 lint PASS；五次 QEMU 启动、十轮共 90 个场景，170 次借用全部撤回，290 对进程/线程归还，执行与计费总量一致。最终收据绑定 452 个已提交源文件；启动直接链 53,984/58,480 字节，限定栈复核 QUALIFIED、最坏界未证明。T08 不关闭 E02 的跨核/额度包对照或异步 Job、新实机门；详情见 [同步预算记录](../history/system/2026-10-10-synchronous-budgets.md)。

`4d9ac9f` 完成执行切片 1b，并关闭 T05 的适用单核软件范围。通知、call、receive、join 共用等待身份/准入/受权取消和生命周期所有者，保留各自原生完成语义；执行适配器在旧 dispatch 结清后才 block/wake，结果保留期间仍占额度。620 Rust 主机测试加 5 项显式固件夹具、405 Python、四种构建及主机/目标 lint PASS；最终五次 QEMU 启动、十轮负载共 140 个混合场景，310 对进程/线程全部归还，另交错执行既有完整回归。收据 `artifacts/shared-wait-validation/20261010T064333Z/acceptance.json` 绑定 438 个已提交源文件。直接栈链为启动 53,904/58,336 字节、异常 6,128/9,936，限定复核 QUALIFIED、最坏界未证明。单核原生模型仍为独立验证，不构成共用控制器 refinement 或 E01 全部实验关闭；新实机 NOT RUN。详情与首次检查中修正的边界见 [共享等待记录](../history/system/2026-10-09-shared-waits.md)。

`cda7563` 完成执行切片 1a：三类等待、两种八动作集合共枚举 241,920 个排列，对满足所有者前提的 24,300 条轨迹执行 194,400 次原生状态比对；完成结果、调度/计费、引用及终态回收通过。602 Rust 主机加 5 项显式固件夹具、8 项新增 Python 收据测试、主机/两目标 lint 与两种固件构建通过；模型收据绑定 420 个源文件及 48 条原生样本事件。实现仅为主机测试，两个 ELF 与前置逐字节相同；模型从已登记等待开始，不覆盖一般准入、生产控制器、真实 EL0、容量竞争或 SMP，不关闭 T05/E01。其后的 1b 集成由本页新检查点覆盖；原范围详见 [等待模型记录](../history/system/2026-10-09-wait-lifecycle-model.md)。

`8c145c7` 增加按 Process 身份登记的通知等待上限，普通/控制记录及登记槽互相隔离，控制上限不超卖。完成结果在消费/放弃前仍计费，登记的 Wait 引用阻止提前回收进程和域；用户参数不能选择类别。596 Rust 主机加 5 项显式固件夹具、386 Python、四种构建与主机/目标 lint PASS。最终 QEMU 5 次启动共 10 轮、120 个通知场景、260 对进程/线程回收；四进程场景每轮验证普通池满时普通等待被拒绝、控制等待仍登记并唤醒，用户取消后普通容量恢复。启动直接链仍为 53,888/58,320 字节，异常入口 6,128/9,936；四进程控制器为 22,400/26,896 字节，在启动栈运行。栈清单 REVIEW_REQUIRED、最坏界 NOT_PROVEN，新硬件 NOT RUN。当前仅覆盖通知等待，不关闭 T05，见 [等待容量记录](../history/system/2026-10-09-wait-capacity.md)；前置接口见 [用户时间](../history/system/2026-10-09-user-time.md) 与 [用户取消](../history/system/2026-10-09-user-cancellation.md)。

独立 GPIO 候选 `55dbb7f` 增加独立 GPIO17/GPIO27 临时轮询回环，覆盖输入输出、限时等待、原状态恢复和掉链收束。532 Rust 主机测试加五项固件夹具、371 Python、13 种构建和 26 次 QEMU 启动检查 PASS；22 次完整启动共 44 轮负载，另四次负例拒绝。寄存器模型验证 GPIO 逻辑，QEMU 验证共用内核；精确栈复核 QUALIFIED、最坏界未证明。GPIO 包 build-id `777ff03318c144d682be512c642e3b3a400be9ba` 已在 Mac 冻结，未写卡、该独立旧包未运行；后续联合候选的 GPIO 实机 PASS 见 [联合验收](../history/system/2026-10-10-gpio-uart-hardware.md)。见 [GPIO 软件记录](../history/system/2026-10-09-rp1-gpio.md)。

`2272924` 的 BAR/SYSINFO 冻结包 build-id `e123fb158a10d6205a633c2c67cd36de3aa72a43` 本轮再次通过八项只读回读，无文件重写；完成三次独立冷启动、六轮完整负载和六个新鲜挑战。每轮 BAR 尺寸探测、临时分配/恢复、两次 SYSINFO 读取及最终窗口关闭均通过；空闲量恢复至 8,583,892,992 字节。会话 `artifacts/pi5-kernel-hardware-validation/20261010T000305Z-rp1-mmio/session.json` 为 PASS，详见 [BAR/SYSINFO 实机记录](../history/system/2026-10-09-rp1-mmio.md#实机验证)。

已验收的 `bf5d1e6` 包 build-id `9706c41c6179e30bcf113a9930f3fbb4fbde4781` 完成三次独立冷启动、六轮完整负载和六个新鲜挑战；Gen2 x4 与 RP1 `1de4:0001` 配置识别 PASS，BAR 仅读、memory/inbound/outbound/MSI 均关闭，端点 command=0x400。空闲页各阶段恢复至 8,583,901,184 字节。汇总为 system `artifacts/pi5-kernel-hardware-validation/20261009T220134Z-rp1-link-fix/session.json`；首版 Host 读回失败仍保留 FAIL，详见 [链路记录](../history/system/2026-10-09-rp1-link.md)。

已验收的 `7a9df51` 使用十次根控制器只读观测和与 ELF 绑定的 v2 协议，明确 `bridge_reset=unobserved`。499 Rust（含五项固件夹具）、353 Python、四种构建及一次 QEMU 启动/两轮负载通过；精确候选栈复核 QUALIFIED、最坏上界未证明。该镜像已写卡/只读回读，并完成三次 Pi 5 独立冷启动、六轮完整负载和六次新鲜回显；拓扑与全部根观测一致，`rc=1 phy=0 dl=0 up=0 perst=1 iddq=0`。汇总为 system `artifacts/pi5-kernel-hardware-validation/20261009T211217Z-rp1-v2/session.json`。只读观察没有初始化 PCIe，也未访问 RP1 端点或 GPIO；旧 v1 的 `SW_INIT=0xdeaddead` 不构成桥复位证据，见 [RP1 记录](../history/system/2026-10-09-rp1-probe.md)。

新代码 `a363953` 接管 FDT 全部可用 RAM bank，保留空洞、相邻 bank 边界和保留页；使用共享 TTBR1 直接映射，并按高地址优先分配页表、数据及栈。486 Rust（含四项显式固件夹具）、344 Python、五个构建和 36 次 QEMU 启动检查通过。22 次完整负载启动各两轮，其中四次为 8GiB 连续/多 bank、缓存 on/off 配置。多 bank 数据测试同时保留六个边界页，共 24KiB，另验证高地址实际域运行；不是逐字节全 RAM 压测。启动临时数据与常驻控制器帧已分开，限定栈审查 QUALIFIED。该精确镜像已写卡并通过三次独立 Pi 5 冷启动、六轮完整负载；每阶段恢复至 8,583,925,760 字节空闲量，实际域页表/数据/栈均位于 4GiB 以上，详见 [完整 RAM 记录](../history/system/2026-10-09-full-ram.md)。

缓存开启候选 `9f981c5` 已通过三次独立 Pi 5 冷启动，共六轮 IPC、capability、quota、join、budget、scheduler、context、isolation 和共享对象终检。精确身份、实际缓存控制、代码同步/权限、六个独立新鲜串口回显和 IRQ 进展均通过；每阶段空闲页恢复至 132,751,360 字节，域/ASID/分配量归零，仅保留根进程和线程。会话汇总为 system `artifacts/pi5-kernel-hardware-validation/20261009T190720Z-cached/session.json`；各轮哈希、限定范围与此前失败见 [缓存记录](../history/system/2026-10-09-cached-kernel.md)。该旧缓存子范围仍只覆盖低池；完整 RAM 的独立验收由新镜像及其三轮会话提供，不改写旧结果。

既有 cache-off 第四候选也保留三次独立冷启动、每次两轮完整固定负载的通过记录。会话汇总为 system `artifacts/pi5-kernel-hardware-validation/20261009T094849Z/session.json`。前三个候选的失败保留在历史记录，不继承或改写其结论。默认模拟使用 Cortex-A76、单 CPU 和固定 icount；历史 Cortex-A53 记录保留原配置。模拟不是 Pi 5 板级模型，也不构成硬件性能证据。

| 用途 | 精确身份 | 结果入口 |
| --- | --- | --- |
| 同步预算单核软件验收 | system `78952a2`；唯一原始计费源、嵌套优先级与 EL0 生命周期集成 | `artifacts/synchronous-budget-validation/20261010T072812Z/acceptance.json`；软件 PASS、栈 QUALIFIED/最坏界 NOT_PROVEN；未写卡、新实机 NOT RUN |
| 共享等待单核软件验收 | system `4d9ac9f`；通知/call/receive/join 共用所有者、标量接口与 EL0 混合负载 | `artifacts/shared-wait-validation/20261010T064333Z/acceptance.json`；软件 PASS、栈 QUALIFIED/最坏界 NOT_PROVEN；未写卡、新实机 NOT RUN |
| 有界串行等待模型 | system `cda7563`；host-only，无固件行为变化 | `artifacts/wait-lifecycle-validation/20261010T055635Z/acceptance.json`；1a 主机模型 PASS，生产控制器/EL0/并发集成未验，本轮 QEMU/实机 NOT RUN |
| 通知等待配额/控制容量软件候选 | system `8c145c7`；Pi 5 build-id `8defae4c3245439ac8d3a0312e26f8b6cca6e83b` | `artifacts/wait-capacity-validation/20261010T043652Z/acceptance.json`；软件 PASS，栈 REVIEW_REQUIRED/最坏界 NOT_PROVEN，新实机 NOT RUN、未写卡 |
| 受权通知等待取消软件候选 | system `0fbb20c`；Pi 5 build-id `31ac061a7d9fb15150806576257296fcb43c140c` | `artifacts/user-cancellation-validation/20261010T041319Z/acceptance.json`；软件 PASS，栈 REVIEW_REQUIRED/最坏界 NOT_PROVEN；新实机 NOT RUN、未写卡 |
| RP1 GPIO 软件候选 | system `55dbb7f`；build-id `777ff03318c144d682be512c642e3b3a400be9ba` | `artifacts/pi5-rp1-gpio-software-validation/20261009T233109Z/acceptance.json`；软件 PASS、栈 QUALIFIED；冻结包 `artifacts/pi5-kernel-boot/20261009T233345Z-db542b64/`，未写卡、硬件 NOT RUN |
| RP1 BAR/SYSINFO 实机验收 | system `2272924`；build-id `e123fb158a10d6205a633c2c67cd36de3aa72a43` | 软件 PASS、栈 QUALIFIED；再次回读 PASS；`artifacts/pi5-kernel-hardware-validation/20261010T000305Z-rp1-mmio/session.json` 三次冷启动、六轮负载 PASS |
| PCIe/RP1 v2 只读探针 | system `7a9df51`；build-id `7f61b7a1ef6e12c857249282977377cdebd4e9cf` | `artifacts/pi5-rp1-v2-software-validation/20261009T210520Z/acceptance.json`；软件 PASS、栈 QUALIFIED；包 `artifacts/pi5-kernel-boot/20261009T210639Z-d7a917cc/` 写卡/回读 PASS；三次冷启动、六轮负载 PASS |
| PCIe/RP1 v2 实机汇总 | 同一 build-id `7f61b7a1ef6e12c857249282977377cdebd4e9cf` | `artifacts/pi5-kernel-hardware-validation/20261009T211217Z-rp1-v2/session.json`；3 次冷启动 × 2 轮；仅单 CPU/cache-on 根只读观测及固定内核负载，不含链路初始化/端点/GPIO |
| PCIe/RP1 v1 首次实机 | system `f2eedc8`；build-id `ce15f65d08e099f1c32dbc518b222d263891e9c6` | `artifacts/pi5-kernel-hardware/20261009T205843Z-b37314a5/`；一次冷启动/两轮内核负载 PASS；`probe-review.json` 将旧桥复位字段标为不可用，其余根观测 QUALIFIED |
| 完整 RAM 内核 | system `a363953`；Pi 5 build-id `1cc872d9a0f6f13d7f4223a633aaa467690e3ce2` | `artifacts/pi5-full-ram-validation/20261009T201510Z/summary.json`；软件 PASS、栈 QUALIFIED；冻结包 `artifacts/pi5-kernel-boot/20261009T201059Z-2414ee15/` 已完成写卡及三次冷启动，硬件会话见下一行 |
| 完整 RAM 实机验收 | 同一 build-id `1cc872d9a0f6f13d7f4223a633aaa467690e3ce2` | `artifacts/pi5-kernel-hardware-validation/20261009T202410Z-full-ram/session.json`；3 次冷启动 × 2 轮 PASS，单 CPU/cache-on/全 bank 管理与边界采样 |
| 独立 TTBR1 映射软件候选 | system `643675c`；Pi 5 build-id `02d77ae4c90a778854b6a1bedd12ff94a05996b4` | `artifacts/pi5-direct-map-validation/20261009T193418Z/summary.json`；软件 PASS、栈 QUALIFIED、实机 NOT RUN；未写卡 |
| 已验收的缓存内核 | system `9f981c5`；Pi 5 build-id `63cd88cf5afbd15a2a9fcd2b2668b7cc31c9a339` | system `artifacts/pi5-timing-validation/20261009T184515.064227Z/summary.json`；462 Rust/338 Python/27 次 QEMU 检查 PASS、栈 QUALIFIED；包 `artifacts/pi5-kernel-boot/20261009T184232Z-20dc6882/`；三次冷启动、六轮固定负载 PASS，见下面会话汇总 |
| 缓存完整内核实机验收 | 同一 build-id `63cd88cf5afbd15a2a9fcd2b2668b7cc31c9a339` | `artifacts/pi5-kernel-hardware-validation/20261009T190720Z-cached/session.json`；3 次冷启动 × 2 轮 PASS，单 CPU/cache-on/低 128MiB 池 |
| 串口修正候选实机 | system `246c192`；build-id `9b81595a5b44e3cbcffe582aab0510adfab34ae0` | `artifacts/pi5-kernel-hardware/20261009T182944Z-a58d148c/summary.json`；quota/join 通过后 budget 诊断 panic，FAIL、0 完整循环 |
| 首次缓存实机 | system `2db2afd`；build-id `7e293ae7c1e1146177feb2803f7ec574d77db0d1` | `artifacts/pi5-kernel-hardware/20261009T180637Z-39c4dd4b/summary.json`；quota 输出截断，FAIL、0 完整循环；后续存活复测不改变结果 |
| 已通过实机的 cache-off 内核 | system `6748a27`；Pi 5 build-id `8bce5e9b46ff0c72957746c27e1e41b39a1ad53d` | system `artifacts/pi5-isolation-profile-validation/20261009T094050.440561Z/summary.json`；软件 PASS，限定栈审查 QUALIFIED，详见 [实机记录](../history/system/2026-10-09-kernel-hardware.md) |
| cache-off 完整内核实机验收 | build-id `8bce5e9b46ff0c72957746c27e1e41b39a1ad53d`；三次冷启动、每次两轮固定负载 PASS | system `artifacts/pi5-kernel-hardware-validation/20261009T094849Z/session.json`；精确日志身份与限定范围见 [实机记录](../history/system/2026-10-09-kernel-hardware.md) |
| 完整内核上板准备 | system `ddf8b41`；软件准备 PASS，栈审查 QUALIFIED | system `artifacts/kernel-preparation-validation/20261009T082810.047808Z/summary.json`；详情见 [准备记录](../history/system/2026-10-09-kernel-preparation.md) |
| 最近通过真机的 MMU 探针 | system `8f6939e99f0ca8d53eccdb80845f7ca88b60ede6`；build-id `9f798944be9a790e4df21325bb6739a922ddde87` | system `artifacts/pi5-mmu-hardware/20261009T050701Z/summary.json`；仅有限探针范围 |
| 已验收 GPIO/UART 联合制品 | system `01ce459`；包 `artifacts/pi5-kernel-boot/20261010T123141Z-a284fe5c`；build-id `7f26465306882fb7e8af9f8a8ed285737cb271ae` | 三次独立冷启动/六轮回归 PASS；`artifacts/pi5-kernel-hardware-validation/20261011T054950Z-gpio-uart-v2/session.json`，见 [联合实机](../history/system/2026-10-10-gpio-uart-hardware.md) |
| 已验收的轮询 RP1 EL0 制品 | system `1a9d45d`；包 `artifacts/pi5-kernel-boot/20261011T083259Z-a144627c`；build-id `d6eebcd49d2248c14ed268429e4e22f04bb87a18` | 三次网络冷启动、六轮既有完整回归及 RP1 交接/故障隔离 PASS；汇总 `artifacts/pi5-netboot-hardware-validation/20261011T083842Z/acceptance.json`，见 [实机记录](../history/system/2026-10-11-rp1-netboot.md) |
| 最近已验收 M05 制品 | system `321bf55`；`artifacts/pi5-kernel-boot/20261010T101052Z-48c52ee9/`；build-id `5756b1ee9926197af62e9b11cd782b7394741321` | 八文件只读回读 PASS；`artifacts/pi5-kernel-hardware-validation/20261010T102511Z-channel/session.json`：三次独立冷启动、六轮完整回归 PASS，见 [实机验收](../history/system/2026-10-10-channel-hardware.md) |

有限探针、物理配置正反例及重建探针身份见 [Pi 5 历史证据](../history/system/pi5.md)；完整内核各候选、软件回归和实机收据见 [实机记录](../history/system/2026-10-09-kernel-hardware.md)。重建探针或修改后的内核不继承旧制品的实机通过。现有测试包含固定链接负载和 EL0 root 加载的受限静态 ELF；尚无一般文件装载或完整服务平台，ABI 为可修改实验 v0。

通知、IPC call/receive 与 join 已在固定链接负载中接入同一个单核等待所有者，具备共享身份、进程额度、控制预留和受权用户取消；独立原生注册表仍保留自己的完成语义，旧控制器继续作为回归探针。独立同步配置已提供送达 call 的有界预算转借/优先级传播，仍需受信控制器显式绑定与结算。copy/move 转授、共享页封存、映射撤权排空、每主体节点预约和权限表/IPC 控制预留已通过 T06/T07；QEMU 固定 Device IRQ 已接入原生等待与排空，Pi 5 已支持的 UART/RP1 交接及 GPIO IRQ 投递/排空通过；DMA 排空、一般多对象等待和 reply-receive 组合仍未完成；普通服务不能仅凭原生 call/receive 独立表假定取得共享等待容量。撤权行为按接口契约：显式配置的转授等待/共享映射跟踪原权限，其余已准入操作不因后续 capability close/revoke 自动撤回。固定控制器集成不等同于一般应用生命周期。

完整 SMP、完整目标机 Rust/C/C++/Go 标准库及 Python/Lean、兼容环境与真实 CAS 性能仍无联合验收；当前仅有上述固定多核探针与初始 C／Rust／C++ 库切片的限定验证；新增真实主机消费者参考见 [运行时记录](../history/system/2026-10-11-runtime-foundations.md)。线程 TLS 寄存器保存不等于用户态 TLS runtime；单核预算/上下文通过不等于并行与整机性能通过。

## 硬件基线

已确认 Pi 5 8GB、27W 电源、主动散热，Waveshare USB TO TTL (D) / FT232RNL，SH1.0 接专用三针 UART、3.3V TTL 档。历史“官方 Debug Probe”已被实际型号澄清取代。网络启动配置已将 EEPROM 更新为 `2026-09-25 / 1accd6659983613cd104973ce2432da14f1a7682`，新日志的 BL31 为 `v2.6-241-g36761b276`；原已验收负载仍绑定旧固件，不由无卡启动测试推定跨版本重验完成。

Mac `10.0.0.3` 的 TFTP 与 Pi `10.0.0.4/8` 的 EEPROM 网络优先启动已完成无卡验证，Raspberry Pi OS Lite 卡保留作维护用途。备用 microSD 已经主机准备、装到 Pi 5，并通过 SDIO 身份及缓存关闭 SD 快照实机验收；64 MiB 授权测试区已初始化为 CASXIS01，原 exFAT 暂存格式不再可用。固定介质身份见 [只读验收](../history/system/2026-10-11-sdio-readonly.md)，卡内最近一次验收的程序/文档状态见 [服务恢复](../history/system/2026-10-11-service-recovery.md)，当前 TFTP 固定映射四核候选及结束 OFF 见 [Pi 5 四核验证](../history/system/2026-10-12-pi5-smp.md)，旧单核候选见 [跨核等待改动回归](../history/system/2026-10-12-parallel-ipc.md)，此前不访问卡的通道矩阵见 [运行时与测量](../history/system/2026-10-11-runtime-foundations.md)；续作仍核对实时状态。操作方法见 [网络启动](../../docs/architecture/pi5-network-boot.md) 和 [LCUS-1 控制](../../docs/architecture/pi5-relay-control.md)，精确记录见 [RP1 实机与介质登记](../history/system/2026-10-11-rp1-netboot.md)。

实机 FDT 的三个 RAM bank 合计 8GiB 减 4MiB 空洞，不推断空洞用途。`system/M04/T05` 完整 RAM 验收制品的可分配/直接映射量为 8,583,925,760 字节；已验 PCIe 链路包为 8,583,901,184 字节；BAR/SYSINFO 包为 8,583,892,992 字节；最新 M05 集成包为 8,583,307,264 字节，各自按精确 ELF/保留区计算。各自的三次启动均验证六个边界页和高地址实际域负载；不是全 DRAM 压测。GPIO/UART 联合候选可分配量为 8,583,159,808 字节且三轮恢复；旧低 128MiB/cache-off/on 结果保留原范围。RP1 EL0 新候选每轮可分配量恢复至 8,583,122,944 字节；固定映射四核已另验；一般并行应用、跨核回收、DMA 与完整性能仍待各自硬件门。

## 下一步

按 [本阶段收敛与关闭检查](../../plans/system.md#本阶段收敛与关闭检查) 推进；本次 [目标校准](../history/system/2026-10-12-scope-calibration.md) 不改变任务状态或已有验收范围。2026-10-31 新增的任务按 [审阅补充的推进顺序](../../plans/system.md#2026-10-31-审阅补充的推进顺序) 排期，M20 的优先级不变。

1. **从已合并的源码继续实现**：以 [本次 main 集成](../history/system/2026-10-25-runtime-checkpoint-integration.md) 的冻结源码为续作基线，优先闭合当前共享组机制的直接证明依赖，使用已封存工具验证实际根、独立激活规格、旧／新兼容及调用组合。每批新进展完成适用验证后先提交并推送，原失败和未运行项分别保留。
2. **M07/T00、M14/T00 生态审计（ADR-0013 决策 6 暂停期间不推进，恢复后推进；有界冻结 M07/T05、M14/T08 同受暂停约束，恢复后首先推进）**：按 [有限交付与审阅粒度](../../plans/system.md#t00-审阅粒度与有限交付) 和 [最新剩余范围](../history/system/2026-10-15-audit-convergence.md#剩余范围) 推进。九项接口选择、58 行通用头和详细调度契约已明确；glibc ABI 常量与有限配置选择已按 SPECIFIED_NOT_RUN 交接；继续完整 libc／字段／补充验收对应，再收敛其余配置、依赖／许可、平台环境以及 M14 的模块／provider／packaging／backend。完整 CPython 生态和最终兼容要求保留。M08/T00 当前范围不外推到新增调度行为；新共享路径须复核所有权、锁序、内存序与实际入口证明义务。 mmap 已形成与共享 VM 契约一致的实现交接，线程初始化失败清理与等待错误修复已形成通过宿主资格的连续移植补丁，后端／单调截止、原生身份／TSS／句柄寿命及 join 取消前提已有交接，启动属性失败处置与栈设置边界也已核对，单调等待后端／时钟失败及饱和截止已有明确适配，解释器栈配置的原子发布／创建快照已通过所选源码宿主 TSan 并形成原生交接，条件属性也已交接为调用内所有权，线程启动登记／失败回滚及包装引用清理已有可应用修复与原生交接，选中同步提供者错误也已有失败收容补丁，线程名配置上限／ABI／字节截断已有补丁和原生交接，原生名称提供者／fatal 收容与完整运行时消费者排空／重用仍另验；后续先处理下一项线程／等待／VM 功能的直接未知依赖，按适用契约推进，不把全部生态审计扩成每项机制的开工条件。文档与测试按 [约定与试点记录](../history/system/2026-10-25-docs-test-conventions.md) 的布局继续：新文档与测试只按新约定写，旧文件按大类分批迁移，[services 第一批](../history/system/2026-10-26-services-documentation-batch.md) 已合入；按大类的 Python 迁移已暂停；测试体系按 system/M20（[ADR-0013](../../docs/decisions/0013-system-rust-test-tooling.md)）分阶段改写为 Rust，阶段 0–1 已完成，阶段 2–3 进行中；阶段 2–4 期间 M07/T00、M14/T00 的生态审计暂停，恢复后新校验器一律用 Rust；未迁移的 Python 文件不再搬动而直接被替代；runtime／python 两类随 PR #5 合入已可开始；约定与 `xtask` 已在 main，新文档与测试只按新约定写。
3. 完成 M07/T01 一般静态 ELF／SDK 入口和固定 sysroot，补 Rust 独立重建；其验收依赖为 M07/T05 的有界配置冻结（同受审计暂停约束）与 M15/T00 的常驻拓扑。沿用已验 CRT、堆、TLS、文件／流与退出，让已有 C/Rust/C++ 消费者通过普通应用路径使用这些能力。
4. 按 [Go 最小机制前置](../../plans/system.md#go-切片的最小机制前置) 补动态线程创建／join、原子用户等待和 VM 生命周期（M15/T02–T03）。main 的 [共享线程组停止提案](../../docs/proposals/shared-group-stop.md)、初始化兼容桥与 owner 辅助定理纳入同一依赖闭包；实际 capture／预算／通知／回收／调用组合及并发和机器层义务仍须分别完成。[整组取消](../history/system/2026-10-22-shared-thread-cancellation.md) 与 [真实故障实验](../history/system/2026-10-22-shared-thread-fault.md) 已有有限 QEMU 证据；按 [故障提案](../../docs/proposals/shared-thread-fault.md) 继续补实际证明与捕获前后终态竞争，再接动态路径及共享撤权。按 [激活提案](../../docs/proposals/activation-admission.md) 采纳并复用的 owner／原始 CPU 修复，其当前分支结果见 [激活准入记录](../history/system/2026-10-23-activation-admission.md)。以此继续补两个真实入口的全域精化、完整错误帧、旧／新兼容及 quiesce_on／生命周期／调用闭包；保留 owner 失败统一 InvalidState、两入口优先级和完整输入域，不继承来源分支验收。[对象等待编译边界](../history/system/2026-10-23-object-wait-compilation-closure.md) 已接入完整真实库源码并约束来源身份；实际执行结果按该记录区分提取、生成代码、Lean 与聚合门。后续处理每核 Activation 数组／代数表示、独立全域精化及旧／新兼容证明，并经显式语义迁移审阅更新不适用的旧 OW-NEG-10／13；在此之前保持其必需性与失败边界，不把 anchor 缺失算作 theorem 拒绝。完整 required 与 feature 必须重新实际验收，不刷新旧哈希或套用不适用定理。E01/E02/E04 按固定操作／交错／失败矩阵补证据，不跨 EL0 持有管理器锁或借用，不让有限 profile 替代一般生命周期。
5. 在这些机制上完成 M07/T06 的原生 Go 分配／集合／文件／时间／goroutine 与真实服务往返，核对 M07/T02 的 Rust/C/C++ 切片及前置门。M07/T07–T09、M07/T03 和 E07 目标工程继续保持自身范围。
6. 收敛 M08/T01–T03 后扩展 T04：沿用 [Pi 5 固定映射四核](../history/system/2026-10-12-pi5-smp.md) 的平台结果，将应用调度、迁移／取消及共享映射失效／回收接入同一板级验收负载。每项新增共享路径先通过适用 QEMU；固定映射实机 PASS 不代替这一步。T04 另依赖 system/M16/T02（经 M04/T07、M16/T07）。
7. E03、E05/E06 继续移出本阶段；保留已有基线与未运行边界。完整 POSIX/GNU/Linux、动态库、网络/TLS、桌面及本地 Lean/Lake 按其既有任务交付，不能把这些完整实现偷换成当前 T00 的关闭前置。
8. `system/M04/T07` 板级诊断（亦为 `system/M16/T02` 与 M08/T04 的前置）、首次 Pi 5 DMA（`system/M16/T00`）、通用包分发（`system/M18/T02`）与整机 R05/R06 保持各自前置门。备用卡的既有记录为装在 Pi 5，续作仍核对实时状态；后续存储操作限已登记 CID/GPT 的 64 MiB，沿用 [网络启动](../../docs/architecture/pi5-network-boot.md) 与 [专用继电器](../../docs/architecture/pi5-relay-control.md)。CAS 独立主机画像不被 system 消费者参考替代。
9. M01 宿主计时与结算诊断继续开放，由 `system/M17/T06` 承接：既有运行时时钟保护及结算断言失败的具体错误值未输出。后续保留原 TCG 配置并记录错误枚举／计数器，定位根因；固定单线程通过不关闭此问题，也不放宽块 I/O 截止。

### 形式化续作约束

形式化随 System 功能进展同步推进；每次变更检查对应 V 任务，需要新的独立证明范围时按后续 V 编号登记，遵循 [滚动扩展规则](../../plans/system.md#随-system-进展滚动扩展)。

1. 沿用 [SYS-WAIT-001](../../docs/proposals/object-wait.md) 和 [证明驱动开发规范](../../docs/governance/proof-development.md)，已保全取消/超时证据并撤销本轮 CI 改动与阻断；CI/runner 统一留后续且只考虑自托管，不作为当前合并前置。本地 required/feature 验收要求保留，CI 配置与实际运行另行安排。先由 V07/T00–T03 恢复当前 main 的 required 与 feature 门；V07/T05 的精确候选 CI/main 与 V00/T04 扩展全门仍需实际验收，不能用已有叶子记录关闭。V06 范围迁移检查器已有本地 metadata 实现，真实 adapter、新增覆盖与完整门由 V07/T02 承接；既有 V06 COMPLETE 仅指历史等待试点。后续按 [SYS-AUTH-001](../../docs/proposals/object-authority-lifecycle.md) 推进 V00/T05 生命周期，V01/T02 共享等待及 V03/T06 真实共享/IRQ 对应保持各自门；硬件、SMP 与二进制分别验收。

## 证据索引

- [2026-10-31：casxi-system 实现审计与计划缺口补充](../history/system/2026-10-31-plan-gap-review.md)：17 个代理的只读审计与对抗核查结论、新增 M15–M19 与 V07–V09、任务拆分与依赖修订，以及留给实现仓库的文档漂移清单。
- [2026-10-26：main 既有清单漂移复核修复与 feature-gate 测试错误根因](../history/system/2026-10-26-main-drift-review.md)：kernel-state／unsafe／两份并发复核三项漂移的来历、逐项复核与修复，以及 `test_feature_gate` 错误的根因、背后阻断与三类修复条件（本批不修）。
- [2026-10-26：测试全部改写为 Rust 的取舍与分阶段方案](../history/system/2026-10-26-rust-test-rewrite-plan.md)：103,194 行 Python 工具清点、范围界定、工具 crate 架构、第三方依赖三方案、五个阶段与待决事项；规划记录，未改动 casxi-system。
- [2026-10-26：services 大类的文档与测试迁移（第一批）](../history/system/2026-10-26-services-documentation-batch.md)：九份功能文档、测试类别拆分、套件迁移、源码标注、复核与清单绑定的级联重固定、迁移映射，宿主检查 PASS，PR #7 合入 `841663a`。
- [2026-10-25：Python 运行时批次与文档测试约定的 main 集成](../history/system/2026-10-25-python-runtime-and-conventions-integration.md)：合入前核对、PR #5 与 PR #6 的宿主检查与 Python 全量结果、合并提交回读、冻结检查工作树状态。
- [2026-10-25：casxi-system 文档与测试约定及试点](../history/system/2026-10-25-docs-test-conventions.md)：现状诊断、四项用户决定、英文约定与 `xtask` 检查／文档校验工具、UART 功能文档与 runtime-audit-closure 记录试点、级联重固定与迁移映射，宿主检查 PASS，main 既有漂移列明。
- [2026-10-25：运行时审计与共享线程 main 集成](../history/system/2026-10-25-runtime-checkpoint-integration.md)：双控制器合并、工具资格与封存、实际集成矩阵、未通过门和精确 main 回读。

- [2026-10-23：pip 自签名 TLS 选定测试](../history/system/2026-10-23-pip-self-signed-tls.md)：隔离宿主正反执行、v1 失败与 v2 证书寿命修复、来源归档及尚未验收范围。

- [2026-10-23：对象等待编译闭包与来源身份修复](../history/system/2026-10-23-object-wait-compilation-closure.md)：完整编译输入、冻结证明清单与实际工具／formal 执行边界。

- [2026-10-23：激活 owner 与原始 CPU 准入修复](../history/system/2026-10-23-activation-admission.md)：实际修复前后反例、接收分支验证及仍开放的精化／兼容边界。

- [2026-10-23：线程引用编译闭包修复](../history/system/2026-10-23-reference-compilation-closure.md)：限定 REF 实际重验、保留 OW／feature 拒绝及激活主机诊断边界。

- [2026-10-22：共享线程真实故障实验](../history/system/2026-10-22-shared-thread-fault.md)。

- [共享组激活依赖修复与规格迁移](../history/system/2026-10-17-activation-migration.md)：40 项聚焦、1,064 项 Rust、新候选 52 次 QEMU；旧证明保留，正式精化与工具资格继续开放。

- [GNU libc Linux 层头文件与线程库系统调用处置](../history/system/2026-10-13-glibc-linux-layer-dispositions.md)：128 个 Linux 层头文件五类处置、七个占位文件替换、31 处线程库系统调用站点映射与 9 项待决，759 项测试及归档重算。
- [GNU libc 桩处置](../history/system/2026-10-13-glibc-stub-dispositions.md)：规划 sysdeps 搜索路径、358 桩（355 公开接口）五类处置与族服务对应、复用文件桩依赖、Rust／CPython／POSIX 消费者交叉，独立复核 14 项修正，750／780 项测试及归档重算。
- [Rust 标准库 unix 条件处置](../history/system/2026-10-13-rust-unix-conditions.md)：整 crate 模块树内 69 文件 938 处 cfg 站点与 42 处 `cfg_select!` 的 Casxi 评估、26 处被引用排除与 1 处排空模块的移植映射、12 处默认臂处置、323 个 libc 符号面，独立复核 10 项修正，740／780 项测试及归档重算。
- [CPython 标准库分层分区](../history/system/2026-10-13-python-stdlib-partition.md)：257 行按机械规则绑定来源与套件、五层六 cluster、不动点平台相关列表，两轮独立复核修正，660／662 项测试及归档重算。
- [Go bootstrap 工具链选型](../history/system/2026-10-13-go-bootstrap-selection.md)：go1.24.13 两宿主归档作外部信任根，静态工具与跨归档一致性，723 项测试。
- [GNU libc 原生配置交接](../history/system/2026-10-13-glibc-native-configuration.md)：三元组识别、Hurd 式端口目录、ABI 身份、启动向量、加载器与 NPTL 67 处裸系统调用，359 桩与内核 ABI 头库存，独立复核 14 条修正，729 项测试。
- [Rust 原生目标与标准库配置交接](../history/system/2026-10-13-rust-native-configuration.md)：14 项目标选项、15 处必需移植修改、unwinder 子句与七个测试入口，独立复核修正，722 项测试及四份归档核验。
- [Go 构建模式、原生提供者与 wheel tag 交接](../history/system/2026-10-13-go-provider-tag-handoff.md)：七种模式／cgo 选择、单一 unwind／atomic 域、原生 tag 顺序与 `abi3t` 排除，152 项测试及真实来源核验。
- [LLVM、CPython 与 CApath 配置交接](../history/system/2026-10-13-runtime-configuration-handoff.md)：所选构建／ABI／生成与生命周期责任、119 项测试及真实来源核验。
- [Texinfo 测试提供库与审阅边界](../history/system/2026-10-13-texinfo-audit-scope.md)：六个提供库、平台范围校准、372 项测试与真实离线解析刷新。
- [宿主 DBM 提供库与原生 C 参数](../history/system/2026-10-13-host-dbm-compiler-flags.md)：有限审计范围、提供库／编译接口交接、617 项测试及尚余依赖。
- [宿主配置、Lean 编译器选择与平台 CA 数据](../history/system/2026-10-13-tool-selection-ca-data.md)：三项集成边界、607 项测试、可重复 CA 数据及完整未运行范围。

- [启动工具来源、提供库选择与扩展验收契约](../history/system/2026-10-13-provider-selection-fixture.md)：GCC seed 消费绑定、Lean bundled 配置和 SQLite 原生夹具，569 项专项检查与明确的未运行范围。

- [审计粒度与后续验收边界](../history/system/2026-10-13-audit-convergence.md)：有限交付、平台边界审阅、提供者责任拆分与七处重复残余修正。

- [随机数、函数工具与编译目标审计](../history/system/2026-10-13-entropy-callables-target-audits.md)：getrandom、functools 和 cc 的局部对应、完整回归及 T00／后续实现责任校准。

- [形式化验证停止点与本地准入迁移](../history/system/2026-10-12-formal-validation-stop-point.md)：费用取消、本地目标超时、部分证据、scope metadata 实现与当前执行边界。

- [Lean 主线与功能证明流程落地](../history/system/2026-10-11-proof-development.md)：V06、真实等待提案、REF required 接入、状态组合和本地准入的证据与未验边界。
- [Option unwrap 工具修复与原生产模块证明](../history/system/2026-10-11-aeneas-unwrap-repair.md)：窄补丁/回归、实际七项契约、统一负例复核与后续工程边界。

- [Lean/Aeneas 失败根因复核](../history/system/2026-10-11-aeneas-failure-diagnosis.md)：原源码 as_mut 配置修复、unwrap 实现缺口、局部定理与选型范围修正。
- [实际模块双工具对照与后端选型](../history/system/2026-10-11-formal-backend-comparison.md)：实际泛型线程引用操作、Verus 完整契约/四类源码负例、Aeneas 提取阻碍、V05 及分层可信边界。

- [内核形式化主线与首阶段门](../history/system/2026-10-11-kernel-formal-baseline.md)：system/V00–V04、实际 wait core、工具/硬件可信边界、本地证明门及真实对象提取探测。

- [信号、构建钩子与测试提供库审计](../history/system/2026-10-13-signal-hook-provider-audits.md)：独立测试图、信号语义、完整 hook 提供者、pkg-config 与已加载审计工具绑定。

- [复制协议与原生提供库审计](../history/system/2026-10-13-copy-native-provider-audits.md)：临时文件、复制／类型协议、zstd-sys 稳定绑定和 extras 来源对应。

- [依赖配置、所有权与测试来源审计](../history/system/2026-10-13-provider-ownership-audits.md)：构建辅助测试图、弱引用、zstd-safe 和复制语料的精确对应与开放边界。

- [构建令牌、基础模块与压缩封装审计](../history/system/2026-10-13-foundation-provider-audits.md)：jobserver、CPython 五基础模块、Flit 来源及 zstd wrapper 的固定语义／测试绑定，保留完整审计缺口。

- [生产依赖图、构建前端与提供库审计](../history/system/2026-10-13-provider-frontend-audits.md)：完整所选 Cargo 图、Python build 前端、CaDiCaL 与 codec，对应剩余门和最终提交绑定。

- [上游源码与测试契约](../history/system/2026-10-13-upstream-source-contracts.md)：正式 Cargo 工具、完整 CPython 首组模块及 Lean cache／FFI／共享状态审查，保留剩余门和合并顺序。

- [线程、策略与归档语义审计](../history/system/2026-10-13-thread-policy-archive-audits.md)：完整串行消费者、安全元数据与全部库存站点归属、Lake 六组语义及 stage0 激活配置边界。
- [启动资源、串行控制器与引擎审计](../history/system/2026-10-13-boot-serial-engine-audits.md)：FDT／服务／等待／IPC 完整核心、URI／工具链语义、stage0 六归档及剩余审计边界。
- [运行时许可、引擎测试与并发语义审查](../history/system/2026-10-13-audit-coverage.md)：Unicode notice 修正、实际 Lean 测试及十项有条件并发论证，三项审计与合并门保持开放。
- [有条件并发审查与 GIC 顺序反例](../history/system/2026-10-12-concurrency-review.md)：所选发布、事务、停止和唤醒论证；主机验证与未覆盖前提。
- [Pi 5 固定映射四核启动](../history/system/2026-10-12-pi5-smp.md)：EL1/EL2 平台绑定、61 次模拟、三次实际四核冷启动及串口轮询修正。
- [原生线程创建与退出等待](../history/system/2026-10-12-thread-api.md)：单核标量三线程、存活进程权限与创建计费，最终 17 次模拟；清理超时及同条件重跑保留。
- [共享页表双线程与整组回收](../history/system/2026-10-12-thread-groups.md)：实际 EL0、独立栈／TLS／FP、保留父预算、失效重试及最终 16 次模拟。

- [同进程新增线程的原子准入](../history/system/2026-10-12-thread-admission.md)：拒绝回滚、准确身份／预算绑定、进程资源保留及五次既有模拟回归。

- [Python／Lean 系统接口与测试对应](../history/system/2026-10-12-engine-contracts.md)：17 项固定源码要求、测试前置／禁用／缺口及运行时所有权。

- [ASID 换绑与替换域执行](../history/system/2026-10-12-parallel-reuse.md)：新租约／物理页、全部接纳核实际运行、累计预算与再次回收。

- [普通额度饱和后的预留任务进展](../history/system/2026-10-12-parallel-saturation.md)：19 次饱和启动、57 个有效周期及回归，共 36 次模拟。
- [跨核类别与线程 CPU 预留](../history/system/2026-10-12-parallel-reservations.md)：共同周期、原类别计费、超支保留与最终 25 次模拟。
- [可复用跨核停止邮箱](../history/system/2026-10-12-reusable-stops.md)：同线程反复暂停／恢复／取消、迟到确认拒绝及最终 25 次模拟。

- [固定域跨核标量 IPC 与等待](../history/system/2026-10-12-parallel-ipc.md)：真实完成交接、取消／旧回复、33 次模拟与三次 CPU0 冷启动。

- [原生 C++ 初始线程标准库](../history/system/2026-10-12-native-cpp.md)：容器／析构、独立 sysroot 重建、失败诊断和五次 Pi 5 冷启动。

- [共用原生启动与内存授权](../history/system/2026-10-12-native-admission.md)：参数页失败回滚、授权堆、真实文件客户端和四次 Pi 5 冷启动。

- [授权文件描述符与 RPC 完成状态](../history/system/2026-10-12-file-adapter.md)：独立 EL0 文件消费者、丢包边界、恢复回归及 Pi 5 六轮文件验收。

- [运行中跨核取消](../history/system/2026-10-12-remote-cancellation.md)：实际 SGI 停止、CPU/预算保留与后续线程拒绝旧请求。

- [跨核工作通知](../history/system/2026-10-12-work-notifications.md)：持久标记、空闲唤醒、真实定时与工作通知区分。

- [固定域跨核分派](../history/system/2026-10-12-parallel-dispatch.md)：拥有型执行包、迁移、父预算结算与六次 CPU0 回归。

- [GIC 本核接口与共享路由权限](../history/system/2026-10-11-gic-authorities.md)：本核关闭、不可跨核传递权限及六次 CPU0 回归。

- [完整内核固定映射多核启动](../history/system/2026-10-12-integrated-smp.md)：持续入口、独立本核计时、失败保留与 CPU0 硬件回归。

- [字节级堆、初始 C 标准库与可复现 sysroot](../history/system/2026-10-11-native-libc.md)：上游分配器、TLS errno、ELF 边界、142 文件重建一致和三次 Pi 5 冷启动；完整标准库/SMP 边界保留。

- [持续内核每核执行与故障状态](../history/system/2026-10-11-local-execution-state.md)：本核固定记录、精确异常恢复和三次 Pi 5 单核回归。
- [每核 EL0 返回与实机回归](../history/system/2026-10-11-cpu-continuations.md)：共用 Header、固定多核完整上下文和三次 Pi 5 单核回归。
- [有界共享元数据事务验证](../history/system/2026-10-11-metadata-transactions.md)：单次事务、IRQ 恢复、独占 Controller 与后续每核状态边界。
- [固定映射多核启动验证](../history/system/2026-10-11-smp-startup.md)：M08/T01 独立探针、36 次 QEMU 与持续内核/实机边界。
- [原生 CRT、静态 TLS 与 C 程序实机验证](../history/system/2026-10-11-native-crt.md)：M07/T01 初始线程子范围、固定抢占覆盖、保留失败及后续堆/sysroot 边界。

- [接口清单与并发协议](../history/system/2026-10-11-audit-protocols.md)：来源/测试/依赖输入、unsafe 义务和未接入目标的跨核协议。

- [Go 标准库目标、依赖参考与原生启动数据](../history/system/2026-10-11-go-startup.md)：固定上游输入、Go 主机消费者及未接入的 CRT 数据契约。

- [运行时依赖、并发契约与通道测量](../history/system/2026-10-11-runtime-foundations.md)：E07 真实主机消费者、M08/T00 契约与 E03 测量入口。

- [服务更新与关机恢复联合验收](../history/system/2026-10-11-service-recovery.md)：T05 与 M06 既定范围结案、五处实机断电及正常关机。
- [持久文件与块服务联合验收](../history/system/2026-10-11-persistent-files.md)：T04 有界范围结案及 T05 入口。

| 主题 | 保留记录 |
| --- | --- |
| 固定 Go 配置闭包、系统语义与测试来源绑定 | [Go 配置审计](../history/system/2026-10-12-go-configuration.md) |
| SD 快照、EL0 写入与缓存启动边界 | [实现与验证](../history/system/2026-10-11-storage-snapshots.md) |
| SDIO 只读识别与驱动隔离 | [只读验收](../history/system/2026-10-11-sdio-readonly.md) |
| 持久存储专用卡、身份与主机校验 | [介质准备](../history/system/2026-10-11-storage-media.md) |
| 早期启动/协作时钟与原失败 | [R01 基础历史](../history/roadmap/R01-system-foundation.md) |
| Pi 5 各有限探针、平台资源与完整内核构建 | [板级历史](../history/system/pi5.md) |
| EEPROM/TFTP、LCUS-1 与拔卡后的冷启动 | [无卡网络启动记录](../history/system/2026-10-11-network-boot.md) |
| capability、标量 ABI、有界 call/reply | [IPC 历史](../history/system/ipc.md) |
| 调度/预算/join/四域额度 | [调度历史](../history/system/scheduling.md) |
| M02/M03、诊断、EL0 资源与完整上下文 | [用户态历史](../history/system/userspace.md) |
| 标准库、完整环境、多核、协同/汇编等需求修订 | [规划历史](../history/system/planning.md) |
| 新约束影响、完整内核串口工具、限定栈审查与写卡 | [上板准备](../history/system/2026-10-09-kernel-preparation.md) |
| 完整内核 IPC 实机失败、固定脚本修正与新候选 | [实机与修正](../history/system/2026-10-09-kernel-hardware.md) |
| BAR 探测、临时分配、受限 SYSINFO 与恢复 | [BAR/SYSINFO 验证](../history/system/2026-10-09-rp1-mmio.md) |
| 单核通知、受权信号、等待与回收 | [通知软件实现](../history/system/2026-10-09-notifications.md) |
| 用户单调时钟与 EL0 生成的等待截止时间 | [用户时间软件实现](../history/system/2026-10-09-user-time.md) |
| 受权通知等待取消、精确编号与竞争 | [用户取消软件实现](../history/system/2026-10-09-user-cancellation.md) |
| 通知等待按进程计费、控制预留及回收 | [等待容量软件实现](../history/system/2026-10-09-wait-capacity.md) |
| T05 合并与远端回读 | [发布基线记录](../history/system/2026-10-10-wait-integration.md) |
| 真实客户/服务联合恢复、追踪/测量与新上板候选 | [联合生命周期与上板准备](../history/system/2026-10-10-channel-lifecycle.md) |
| M05 集成候选三次冷启动、六轮回归与结案边界 | [单核集成实机验收](../history/system/2026-10-10-channel-hardware.md) |
| 同步预算转借、优先级传播、唯一计费与生命周期归还 | [同步预算软件验收](../history/system/2026-10-10-synchronous-budgets.md) |
| 跨类型等待所有者、标量取消/join、控制容量与 EL0 集成 | [共享等待软件验收](../history/system/2026-10-09-shared-waits.md) |
| 串行等待契约、原生模型比对及收据 | [等待模型验证](../history/system/2026-10-09-wait-lifecycle-model.md) |
| RP1 EL0 网络冷启动、交接及故障隔离 | [三次实机验收](../history/system/2026-10-11-rp1-netboot.md) |
| RP1 EL0 权限、换代、停机/隔离与软件边界 | [RP1 EL0 软件验收](../history/system/2026-10-10-rp1-el0.md) |
| GPIO17/GPIO27 回环、恢复与软件验证 | [GPIO 软件实现](../history/system/2026-10-09-rp1-gpio.md) |
| GPIO/EL0 UART 与平台服务三次继电器冷启动 | [联合实机验收](../history/system/2026-10-10-gpio-uart-hardware.md) |
| 内部 PCIe 初始化与 RP1 配置识别候选 | [链路验证准备](../history/system/2026-10-09-rp1-link.md) |
| PCIe/RP1 拓扑、根控制器只读探针与候选 | [RP1 准备](../history/system/2026-10-09-rp1-probe.md) |
| 全 bank 分配、高地址完整负载与边界采样 | [完整 RAM 验证](../history/system/2026-10-09-full-ram.md) |
| 独立 TTBR1 映射、块映射与完整 RAM 前置 | [映射验证](../history/system/2026-10-09-direct-map.md) |
| 缓存物理入口、代码发布、模拟与新候选 | [缓存验证](../history/system/2026-10-09-cached-kernel.md) |

原始日志、源码、测试与收据归 system；本仓历史正文中的旧编号/“当前”只代表当时。编号重排与管理同步没有重跑实现测试；外部同步范围和回读见 [Linear 登记](../linear.md)。

- [授权私有页面与 C 程序堆验证](../history/system/2026-10-11-private-pages.md)：Memory 权限、保留记账、九次模拟/三次实机及上游分配器边界。

# M07/T00、M14/T00 剩余审计收敛

工作状态：IN PROGRESS；验证结果：QUALIFIED。用户要求优先收敛这两个 T00，并在每批适用验证后提交推送。本文只登记实际完成的批次；任务关闭条件仍以 [System 计划](../../../plans/system.md#本阶段收敛与关闭检查) 为准。

## Hurd 来源分类修正

- system 提交 `89f23c5471baff0b440c684b4555c818a9d05f84` 已推送至 `docs/audit-closure` 并回读一致。
- 原分类仅排除 `sysdeps/mach/`，漏排 `sysdeps/hurd/` 和顶层 `hurd/`。修正后，三个 System V IPC 包装头归回 Hurd，三个头的外部调用者清单移除 Hurd 私有代码；公共 IPC 头仍选自 `sysvipc/`。
- 128 个头名、58 个通用候选、31 个直接系统调用位点与 67 个关键词出现次数不变。存在 Hurd 对应文件的通用候选从 18 改为 21，其中新增三项是内部包装而非 ABI 覆盖，不能据此判定公共头需要替换。
- 适用的四组回归共 **76 项 PASS**：Linux 层清单、glibc stub、glibc 原生配置、engine target contract。新增反例覆盖三个 Hurd 根、只被 Hurd 引用的头、IPC 包装和相似但不属于 Hurd 的路径。
- 固定 glibc/CPython 源归档重算 `SOURCE_INPUTS_VERIFIED`；最终内容收据为 system 相对路径 `artifacts/glibc-linux-layer-dispositions/20261016T013141.384604Z/summary.json`，SHA-256 `13c15d3ca6481cf1361af0a9e65e3131f125564021026291cc7c5d360065b4cf`。
- 文档/JSON 对应、相对链接、空白与受保护内核范围检查 PASS。没有原生构建、运行或新的完整形式化验收。

## 58 个通用头的逐项来源与 ABI 复核

- system 提交 `eb10178c6caf73aef508e3bd674f0a4fcaf58aee` 已推送至 `docs/audit-closure` 并回读一致；对应 `docs/glibc-generic-header-review.json` 与英文技术文档。
- 每项绑定计划 sysdeps 顺序选中的源文件及摘要：20 项采用公共定义、7 项保留空头、7 项保留声明；24 项须替换，归入 10 组未定 ABI。AArch64 NPTL semaphore、pthread sigevent、GNU IPC 的优先级已明确；不把头文件存在视为服务可用。
- 确认通用 stat 缺少 glibc statx 回退所需字段；通用 statvfs 的结构体 f_fsid 与 CPython 普通 Unix 整数转换不匹配；LP64 资源限制无穷值在特性模式间不一致。这些都保留为明确移植要求。信号帧/实时信号、IPC 私有指针、ioctl、限额和 VM 标志等 ABI 问题仍开放。
- **798 项测试、29 项适用集成检查 PASS**；固定源、运行时与引擎父契约、文档/清单/链接/空白全部通过。1,347 个输入与最终提交逐一绑定 PASS。
- 集成检查曾捕获上一批漏刷 runtime-target-contract 的本地摘要；本批已补齐并把新增四个审计文件列为上层必需输入。初次失败记录保留；以上 PASS 指修正后的最终内容。
- 最终收据为 system 相对路径 `artifacts/generic-headers-integration/20261016T014416.924497Z/summary.json`，SHA-256 `63ee5a1261b97f265929a4b5d20c6c32d69fbe7be28fba15681575dc66cb0d87`；同目录有提交绑定收据。
- 未执行原生 configure/build、目标运行或完整形式化门；M07/T00、M14/T00 保持开放，M08/T00 源码范围未改变。

## Rust 编译器 LLVM 来源缺口关闭

- system 提交 `4314a5366ac00d1c9ea522cbfdb13a3d27081d47` 已推送回读。固定 Rust `b940084d7eb6a299eb4bfeb8e34901bc051e7ac4` 的 `src/llvm-project` 子模块为 `1b9c0d5ff9bbe7634aead059efe6b11a7eeba145`；独立归档 277,657,005 字节，SHA-256 `c513d3e650087e77e2917c3470d08dfc10fe37470c35e59aa6cba0946dcb04f1`。
- 固定提交的上游 API 对应关系、版本文件（默认 23.1.1）和 LLVM 组件许可证均绑定。`compiler-llvm-source-identity` 从 AUDIT_OPEN 改为 SPECIFIED_NOT_RUN；Rust 原生配置剩余两项未知仍为目标选项、libc ABI 对应方法。宿主编译器完整配置/依赖/逐对象许可证与测试没有因此结案。
- **44 项测试、7 项适用检查 PASS**，包含新增错误 gitlink/归档、混用应用 LLVM、漏掉版本/许可证输入的拒绝；固定归档和父运行时契约联检通过，1,347 个输入绑定最终提交 PASS。
- 最终收据：system 相对路径 `artifacts/rust-llvm-identity-integration/20261016T015228.457235Z/summary.json`，SHA-256 `9f0f241f2daa4c8ac625d097fc734be72724218484b4672bb6245975236075f1`。没有编译器重建或目标执行；应用 C/C++ LLVM 23.1.3 保持独立，跨版本 bitcode/LTO 仍排除。

## 七项标准库补充验收选择

- system 提交 `5f88813850c5d5336ba4e6c0740bb67665df000b` 已推送回读；为没有绑定独立上游测试的七个模块增加具名原生验收夹具与运行说明，没有改变模块分类或语义审计状态。
- `_overlapped`、`_scproxy`、`nt` 验收外来平台扩展确实不存在；`_aix_support` 验收纯辅助模块可导入且 Casxi 配置不调用 AIX 分支；`this`、`antigravity` 验收固定输出和可拦截副作用。`turtledemo` 分开验收导入与真实 Tk 查看器的加载、绘图、清空、停止和销毁。GUI 验收不能用无显示环境的跳过替代。
- `untested-modules` 从 AUDIT_OPEN 改为 SPECIFIED_NOT_RUN，仅关闭验收选择未知项。所有七项原生执行仍 NOT_RUN；夹具拒绝非 Casxi、错误版本或非隔离解释器，目标启动器另绑定真实构建身份。
- **802 项测试、30 项适用集成检查 PASS**；1,349 个输入绑定最终提交 PASS。新增反例拒绝遗漏模块、虚报执行、漏掉 Tk 生命周期与夹具漂移。
- 最终收据：system 相对路径 `artifacts/python-uncovered-integration/20261016T020030.113370Z/summary.json`，SHA-256 `7cd1306b5e9d2b48dd2bf5aab28c3d801c0fa85505ac94dc7a68480672d95f87`；同目录有提交绑定收据。没有原生解释器或 GUI 执行，M14 平台分支、原生扩展及完整依赖审计仍开放。

## 剩余范围

M07/T00、M14/T00 均未关闭。58 项候选已完成这一层来源/定义复核，24 项替换 ABI 与详细调度契约仍待确定；运行时和 Python 配置、来源/许可证及测试对应继续收敛。未来运行义务不能承接尚未确定的接口或依赖。

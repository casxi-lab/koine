# M07/T00、M14/T00 剩余审计收敛

工作状态：IN PROGRESS；验证结果：QUALIFIED。用户要求优先收敛这两个 T00，并在每批适用验证后提交推送。本文只登记实际完成的批次；任务关闭条件仍以 [System 计划](../../../plans/archive/system.md#本阶段收敛与关闭检查) 为准。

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

## Rust 原生目标选项定案

- system 提交 `728e34606009cbf181e695c5d7778c80c92713ac` 已推送回读；原六组参考项的 18 个值已固定，并各有源码依据、正反验收和 NOT_RUN 边界。
- 两个固定 LLVM 版本在原生 AArch64/GNU 三元组上的 ELF/LP64 数据布局一致；源代码目前将 Casxi 识别为未知 OS。原生 Clang 会选择 Generic_ELF，SDK 仍需显式绑定 sysroot、启动对象、提供库与 LLD，不能据布局一致宣称原生驱动可用。
- 选择非叶帧指针、内联栈探测、完整 RELRO、rpath、静态 PIE 及嵌入 DWARF；明确普通配置的额外插桩拒绝。Rust 默认动态 TLS 使用 TLSDESC；TLSDESC 是访问机制，不是第五个 Rust TLS 枚举。额外 sanitizer/race/fuzz 配置的父审计范围保留。
- `target-option-decisions` 从 AUDIT_OPEN 改为 SPECIFIED_NOT_RUN；Rust 原生配置记录剩余一项未知是 libc 绑定与 C 头的 ABI 对应方法，至少覆盖已经测量的 323 个符号。目标选项落地、代码生成／链接检查与目标运行都未执行。
- **45 项测试、7 项适用检查 PASS**，155 个源码成员和 166 个锚点绑定；反例覆盖遗漏选项、遗漏另一套 LLVM、错误目标／TLS／提供者和虚报执行。1,349 个输入绑定最终提交 PASS。
- 最终收据：system 相对路径 `artifacts/rust-target-options-integration/20261016T021431.431623Z/summary.json`，SHA-256 `52e1d7b8b9d085a2e6e619f9d0e45886fdf02ad9b28d4dd8c9109fd10abf60d0`；同目录有提交绑定收据。

## libc ABI 检查工具资格

- system 提交 `15f158d22eb3323c57637efd0cab4b3db7229023` 已推送至 `docs/audit-closure` 并回读一致；固定 libc 0.2.189 的 VCS 来源、上游 libc-test 锁定的 ctest 0.5.1、25 个 BUILD 依赖及三种宿主平台的 Cargo 特性／边。新增独立检查器和复现夹具，不增加内核 Cargo 依赖。
- 源码审查发现 ctest 原有函数／外部变量检查只比较地址，未比较声明类型。真实反例确认上游接受错误参数／返回值签名。九文件精确补丁新增 C 类型静态断言、保留可变参数与变量限定，并拒绝未支持的调用约定；字段大小通过指针类型计算，避免加载全零的非法函数指针。
- 通用任意字节往返和两个 pthread 聚合初始化器的原始字节比较被明确排除，须以具名合法值／生命周期验收补齐。323 个最低消费符号与全部所选原生公开项的完整覆盖、补充验收及工具／模板／生成产物许可归属仍为三项 AUDIT_OPEN；没有把关闭漏检误写成原生 ABI 对应已完成。
- **52 项 Python 回归、10 项适用集成检查 PASS**；固定工具真实执行 **15 个宿主资格用例 PASS**，其中一个正常用例、13 个应拒绝变体和一个上游漏检复现。负例必须在指定阶段命中指定诊断；普通编译失败不能替代预期拒绝。
- 最终集成收据：system 相对路径 `artifacts/libc-abi-checker-integration/20261016T033416.643191Z/summary.json`，SHA-256 `f1d1d221ea566e935abde3333a28dbfa9f9db0555f059810a37b9ad96938a81e`；同目录提交绑定收据为 **1,364 个输入 PASS**。宿主用例收据为 `artifacts/libc-abi-qualification/20261016T033416.642936Z/summary.json`。
- 初次宿主 SDK 配置失败和补丁格式的空白检查发现均已保留；最终资格使用固定 Rust 编译器、Apple Clang 与实际 macOS 26.2 SDK。该宿主工具执行不能替代所选原生 Clang/glibc、原生运行时构建、目标执行或完整形式化门；这些范围仍 NOT_RUN。

## libc ABI 最低符号集对应

- system 提交 `b05a4f4004989bbfa240e9d3050cbe0233b3c9c8` 已推送至 `docs/audit-closure` 并回读一致。323 个最低消费名称逐项对应到 27 个公共头、11 类检查方法和正反验收；`stat` 的类型与函数分别登记，共 324 条命名空间对应项。55 个固定 glibc 源文件及 libc reexport／GNU wait helper 源码绑定对应路线。
- 普通常量增加无损转换要求，避免 C 窄化转换掩盖数值错误；整数类型须验证布局、符号性及合法值双向调用，结构体须逐公共字段核对偏移、大小和 C 指针类型。特殊方法分别处理不透明 DIR、core::ffi 重导出、信号处理器／哨兵、八个 wait-status helper、pthread 存储／初始化器和线程栈下限。
- 明确 GNU LP64 默认与显式 64 位文件／时间头两种检查模式。wait 的布尔谓词及 core 标志在 C 侧归一化，不能把 C 的 0x80 与 Rust bool 直接作整数相等比较。补充调用只使用合法值和真实句柄，不读取填充字节或伪造可调用指针。
- 确认四类原生定义仍未知：通用 `bits/errno.h` 会报端口不完整，`bits/ioctls.h` 为空，所选路径缺少 `PTHREAD_STACK_MIN`，通用 `bits/stat.h` 缺少 `UTIME_NOW`／`UTIME_OMIT`。均保留 AUDIT_OPEN，分别交叉引用 errno、ioctl、栈／TLS、文件布局 ABI；不直接复制 Linux 数值。
- **56 项 Python 回归、10 项适用集成检查 PASS**；真实宿主资格扩展为 **18 个用例 PASS**，新增字段宽度、同尺寸错误字段类型及回调字段返回类型三类拒绝。覆盖退化测试拒绝丢失 stat 双身份、将特殊值误用原始字节比较、消除未定定义、漏掉负例和错位源码锚点。
- 最终集成收据：system 相对路径 `artifacts/libc-abi-minimum-integration/20261016T035538.586332Z/summary.json`，SHA-256 `2d39a4e5fba8436e28d6ab0802e65e77ee79560bc303e9af285beaf1731edc21`；同目录提交绑定收据为 **1,366 个输入 PASS**。宿主用例收据为 `artifacts/libc-abi-qualification/20261016T035538.586132Z/summary.json`。
- 补丁附带 ctest 的原始 MIT／Apache 许可文本并校验与固定上游一致；补丁采用 MIT 选项，完整 BUILD／生成产物归属仍开放。最低对应表不代替实际原生展开、独立完整公开导出／字段／类型闭包或可运行的补充用例；libc ABI 方法、M07/T00、M14/T00 均未结案，原生构建／执行仍 NOT_RUN。

## libc 独立导出清单与覆盖关联工具

- system 提交 `aabd94aee5ff22ad2f52933f3644f8d5f88757a1` 已推送至 `docs/audit-closure` 并回读一致。新增独立 Rustdoc JSON 导出清单工具，与 ctest 的语法访问器分开核对；绑定固定 Rust 源归档中的 9 个 JSON 格式／转换及 core 类型来源成员。
- 工具保留公开路径与类型／值等命名空间，展开具名及 glob 重导出，纳入隐藏导出、继承字段／方法、私有布局字段和签名类型闭包。缺失节点、歧义导出、循环和不支持的外部定义明确拒绝；覆盖关联要求每个实体对应正确生成检查类别或具名补充验收，不允许遗漏和无归属生成项。
- **56 项 Python 回归、11 项适用集成检查 PASS**；既有 **18 个 C/Rust ABI 宿主用例**及新增 **19 个导出工具用例 PASS**。手写夹具有 36 个实体／1 个支持类型，真实固定 libc 的直接宿主源码压力检查得到 5,089 个实体／5 个支持类型；后者未运行 Cargo build.rs，也不是 Casxi 配置或原生 ABI 验收。
- 最终集成收据：system 相对路径 `artifacts/libc-export-integration/20261016T042528.054888Z/summary.json`，SHA-256 `4c8ec70c4c63156a32119e62544d9a43d9633c91e68de60e43a8b6b9edc51670`；同目录提交绑定为 **1,369 个输入 PASS**。导出宿主收据为 `artifacts/libc-exports-qualification/20261016T042528.054878Z/summary.json`。首次压力检查的 crate-name 不匹配失败保留，修正后最终验证通过。
- `EXPORT_INVENTORY_ONLY`／`COVERAGE_LINKS_ONLY` 只证明抽取与关联检查。实际原生源码／工具／cfg／extern 身份捕获、逐项投影语义审阅和补充验收仍须完成；工具不会凭 Rustdoc JSON 声称输入已认证。三个 libc ABI 审计缺口和两项 T00 仍开放，没有新的原生运行、发行许可或完整形式化验收。

## libc 检查器与生成材料来源归属

- system 提交 `669df647965ed8d3195b3aacdd815e4e2a28511c` 已推送至 `docs/audit-closure` 并回读一致。25 个固定 BUILD 包逐项记录许可选择、生成／运行角色；MIT 选项之外，unicode-ident 的固定 Unicode 17 表还须保留 Unicode-3.0 声明。
- 11 类内嵌／派生／生成材料绑定 118 个源码成员。逐项处理 Askama 的 once_map API 来源、proc-macro2 的条件 literal-escaper、Zmij 固定 C++ 移植、Rust 派生工具片段、Windows 条件模块、未选中的 lexical／基准／文档材料，以及 host 宏生成代码和 ctest C/Rust 模板。三个原始归档仅为来源证据，不扩张 25 包 Cargo 构建图。
- 新增 BUILD 与生成测试源码两份声明文件，由固定归档逐字节重建并核对；保留原始作者及权限文本。生成测试中的 substantial ctest 模板代码具有明确归属；原生头、内联／宏、CRT／libc、Rust／编译器运行库、SDK 和项目源码分别保留自身提供者责任，不能用 MIT 模板声明替代。
- `selected-output-attribution` 从 AUDIT_OPEN 改为 **SPECIFIED_NOT_RUN**：关闭所选检查器／模板材料的来源与归属方案未知项，实际发行物的对象／链接图与声明核验仍 NOT_RUN，distribution_approval 仍为 false。libc ABI 方法还剩原生完整覆盖及合法值补充验收两项开放；父运行时／编译器发行审计未因此结案。
- **59 项 Python 回归、11 项适用集成检查 PASS**；既有 **18 个 ABI 与 19 个导出宿主用例 PASS**。新增反例覆盖漏包、漏内嵌出处、丢失 Unicode 附加条款、错误开启 lexical 特性、生成模板无声明、原始声明变化、越界摘录和虚报发行完成；初次测试发现缺少声明时抛出 StopIteration，已改为明确拒绝并重验。
- 最终集成收据：system 相对路径 `artifacts/libc-attribution-integration/20261016T044018.188423Z/summary.json`，SHA-256 `bf0c09f0976ff39ace261f42879a04ebeb0ba9046bb14b1d1b0be2f0cbf4bcb0`；同目录提交绑定为 **1,371 个输入 PASS**。两组宿主收据分别为 `artifacts/libc-abi-qualification/20261016T044018.188045Z/summary.json` 和 `artifacts/libc-exports-qualification/20261016T044018.188411Z/summary.json`。没有原生生态构建／执行或新形式化验收。

## 原生文件 ABI 与时间戳定义

- system 提交 `848eebd9285534a6e9bda9e3537bf236ca2946ff` 已推送至 `docs/audit-closure` 并回读一致。原生 AArch64 LP64 的 `stat`、`dirent`、`statvfs` 三项替换已有字段类型／偏移／对齐、默认／POSIX／GNU／64 位可见性及六组具名正反验收契约；状态由 AUDIT_OPEN 收敛为 **SPECIFIED_NOT_RUN**。其余 21 项头替换、9 组 ABI 继续开放，父 generic-header／kernel-ABI 义务没有关闭。
- 契约规定文件元数据保留 64 位身份／link count 和纳秒时间；明确 `statx_generic.c` 的 nlink／blksize 窄化风险及原生 EOVERFLOW／输出不变要求。目录记录必须支持超过 255 字节的名称，固定 d_name 数组只约束旧 `_r` 接口；补齐可变记录上界、游标代际、描述符归属与清理。Linux FUSE 长目录测试需要原生可注入提供者，兼容符号是否存在由真实 dlvsym 结果决定，不能略过对应断言。
- `statvfs.f_fsid` 定为 unsigned long，与 st_dev／statfs 双 32 位身份对应；补齐上游测试要求的 `f_type`，保留真实路径参数。statfs 的块数按 statvfs.f_frsize 计，单独核对统计单位与建议传输大小。`UTIME_NOW=-1L`、`UTIME_OMIT=-2L` 与 Rust c_long 及权限／原子更新时间契约绑定，libc 最低对应中的时间戳定义已规定；errno、ioctl 和栈／TLS 三类定义仍未知。
- **819 项 Python 回归、33 项适用集成检查 PASS**；新增独立 AArch64 C/C++ 声明资格 **23 个用例 PASS（12 正常／11 拒绝）**，含窄 link count、聚合 fsid、窄目录名、cookie 符号性、缺失纳秒／f_type、错误哨兵类型及可见性反例。23 个本地文档链接／锚点和空白检查通过。父级清单首次遗漏两个新夹具时，关联回归明确失败；补齐后重验通过，未放宽规则。
- 最终集成收据：system 相对路径 `artifacts/file-abi-integration/20261016T050755.788702Z/summary.json`，SHA-256 `5f74f36819d4e3498e23de5bbbabbf9d233a71cdc10c38933e15f6bca70ff109`；同目录提交绑定为 **1,373 个输入 PASS**。声明资格收据为 `artifacts/glibc-file-abi/20261016T050846.482456Z/summary.json`。固定源证据涵盖 glibc 消费者／测试与 CPython 配置、posixmodule、test_os；源归档核验通过。
- 声明资格只验证拟定布局及反例，未使用已安装 Casxi glibc 头、未构建或运行原生服务，不是原生 ctest／CPython 验收。原生头与适配器实现、完整 libc 对应、Linux 兼容转换及六组目标运行仍 NOT_RUN。M07/T00、M14/T00、发行和完整形式化均未结案；既有两项形式化适配错误不变。

## 原生 GNU errno ABI 与语言错误路径

- system 提交 `4444f33753f6916e6986407cfe1dc0f1a3b62c97` 已推送至 `docs/audit-closure` 并回读一致。固定 131 个独立正 int 数值和 3 个别名、线程 errno 槽与 GNU 访问器、loader 私有槽约束、API 特定返回方式和具名服务转换。数值选择与固定 asm-generic 一致，不选入 Linux sysdeps，也不混用初始 newlib 的不同错误码。
- `native-errno` 从 AUDIT_OPEN 收敛为 **SPECIFIED_NOT_RUN**，绑定六组目标正反验收；最低 libc 对应中仍未知的定义剩 ioctl、栈／TLS 两类。完整 native libc 覆盖、合法值补充测试、21 项头替换的 9 组 ABI 和父级审计均未关闭。
- 五个固定归档、37 个源码成员及初始适配器来源绑定。Rust 的 errno 访问器与整数返回错误文本路径分别明确绑定 `__errno_location`、`__xpg_strerror_r`，两处条件修改记录精确原文／输出摘要。glibc `posix/test-errno.c` 将 EISDIR 当作 open flags 的调用改为 O_WRONLY，保留期望 EISDIR 及真实目录环境；这是待集成的源补丁契约，不宣称原生 port 已构建。
- 原生验收保留 1/2/4 核线程隔离、重入／并发动态加载、信号／取消和不确定 RPC、副作用安全、GNU/XSI 文本接口、locale／malloc 插桩／fork，以及 CPython errno 别名反向表、OSError 文件名／子类和跨语言即时捕获。初始有界适配器的非零 reserved/error 组合与完整 native 严格错误规则分开记录，未改写既有初始实现。
- **828 项 Python 回归、35 项适用集成检查 PASS**；独立 errno 资格 **14 个用例 PASS（5 正常／9 拒绝）**，包括固定源宏比较、132 个 GNU 名称项（含零）及 AArch64 C11／C++17／汇编检查。32 个本地链接／锚点和空白检查通过。首次资格因汇编拒绝诊断匹配不准确而 FAIL，保留收据，修正为具体诊断后通过；没有将任意编译失败视为合格反例。上游许可文本的原有 EOF 空行触发首次集成空白失败；新增仅作用于该文件的 Git 空白例外，原文逐字节保留。最终收据复用已通过且输入未变的 34 项检查，只重跑该空白门，并绑定新增属性文件。
- 最终集成收据：system 相对路径 `artifacts/errno-abi-integration/20261016T054358.599458Z/summary.json`，SHA-256 `be322b77c7dc9588bde695ba9a7326c2728282f1693f4be5a105338a1b1e91f5`；同目录提交绑定 **1,382 个输入 PASS**。errno 资格收据为 `artifacts/glibc-errno-qualification/20261016T054112.774185Z/summary.json`。夹具附带固定 UAPI 原始 GPL-2.0 与 Linux-syscall-note 文本并逐字节核对；完整发行审批仍为 false。
- 声明与来源检查不等同安装后的 Casxi 头、实际 native libc／Rust／CPython 运行，也不等同线程／loader 验收。M07/T00、M14/T00、完整形式化和发行继续未结案；既有两项形式化适配错误不变。

## 原生 ioctl、终端与接口控制 ABI

- system 提交 `97e0d11da38eabeae61609cc8fc110f899821667` 已推送至 `docs/audit-closure` 并回读一致。41 个原生请求、61 个公开常量／别名／掩码、7 种布局及六组正反验收已规定；paired ioctl 两项头替换由 AUDIT_OPEN 收敛为 **SPECIFIED_NOT_RUN**。其余 19 项头替换的 8 组 ABI 继续开放；libc 最低对应中仅剩栈／TLS 定义未定。
- 固定三个归档、59 个源成员。保留 unsigned long 请求宽度，明确无第三参数、scalar int 与指针三类调用，禁止无条件 va_arg、64 位请求高位截断与 Linux 编号透传。FIOCLEX 按 fd、FIONBIO 按共享打开描述符生效；safe-copy、权限／代际、取消与已提交操作不得被 CPython EINTR 重试重复执行均有契约。
- 规定 GNU termios／net-if 布局、MIN/TIME、窗口像素、作业控制、PTY 命名／最后引用挂断、packet mode 与物理设备能力边界。固定 glibc 尚缺 POSIX.1-2024 窗口函数，明确原生声明／wrapper 责任；信号等其他 ABI 未被连带关闭。
- 源审查确认 GNU getifaddrs 仅 IPv4、广播失败分支和空集清理存在缺陷，__ifreq 使用 realloc 后的旧指针且无法区分空集与错误；原生替换、internal int 返回值及两个消费者适配均已规定，resolver 的 shrink/assert 路径也需修复。openpty 忽略配置失败、login_tty 忽略部分 session／dup 失败，均要求原生检查和失败清理。机械 GENERIC_C_REUSED 统计保留为候选，不再误作语义准入。
- **838 项 Python 回归、38 项适用集成检查 PASS**；独立 AArch64 声明资格 **20 个用例 PASS（8 正常／12 拒绝）**，使用 C11／C++17、GNU／POSIX 视图、私有声明与固定上游布局参考。反例覆盖错误布局／类型／请求／可见性／可变参数；本批 46 个本地文档链接（含 2 个锚点）及空白检查通过。
- 最终集成收据：system 相对路径 `artifacts/ioctl-abi-integration/20261016T062101.284469Z/summary.json`，SHA-256 `025cb1c13f5e72e65335b3bc09a36ec5b5ea5055b43cc257c793bafce90b7c04`；同目录提交绑定 **1,389 个输入 PASS**。声明资格收据为 `artifacts/glibc-ioctl-qualification/20261016T062137.850087Z/summary.json`。源码哈希与审计父子绑定通过；没有 installed sysroot、原生 libc／Rust／CPython、服务行为或 Linux 兼容执行结论。
- M07/T00、M14/T00、发行和完整形式化继续未结案；M08/T00 既有本地源范围不变，既有两项形式化适配错误仍开放。

## 原生 pthread 栈与 TLS 准入契约

- system 提交 `c31aad7eec154a219f57233327e932749069bb47` 已推送至 `docs/audit-closure` 并回读一致。`native-stack-minimum` 从 AUDIT_OPEN 收敛为 **SPECIFIED_NOT_RUN**：PTHREAD_STACK_MIN 固定为 C int 131072／Rust usize，sysconf 返回相同下限；在 4-KiB 原生页上保守保留 AArch64 数字下限，不选入 Linux 头。至此 errno、ioctl、文件时间戳及栈／TLS 四类最低原生定义均已有契约，但完整 libc 对应仍未关闭。
- 44 个固定 glibc／Rust／CPython 源成员绑定。核实 TLS_DTV_AT_TP 路径的 pd 与 stacktop 各消耗一个线程描述符区域，规定 T／D／对齐共同计算的内部最小栈查询、向上取整、实际剩余空间、非零 64-KiB 保护区、用户自备栈和资源失败清理。Rust 精确源编辑要求静态／共享 SDK 强绑定匹配的 __pthread_get_minstack；这是固定 SDK 的内部 ABI 依赖，不是可移植公共函数。
- 原生 pthread_getattr_np 必须通过 loader 的真实初始栈记录替换 /proc/self/maps 路径。静态 TLS 几何与 surplus 在线程准入前冻结，后加载 IE 模块必须适配既有空间；DTV／析构／DSO 寿命、缓存额度、失败后跨核排空及用户栈不被释放均有具名正反验收。零 guard／用户栈的 POSIX 用法保留，但不得宣称有默认受保护运行时的防护。
- **846 项 Python 回归、41 项适用集成检查 PASS**；独立声明／算术资格 **10 个用例 PASS（4 正常／6 拒绝）**。AArch64 C11／C++17 声明与宿主 C／C++ 对照使用 **590 组**具名、固定随机和对齐边界输入；反例拒绝遗漏第二描述符、向下取整、遗漏 guard／剩余栈下限和错误公开数值／类型。37 个本地链接（含 1 个锚点）及空白检查通过。
- 首次资格因宿主编译没有显式 SDK、找不到 stdio.h 而 FAIL，失败收据保留；绑定 macOS 26.2 SDK 及设置文件身份后通过。没有把任意编译失败算作预期反例，也没有把这次 SDK 配置问题描述成原生运行结果。
- 最终集成收据：system 相对路径 `artifacts/stack-abi-integration/20261016T064827.959220Z/summary.json`，SHA-256 `a4d03f9083dd10ddc643311ad3d89a54a42d7d39185258ef4bcf7c74d8ee3dee`；同目录提交绑定 **1,395 个输入 PASS**。资格收据为 `artifacts/glibc-stack-qualification/20261016T064900.455481Z/summary.json`。算术夹具使用合成 D／T／A，不是已配置 NPTL 尺寸、真实 VM、线程／TLS 或回收执行证据。
- M07/T00、M14/T00、发行和完整形式化仍未结案；其余 19 项头替换的 8 组 ABI、原生完整对应和合法值补充验收继续开放。信号／备用栈与 Rust 溢出诊断没有因最小栈契约被关闭，既有两项形式化适配错误不变。

## libc 合法值补充验收

- 2026-10-16（America/Los_Angeles），system 提交 `f3e1e1cf661a7fffafb6a6937805e224cb070bf2` 已推送至 `docs/audit-closure` 并回读一致。本批补齐最小集合的七组可执行验收方法：常量、标量、结构体合法值、目录／void 指针、等待状态、信号、pthread。完整原生对应和补充映射两项 AUDIT_OPEN 仍未关闭；不是以新用例数量替代完整覆盖。
- 固定 libc 0.2.189 归档，使用 Rust 1.99.0 编译并执行真实 build.rs，记录 HOST/TARGET、std feature、cfg/check-cfg 输出，绑定全部解包源与实际使用的 206 个 C 源／头文件输入。此处为 aarch64-apple-darwin 的直接 rustc 宿主资格，不宣称 Cargo 解析、Casxi 配置或原生构建已通过。
- 161 个最小标量常量及 PTHREAD_STACK_MIN 按原始整数值无损比较，13 个整数／core 类型执行合法边界双向调用；11 个结构体交换合法值及具名字段，不比较 padding。真实 DIR 单一关闭、fdopendir 所有权、六类 pthread 存储／令牌、C 静态／Rust 静态／动态同步对象、带谓词和截止时间的条件等待、线程创建／join、信号投递／恢复均已在独立宿主进程执行。
- 八种 wait 宏／helper 对照 **65,539 个整数状态**，另观察实际退出、停止、继续和信号终止。八个定向变异覆盖常量输入、标量回调、C 结构体返回、目录指针返回、wait 谓词、信号哨兵、线程回调值和 pthread 布局守卫；均成功编译链接后到达指定断言，不以崩溃、超时或无关编译错误代替预期拒绝。错误布局在 C 初始化前拒绝，join 失败不展开仍被线程引用的栈参数。
- **847 项 Python 回归、42 项适用联检 PASS**；合法值资格 **15 用例 PASS（7 正常／8 拒绝）**。两篇改动文档的 26 个本地链接（含 1 个锚点）及空白检查通过。首次生成 Rust 代码因多余括号而编译失败，原始失败收据保留，修复后重验，没有把编译失败计入负例成功。
- 最终联检：system 相对路径 `artifacts/libc-valid-values-integration/20261016T071514.870439Z/summary.json`，SHA-256 `6e42a2f04a64c26150576aec88bef9728992a90e68ebdd8de11296b116da2c32`；同目录提交绑定 **1,398 个输入 PASS**。本批资格收据 `artifacts/libc-valid-values/20261016T071514.578068Z/summary.json`。生成源码、编译命令、宿主 SDK／工具身份和具体拒绝断言均留在 system 产物中。
- 后续须把实际原生展开、feature／link／CPU 配置与全部导出／字段映射接入验收；现有 11 个具名字段不代表全字段值覆盖，原生初始化器判别字段、额外宏／inline／按值接口、信号／备用栈及完整栈／TLS 准入仍需对应。其余 19 项头替换的 8 组 ABI 未因宿主用例关闭。M07/T00、M14/T00、发行、原生运行与完整形式化未结案；M08/T00 既有本地范围及两项既有形式化适配错误不变。

## 原生系统身份 ABI 与读取边界

- system 提交 `46ffe2f689ae9bd1594224db760287ed44ca2618` 已推送至 `docs/audit-closure` 并回读一致。`bits/utsname.h` 的 identity 替换由 AUDIT_OPEN 收敛为 **SPECIFIED_NOT_RUN**：六个 256 字节数组、1536 字节结构、对齐 1；GNU/严格模式只改变第六字段的公开拼写，不改变布局。HOST_NAME_MAX/sysconf 定为 255，MAXHOSTNAMELEN 定为 256，其他 limits 选择仍开放。尚余 **18 项头替换、7 组 ABI**。
- 固定源确认通用 uname 与已选 gethostname 会互相调用，且通用 uname 不初始化新增域名字段；明确原生快照提供者及两个 setter 的替换责任。规定名称字节／NUL／短缓冲行为、原子发布、权限／代际、fork/exec 引用、信号和服务重启边界；五组原生正反验收均保留 NOT_RUN。
- getter 语义分别验证：gethostname 短缓冲返回 ENAMETOOLONG，getdomainname 保留固定 GNU 源的截断成功行为。补齐最大长度名称导致 resolver 丢失后缀、NSS 对所有错误重复扩容、选中旧 RPC 的边界／失败处理、空 NIS 域名的越界和错误缓存条件；这些是已明确的适配及测试契约，未宣称已经修复或运行完整原生服务。
- 独立资格 **17 用例 PASS（9 正常／8 拒绝）**：8 个 AArch64 C/C++ 声明配置、1 个宿主固定 getter 执行、3 个布局／可见性拒绝和5个运行定向反例。实际固定 getter 在私有符号与合成 uname 提供者上执行 **132,096 次名称／缓冲区边界调用及2次提供者失败**，不会更改主机身份。运行反例均编译链接成功后到达指定断言，不能用任意崩溃／超时充当成功。
- **848 项 Python 回归、43 项适用联检 PASS**；本批技术文档 9 个本地链接及空白检查通过。最终收据：system 相对路径 `artifacts/identity-abi-integration/20261016T074621.162152Z/summary.json`，SHA-256 `a993c26eb080534c0564ce13b721ba5a04396495072a973f1b186fbaf80961a2`；同目录提交绑定 **1,400 个输入 PASS**。身份资格收据为 `artifacts/glibc-identity/20261016T074648.770648Z/summary.json`。
- 这不是安装后的原生 sysroot、setter／权限／并发发布、fortify 或原生 Python/Go/Rust 验收。M07/T00、M14/T00、完整形式化和发行仍未结案；M08/T00 既有本地源范围及两项既有形式化适配错误不变。

## 原生 limits、资源限制与使用统计 ABI

- system 提交 `b4a32a4502364d18aaf7cedcd9305809358f39ff` 已推送至 `docs/audit-closure` 并回读一致。`bits/local_lim.h`、`bits/param.h`、`bits/uio_lim.h` 和 `bits/resource.h` 四项替换、两组 ABI 由 AUDIT_OPEN 收敛为 **SPECIFIED_NOT_RUN**；尚余 **14 项头替换、5 组 ABI**：调试寄存器、网络常量、信号、System V IPC、虚拟内存标志。
- 规定固定／不定 limits、1024 个向量的总长度校验、4096 字节管道原子写、描述符软限额与 1048576 上界，以及路径／目录查询和分配失败语义。PATH_MAX=65536 不限制深层 cwd；NAME_MAX 由文件系统查询，不伪造全局常量。明确通用 pathconf/getdtablesize 的原生替换责任，并逐项列出大路径自动数组的改造与最小栈验收；post-fork 路径须预分配或使用有界描述符方法。
- 规定 16 种原生资源选择器、完整 unsigned 64 位有限值与 all-ones 无限值、默认软／硬限额、rlimit/rusage 布局、GNU prlimit 声明与特性可见性。资源权限、原子交换、PID 代际、fork/exec、跨核／每用户计数、内存／文件／描述符／队列额度、CPU／实时阈值、nice 及使用统计均有明确提供者与正反验收，共 **11 组原生验收，执行仍 NOT_RUN**。完整调度、信号和 VM 契约没有被连带关闭。
- 固定上游 ulimit 在完整 64 位限额下，软／硬两处 signed long 乘法均可能溢出。宿主资格执行实际固定源加私有资源桩：两处都转换为无符号后通过；原始源和仅修软限额的反例均到达指定 UBSan 溢出并以 86 退出。覆盖九个有限／饱和边界输入、两处结果和查询命令，不修改宿主限额。首次资格失败收据 `artifacts/glibc-limits/20261016T080931.104333Z/summary.json` 保留，没有记为通过。
- 补齐 CPython resource 大整数／infinity、setrlimit 与 prlimit 异常差异；核实 Linux-version decorator 不会跳过 Casxi。对上游文件大小测试未强制断言异常、getrusage 只调用不验值及不可恢复硬限额的问题，规定明确结果断言和独立子进程验收。
- **849 项 Python 回归、44 项适用联检 PASS**；limits 资格 **24 用例 PASS（13 正常／11 拒绝）**，包括六种模式的 AArch64 C/C++ 私有声明和三种固定 ulimit 源执行。技术文档 9 个本地链接及空白检查通过。最终收据：system 相对路径 `artifacts/limits-abi-integration/20261016T081726.281742Z/summary.json`，SHA-256 `1c753cb1532f1bd1df98b37d57cf402254eac502b1275b6d703dfce0a8855f1f`；同目录提交绑定 **1,402 个输入 PASS**。本批资格收据为 `artifacts/glibc-limits/20261016T081754.093337Z/summary.json`。
- 资格只覆盖私有声明、固定 rusage 头与有资源桩的 ulimit 算术，不是安装后的 sysroot、真实资源服务、原生运行时或完整生态验收。M07/T00、M14/T00、发行与完整形式化仍未结案；M08/T00 既有本地范围及两项既有形式化适配错误不变。

## 原生虚拟内存 ABI 与包装函数边界

- system 提交 `23fe5266c658877a9e0e54eef70b9c532725bd92` 已推送至 `docs/audit-closure` 并回读一致。`bits/mman.h` 的 VM 替换由 AUDIT_OPEN 收敛为 **SPECIFIED_NOT_RUN**；尚余 **13 项头替换、4 组 ABI**：调试寄存器、网络常量、信号、System V IPC。
- 固定 27 个 C int 常量及 MAP_ANON 别名，保留原生 READ=4／EXEC=1，PRIVATE 改为非零 64，COPY=32 提供真实对象代际快照，MS_SYNC=4。明确支持值、特性可见性与未公布的 Linux／BSD 扩展；没有把 Linux 数值直接当作原生 ABI。C/C++ 声明资格使用固定上游 sys/mman.h 与私有 bits／类型／特性垫片，仍不是安装后的 sysroot。
- 规定映射范围、页取整／溢出、文件尾与 SIGBUS、fd／unlink／fork／exec 寿命、固定替换和失败原子性、PROT_NONE 保留、W^X 与不可变执行代际、跨核缓存／TLB／引用排空、写回和取消、锁页／驻留查询、重映射与共享匿名增长。七组具名原生验收均为 NOT_RUN；实际页表、服务和运行时没有在本批实现或验收。
- 明确 native MADV_DONTNEED 的丢弃语义与 POSIX 建议保留内容／直接返回错误码的区别。统一上一批资源定义：直接锁页耗尽 ENOMEM；FUTURE 下 mmap/mremap 自动锁页失败 EAGAIN，brk/sbrk 为 ENOMEM，栈增长按 SIGSEGV；保留逻辑提交额度的物理页丢弃不会释放 DATA 额度。
- glibc 装载器各次 COPY 还须绑定同一 DSO 代际，临时 RWX 路径需改为受检 RW→RX；Cortex-A76 不伪装 BTI/MTE。明确 NPTL guard、malloc arena/trim、brk/mincore 原生提供者及 ctypes 工作的 closure allocator 责任。brk/mincore 显式需求优先于外部消费者清单的机械 unsupported 分类；清单统计没有冒充完整 libc 内部消费审查。
- **28 个资格用例 PASS（14 正常／14 拒绝）**：12 个 AArch64 C/C++ 头配置、10 个声明反例、真实固定 CPython resize 的 10 场景和3个定向变异、固定 sbrk 的5个算术场景与原始源溢出反例。Python 源确认 truncate 成功后 remap 失败会留下改变后的文件长度，而对象指针／长度未变；测试没有谎称跨函数回滚。原始 sbrk 的 INTPTR_MIN 取负由 UBSan 精确检出，改成无符号幅值后通过；资源／映射调用使用私有桩，不改变宿主 VM 或堆。
- 补齐上游测试盲点：glibc mmap 可接受 ENOSYS；mremap 测试写入新端点前未先证明旧数据保留；Python resize 可容忍 SystemError／skip，madvise 主要只验 NORMAL。原生验收须明确执行、保留内容／新增零页、真实错误与销毁边界，不能以测试名或声明存在替代。
- **850 项 Python 回归、45 项适用联检 PASS**；两篇技术文档 12 个本地链接、2 个锚点及空白检查通过。最终收据：system 相对路径 `artifacts/vm-abi-integration/20261016T083809.065397Z/summary.json`，SHA-256 `1bee3034bb50aa0228db0e0c29a8841c7d36fd3648cf4b7f4a6436af19c498da`；同目录提交绑定 **1,404 个输入 PASS**。VM 资格收据为 `artifacts/glibc-vm/20261016T083837.719742Z/summary.json`，固定源、生成片段、编译器／SDK／UBSan 及实际使用的宿主头输入均有身份记录。
- M07/T00、M14/T00、完整 libc 对应、调度、运行时配置／许可／环境与引擎依赖仍开放；本批没有完成目标构建、原生生态、发行或完整形式化。M08/T00 既有本地范围及两项既有形式化适配错误不变。

## 原生网络选项 ABI 与消费者边界

- system 提交 `356e35654786f46aa751b8123c65c2f5368b2073` 已推送至 `docs/audit-closure` 并回读一致。`bits/in.h` 的网络替换由 AUDIT_OPEN 收敛为 **SPECIFIED_NOT_RUN**；尚余 **12 项头替换、3 组 ABI**：调试寄存器、信号、System V IPC。完整头审阅的 58 行中已有 46 行明确契约／处置，原生执行仍 NOT_RUN。
- 固定 66 行 IPv4／IPv6／组播选项、93 个数值定义、9 个别名和 19 个结构布局。保留 AF_INET6=26、SOL_SOCKET=65535、32 位 socklen_t、12 字节 cmsghdr／16 字节数据偏移；SCM_SRCRT 通过 IPV6_RXSRCRT 明确指向旧版 routing 辅助数据，不再展开到未定义名称。Linux 错误队列等专属接口仍由必需的 Linux personality 提供，不向原生头虚构相同语义。
- 规定每项选项的形状、默认／访问规则、字节序、权限、接口代际、socket 共享寿命、PMTU、IPv6 扩展／旧版辅助数据和失败原子性。原生组播完整状态与增量接口覆盖 IPv4／IPv6，最多 4096 来源，计数乘加、长度窄化、family 与长度匹配、提供者返回数据均在复制前校验。四个 GNU sourcefilter 原生提供者的显式要求优先于机械 stub 分类；原 source 统计保持不变。
- glibc resolver 无条件调用的 ICMP 开关需要原生 typed operation：错误关联到发送包和 socket 代际，唤醒 poll，通过正常操作／SO_ERROR 消费；开关失败必须沿固定 res_send 路径关闭并保留 errno。没有通过返回空成功规避缺失 IP_RECVERR。
- **27 个资格用例 PASS（13 正常／14 拒绝）**：10 个 AArch64 C/C++ 头配置、9 个声明反例、固定 CPython CMSG 算术与定向反例、setsockopt 的 9 场景及原始／漏释放／错误边界变体、固定 glibc inet6_option_space 与原始取整溢出。Python 原始 Unix buffer 路径在超限时仍进入提供者；增加 INT_MAX 检查后先拒绝并恰好释放一次缓冲区。glibc 的 INT_MAX-2 输入由 UBSan 精确检出有符号取整溢出；负值／完整结果上界检查后通过七个边界场景。
- 九组原生验收覆盖声明／FFI、IPv4、IPv6、扩展头、辅助数据、组播、resolver、Python 与寿命，并写明正反例、责任和实际网络环境。当前资格使用固定公共头与私有声明垫片，以及真实固定包装函数配私有宿主桩；没有安装 SDK、运行网络服务或执行原生 Python 网络栈。
- **851 项 Python 回归、46 项适用联检 PASS**；两篇技术文档 14 个本地链接、3 个锚点及空白检查通过。最终收据：system 相对路径 `artifacts/network-abi-integration/20261016T090650.470731Z/summary.json`，SHA-256 `0d82b58b3a7fed966eb84b63134f597e51f51aecd6c5f8f099e6b902d2b32b27`；同目录提交绑定 **1,406 个输入 PASS**。网络资格收据为 `artifacts/glibc-network/20261016T090719.095774Z/summary.json`；固定源、生成声明／函数片段、编译器、SDK 元数据与 UBSan 运行库均绑定。
- M07/T00、M14/T00、完整 libc 对应、调度、配置／bootstrap／许可／环境和引擎依赖仍开放；完整生态、发行、形式化与两项既有形式化适配错误没有在本批验收。M08/T00 既有本地范围不变。

## 原生信号、上下文与消费者边界

- system 提交 `b26760a4e73bb97acde272e2475a4d739b394643` 已推送至 `docs/audit-closure` 并回读一致。六项信号头替换由 AUDIT_OPEN 收敛为 **SPECIFIED_NOT_RUN**；58 行头审阅中已有 **52 行**明确契约／处置，尚余 **6 项头替换、2 组 ABI**：System V IPC 五项和调试寄存器一项。完整 libc 对应及调度并未因此结案。
- 固定原生 BSD/GNU 信号编号、64 位标量信号集、7/29 空洞和 32/33 私有信号；公开实时信号初始为 34–64。规定 NPTL 私有过滤、RT 分配同步、siginfo 来源认证、进程／线程待决队列、子进程状态、信号等待／重启及取消／凭据一致性，保留 GNU 旧式接口与上下文提供者责任。
- 七项布局固定全部 AArch64 整数和 32 个 SIMD 寄存器、FPCR/FPSR、880 字节 ucontext 与 1072 字节版本化信号帧。返回须核对帧身份、代际、LIFO、用户地址／权限和保留位；跨核取消、退出、长跳转及上下文恢复需要排空旧帧引用。备用栈最小 16384、默认 65536；512 字节入口栈预算属于待证明契约，不是测量结果。Rust/Python 自有诊断栈按线程设置独立保护页。
- 固定 CPython 源确认唤醒错误路径调用非信号安全的 pending-call 入口，以及 faulthandler 在查询／恢复备用栈失败后仍释放内存。规定预分配原子错误槽、每线程所有权及失败保留／退出清理；使用真实源片段和私有桩验证有界改造。没有宣称原生解释器移植已经实现或完整同步语义已运行。
- **31 个资格用例 PASS（14 正常／17 拒绝）**：10 个 AArch64 C/C++ 声明配置、8 个声明反例、5 个固定信号集包装函数场景、2 个 RT 预留／分配场景、3 个 Python 唤醒场景和3个备用栈释放场景。最高信号 64、空洞／私有过滤及移位边界均有反例；32 位和越界移位由 UBSan 指定诊断拒绝。RT 分配只验证单线程固定源，不构成同步证明。
- 十一组原生验收覆盖声明、信号集、动作／子进程、待决队列、帧、备用栈、等待／重启、NPTL、生命周期／上下文、Python 和旧式／运行时接口；各有责任、正反用例、固定源和目标环境，执行均为 NOT_RUN。同步栈契约及 stub 说明，防止已明确要求的 context/sigreturn 被机械外部消费者分类误判为可长期保留 ENOSYS。
- **852 项 Python 回归、47 项适用联检 PASS**；三篇技术文档的 20 个本地链接、5 个锚点及空白检查通过。最终收据：system 相对路径 `artifacts/signal-abi-integration/20261016T093518.253382Z/summary.json`，SHA-256 `639979b9c67dfa250d2b4499bee6626ca0faa6bcc7e1867e07130ecaa1914210`；同目录提交绑定 **1,408 个输入 PASS**。信号资格收据为 `artifacts/glibc-signal/20261016T093547.050991Z/summary.json`；固定归档／源片段、生成物、编译器、SDK 元数据和 UBSan 运行库均绑定。
- 本批交付为契约、固定源消费者分析及宿主／交叉声明资格；安装后的 SDK、原生信号投递／返回、完整运行时生态、发行和完整形式化均未验收。M07/T00、M14/T00 保持开放；M08/T00 既有本地范围及两项既有形式化适配错误不变。

## 原生 System V IPC 与资源寿命

- system 提交 `a4721f456ad6d664328f7c550828d41d8e060f00` 已推送至 `docs/audit-closure` 并回读一致。消息队列、信号量及共享内存的五项头替换由 AUDIT_OPEN 收敛为 **SPECIFIED_NOT_RUN**；58 行头审阅已有 **57 行**明确契约／处置，仅剩 `sys/procfs.h` 的调试寄存器 ABI 一项。完整 libc 对应与详细调度契约仍开放。
- 保留实际选中 GNU 层的 IPC 常量及 28 字节 ipc_perm，包括 unsigned-short 代际；五项替换去除内部指针，并将消息／信号量／附着计数扩为 unsigned long。十项公开布局、特性可见性、semctl 按命令取 union semun 参数及拒绝无效参数路径均有具体对应。native 与 Linux personality 的专属扩展保持各自契约。
- 规定按命名空间的权限／代际／额度、队列 FIFO 与负类型选择、零长度消息计费、整组信号量原子提交、SEM_UNDO 的线程共享／fork 不继承／exec 保留／退出应用，以及 SETVAL/SETALL/RMID 的重置与竞态。共享内存明确零页、只读／NX、RND/REMAP、部分解除与 mremap、最后分离销毁、跨核引用排空及恢复失败边界；SHM_LOCK 使用单独 UID 额度与对象寿命，并同步 MEMLOCK 说明。
- 固定 ftok 的 project 高位有符号移位由 UBSan 精确检出；无符号运算、零 project 拒绝及成功结果避开 -1 哨兵的有界改造，通过 **19,125 组**有效 inode/device/project 输入和错误路径。真实固定测试条件还证明原空队列检查会放过成功返回、semtimedop 超时检查会接受 ENOSYS；更严格的断言分别拒绝这些反例。
- **30 个资格用例 PASS（15 正常／15 拒绝）**：12 个 AArch64 C/C++ 配置、10 个声明反例、4 个 ftok 执行场景及4个测试条件场景。编译、指定 UBSan 诊断和实际断言分别核对，不以无关失败充当反例通过。当前使用固定公共头、GNU 权限定义和私有替换声明，以及固定函数／测试片段配私有宿主桩，没有创建宿主 IPC 对象。
- 十二组原生验收覆盖声明、权限／身份、消息选择／额度、信号量事务／undo、超时／取消、共享映射／寿命、锁页／统计、ftok／消费者及验收夹具；每组有具体责任、正反用例、固定源和目标环境，执行保持 NOT_RUN。三项上游基础测试及 time64 变体需拒绝 ENOSYS 跳过，补齐长度／类型、只读写故障和安全清理。CPython 的 POSIX 共享内存／信号量是独立提供者，不能用本批替代其验收；semtimedop 的明确需求优先于机械 unsupported stub 分类。
- **853 项 Python 回归、48 项适用联检 PASS**；两篇技术文档的 18 个本地链接、5 个锚点及空白检查通过。最终收据：system 相对路径 `artifacts/ipc-abi-integration/20261016T095229.498767Z/summary.json`，SHA-256 `0674e4580e0733e56517f1066b36fb87a8efede3a158d01e03e07a447a1dd981`；同目录提交绑定 **1,410 个输入 PASS**。IPC 资格收据为 `artifacts/glibc-ipc/20261016T095257.370891Z/summary.json`；固定源、生成片段、工具／SDK 元数据及 UBSan 运行库均绑定。
- M07/T00、M14/T00、完整运行时生态、发行及完整形式化仍未验收；本批没有安装原生 SDK 或运行原生 IPC 服务。M08/T00 既有本地范围及两项既有形式化适配错误不变。

## 调试寄存器与头文件审阅交接

- system 提交 `0ea6c6973fcb68c868e20da46deafb340bb0c7d2` 已推送至 `docs/audit-closure` 并回读一致。最后一项 `sys/procfs.h` 替换已明确为 **SPECIFIED_NOT_RUN**；58 行头审阅全部已有处置，24 项替换的十组 ABI 均有契约。同步将上层 generic-header-review 与 kernel-abi-header-disposition 标为 SPECIFIED_NOT_RUN，并保留父子状态不一致／未决子项禁止结案的反例检查。完整 libc 接口／测试对应及调度、运行时配置／许可／环境审计继续开放。
- 规定 272 字节的 34 项通用寄存器数组、528 字节／16 字节对齐的 FP/SIMD 记录，以及实际 proc_service 的十五项回调和 C/C++ 链接契约；不得以完整结构体代替数组，也不承诺 Linux procfs／核心转储格式。寄存器写入掩码与信号契约一致，TLS 地址必须使用当前配置的 TP−sizeof(pthread)，不复制其他配置尺寸。
- Debug 权限与进程／线程代际绑定；停止要求跨核确认、完整寄存器保存及排除迁移。恢复只释放自身停止权，不绕过等待、额度或其他停止原因。内存／元数据传输与遍历有界，拒绝越界、循环、未经信任的 helper 和版本相同但配置不匹配的描述；代码写入要求私有副本、W^X 及跨核缓存／TLB 确认。九组原生验收具备责任、固定源、正反用例和 1/2/4 核／适用 Pi 5 环境，执行保持 NOT_RUN。
- 固定源证实退出线程的通用寄存器 getter 仅清零一个字，setters 会无操作返回成功；规定完整清零、退出后 TD_NOTHR、转换前校验 TID 和去除空指针相减。真实四个函数配私有回调验证 early-main／live／dead、字段读取错误、回调错误及边界 TID。真实 TLS 包装函数的偏移范围／溢出与错误输出保护另以受控提供者验证；完整元数据解析、停止服务和目标调试器没有运行。db-symbols.out 只证明符号存在，不能充当上述执行验收。
- **25 个资格用例 PASS（8 正常／17 拒绝）**：6 个 AArch64 C/C++ 配置、11 个声明／链接反例、5 个寄存器消费者场景和3个 TLS 场景；原始不完整类型、结构体误替代、部分清零、退出写入假成功、TID 截断及失败后结果修改均有指定拒绝诊断。源文件保留原许可声明，私有类型／回调桩不作为已安装 SDK。
- **854 项 Python 回归、49 项适用联检 PASS**；四篇技术文档的 42 个本地链接及空白检查通过。最终收据：system 相对路径 `artifacts/debug-abi-integration/20261016T101047.643425Z/summary.json`，SHA-256 `b7d9792b39bed1d4a045abdae3cc328f72cb200e944ddab0b6c223e4516d1488`；同目录提交绑定 **1,412 个输入 PASS**。调试资格收据为 `artifacts/glibc-debug/20261016T101115.472196Z/summary.json`；固定源、生成物、编译器、SDK 元数据及 UBSan 运行库均绑定。
- 本批关闭的是头文件处置的未知项，未实现或执行原生调试服务。M07/T00、M14/T00 保持开放，完整运行时生态、发行与完整形式化未验收；M08/T00 既有本地范围及两项既有形式化适配错误不变。

## 调度与亲和性契约交接

- system 提交 `84fd342a59f2661d6c5f0813b80961ee33635644` 已推送至 `docs/audit-closure` 并回读一致。调度叶子、Linux-layer 的 scheduler-semantics 及配置层 thread-syscall-site-disposition 均为 **SPECIFIED_NOT_RUN**；同步清除上层旧的开放表述，并绑定父子输入。glibc 配置层仍有 ABI 常量、完整配置选项、平台数据三项 AUDIT_OPEN，不代表整个 M07/T00 或 M14/T00 关闭。
- 64 个固定 glibc/CPython 源成员对应十九组行为及十一组原生验收。规定 CPU 位图与长度、逐线程身份／权限、跨核停止确认后的迁移、创建失败清理、FIFO/RR 队列位置与十毫秒计费片段、基准／有效优先级、nice 进程份额、继承与限制。原生适配器需建立与现有固定诊断不同的调度服务；1/2/4 核并发与真机执行均未由宿主夹具替代。
- 明确百毫秒期间的 Control／实时／普通／内核余量边界，按最多四核的全部非空 CPU 子集检查受限掩码的预约容量；额度、消费及债务不可通过迁移、改策略或复用身份重置。这是有界容量门，不是硬实时截止期证明。非 robust 的优先级保护使用受权、代际绑定的线程令牌；失败时计数、缓存、有效优先级与预约须一致回滚，PI 及既定 robust 排除边界不变。
- 固定源及私有提供者证明 CPU_ALLOC 溢出、亲和性原始返回长度、pthread_getschedparam 错误折叠、tpp 失败后计数未回滚等适配需求；明确更严格的失败传播与输出保护。真实上游断言还存在打印优先级不一致却成功、跳过失败有效优先级查询的盲点。规定原生测试必须实际执行受权路径，缺权限／缺策略／UNSUPPORTED 不可当作通过。
- **22 个资格用例 PASS（11 正常／11 拒绝）**；包括四种 AArch64 C/C++ 声明配置、五个声明反例及分配、亲和性、查询、优先级保护和测试断言的真实固定函数／片段检查。私有宿主桩不更改宿主调度，不构成已安装原生 SDK 或已实现调度器。十一组原生验收均有责任、固定源、正反用例和环境，执行保持 NOT_RUN；实际入口证明、弱内存／上下文所有权、资源守恒与硬件义务另验。
- **862 项 Python 回归、52 项适用联检 PASS**；五篇技术文档的 53 个本地链接及空白检查通过。最终收据：system 相对路径 `artifacts/scheduler-abi-integration/20261016T103652.211097Z/summary.json`，SHA-256 `1e7100e7e9b653e8216b2db28ca450dae553d23e8118af36ca7be539d3a6fc1a`；同目录提交绑定 **1,417 个输入 PASS**。调度资格收据为 `artifacts/glibc-scheduler/20261016T103722.512914Z/summary.json`；固定源、生成物、编译器与 SDK 元数据均绑定。
- M07/T00、M14/T00 保持开放。完整 libc 对应、配置／bootstrap／来源与许可、系统环境、引擎模块／依赖仍须收敛。M08/T00 既有本地范围及两项既有形式化适配错误不变，没有新的原生生态构建／运行、发行或完整形式化验收。

## libc 配置采集与 bootstrap traits 对应

- system 提交 `ac30a44dd7b114bc4a37b9d4dce1bc04e6c8a012` 已推送至 `docs/audit-closure` 并回读一致。本批收敛 libc 方法中“清单输入不能证明实际编译配置”的缺口：采集真实源码树、构建脚本、feature 选择、目标 cfg、编译器／资源、extern 与提供者记录，保留实际命令及输出；并检查编译器 dep-info 的 include／环境输入。来源变化、清单外文件、未经审查的构建指令或错误目标均拒绝。该工具是显式配置采集，不代替 Cargo 工作区 resolver 或完整 ABI 对应。
- 独立反例证实 Rustdoc 会因 cfg(doc) 选择文档专用接口，不能直接把原源码文档清单当作实际编译表面。新路径先对原始选定配置做类型检查，再将相同的编译器展开字节交给导出枚举；隐藏项、私有布局字段、生成输入和 feature 差异均保留。重解析所需的 panic_internals／coverage_attribute 仅用于检查已展开的内建宏与派生，不修改生产源码。
- 固定 Rust 标准库实际选择无默认 feature 的 rustc-dep-of-std。绑定其真实 workspace-core 源码及 Cargo 声明、bootstrap rustc／rustdoc wrapper 与 builder、MIT／Apache 通知；用同一固定宿主发行版 core／compiler_builtins 元数据构建真正的提供者，记录实际 -Zforce-unstable-if-unmarked 参数。预编译宿主提供者仍是工具信任根，未冒充目标重建或 Cargo 版本解析。
- 真实类型检查揭示 bootstrap 与 extra_traits 同开时的预导入缺口。精确补丁仅限定 s!/s_paren! 派生路径，并补齐 feature 约束的 crate-private 比较／哈希／迭代器导入；保留原始失败与指定诊断，修补后的 bootstrap 和普通 extra_traits 配置均通过，公开名称／字段覆盖不变。原生移植应消费此明确适配，实际安装／执行仍 NOT_RUN。
- **20 个资格场景 PASS**：两种独立夹具、七次固定 libc 源采集、一个原始 Rustdoc 错分支对照和十个预期拒绝场景。七次实际源码采集各有 5,089 个名称／字段等 subject、5 个支持类型；extra_traits 将保留的 trait 实现身份从 4,686 增至 5,491。数量属于固定宿主源配置，不能作为 Casxi 原生 ABI 覆盖或标准库正确性成绩。
- **875 项 Python 回归、54 项适用联检 PASS**；一篇技术文档的 20 个本地链接、1 个锚点及空白检查通过。最终收据：system 相对路径 `artifacts/libc-capture-integration/20261016T110326.605519Z/summary.json`，SHA-256 `8e5cbc52efe793aa20fd7fbc08ca86a2cc022c8eb891968938dc77315e5cdd85`；同目录提交绑定 **1,424 个输入 PASS**。配置采集资格收据为 `artifacts/libc-capture-qualification/20261016T110323.195684Z/summary.json`，其 19 份子采集收据和生成物均回读核对。
- libc 的完整逐项投影、C 头与字段／宏／合法值补充对应继续 AUDIT_OPEN，M07/T00、M14/T00 未关闭；未增加新的原生链接／运行、发行或形式化验收。M08/T00 既有范围及两项既有形式化适配错误不变。

## libc 真实源码与 C 检查声明对应

- system 提交 `d8de79731ebe0cf353459f2c56ec20788f4ce1f1` 已推送至 `docs/audit-closure` 并回读一致。本批收敛“覆盖表名称对应，但受测声明可能来自替代源码”的方法缺口：核对指定采集收据、源码／资源树和编译器清单，重放原始源码的实际编译上下文；最终 Rust 检查程序直接导入并链接原始 libc，供 ctest 解析的投影声明不充当受测库。
- 函数参数／返回值／可变参数、变量类型／可变性、整数别名及每个选定公开字段均与原始编译器元数据核对；C 头声明另行编译检查，实际生成的检查标识必须与选定对象完全一致。保留模块路径、重导出、同名类型／函数、union、数组及 nullable callback。C 源名称需明确对应；Rust link_name 留在真实库中，通过实际符号地址校验，不能猜成 C 头中的标识符。
- 真实 libc 对照暴露 ctest 对 `c_long`／`c_longlong` 的有符号性漏检：C 拼写的前导空格使其未进入整数判断。对固定译名函数做精确修补，仍保留原九个修改文件的来源／许可归属；要求生成相应检查，两个同宽无符号反例均必须失败。
- **17 个资格场景 PASS**，含 17 份采集／执行子收据：正常声明、重导出和链接名；错误投影参数／同尺寸字段、错误真实常量、有符号性和链接目标；源码／展开产物漂移、旧配置计划、私有字段及部分覆盖边界。固定 libc 的 **13 个选定对象／21 项检查**对真实宿主 SDK 通过，另 **5,081 个对象**明确未覆盖。这是宿主方法资格，不能外推为完整 libc 或 Casxi ABI 已验。
- **888 项 Python 回归、58 项适用联检 PASS**；原生成器 18 场景、导出工具 19 场景、配置采集 20 场景与合法值补充均重验。技术文档 22 个本地链接、1 个锚点及空白检查通过。最终收据：system 相对路径 `artifacts/libc-projection-integration/20261016T112400.679700Z/summary.json`，SHA-256 `d20b0f0397b5e88fb30054916b82deb6ddeef0daccf090dc0b40f27fe2430471`；同目录提交绑定 **1,427 个输入 PASS**。投影资格收据为 `artifacts/libc-projection-qualification/20261016T112337.709816Z/summary.json`；其子收据、生成文件、真实库导入和生成检查标识均回读核对。
- 完整原生公开面／C 头字段对应、所有特例与合法值补充映射两项仍 AUDIT_OPEN。投影工具明确报告所有未覆盖对象，不执行原生目标，不将结构检查代替合法值／所有权／生命周期测试。M07/T00、M14/T00 未关闭；M08/T00 既有本地范围及两项既有形式化适配错误不变，没有新的原生生态、发行或完整形式化验收。

## libc 原生共享声明与目标配置

- system 提交 `20a4cb7224b96d64739d40e3ba9f328dfb10be1d` 已推送至 `docs/audit-closure` 并回读一致。固定七组共享声明／移植要求：Unix/GNU 选择、真实 core 基础类型、GNU timespec、文件位置存储、sigval union、pthread 内外层条件和原生库链接；每组绑定固定源位置、适配责任与正反验收，状态为 SPECIFIED_NOT_RUN。没有把这七组规则当作完整公开面覆盖。
- 明确 Casxi 的 c_char 为无符号，不能复用同为 AArch64 的 macOS core。GNU 环境不选共享 timespec；pthread 新模块和内部函数各有 OS 条件，仅添加平台模块不足以导出所需函数。Casxi 应提供真正的 sigval union 双成员，并按既有原生提供者规则区分 std 委托、静态／动态链接，不能引入 Linux gcc/gcc_eh 域。
- 查明共享 fpos_t 不透明占位不能承接 GNU fgetpos 的实际输出存储。规定 fpos_t/fpos64_t 各 16 字节、8 字节对齐及私有状态布局。固定上游只在有状态宽字符流路径写入转换状态，因此调用方须先完整初始化，成功后才使用位置令牌；失败输出不消费。正例绑定 ISO-2022-JP 转换器／配置及确切输入字节，保存后读回 U+3044、U+005A；A5 预填且故意遗漏调用方清零的反例应失败，全程不读未初始化值或传入伪造转换状态。原生头与运行验收仍 NOT_RUN。
- 实际编译器查询发现自定义 JSON 目标需要 -Zunstable-options；已修复采集工具在配置、资源目录和源码编译路径的选项传递。原生目标按固定 JSON 格式生成，检查精确选项回读及 unwind/abort × static/dynamic 四种 cfg；再验证缺少 opt-in 和错误 self-contained 布尔格式被拒绝，共 **7 场景 PASS**。这是目标配置查询资格，未提供原生 core/compiler-builtins 资源、完整 libc 模块、SDK 或目标执行。
- **893 项 Python 回归、60 项适用联检 PASS**；生成器 18、导出 19、配置采集 20、真实源码投影 17 场景与既有补充均通过。两篇技术文档的 29 个本地链接、3 个锚点及空白检查通过。最终收据：system 相对路径 `artifacts/libc-native-base-integration/20261016T114754.671255Z/summary.json`，SHA-256 `ec6e9a8bfb273165207574e4ac9b8a7e2eada786f08a86b3d1a890f6fc6e4892`；同目录提交绑定 **1,430 个输入 PASS**。目标资格收据为 `artifacts/libc-native-target-qualification/20261016T114754.598103Z/summary.json`；30 份嵌套收据及相关生成物均回读校验。
- M07/T00、M14/T00 继续开放，完整原生导出／字段／补充测试对应和运行时配置／来源／许可／环境、Python／Lean 依赖仍需收敛。M08/T00 既有本地范围与两项既有形式化适配错误不变；未授予原生生态运行、发行或完整形式化验收。

## CPython select／selectors 等待与平台语义

- system 提交 `714a88d05a1de618f746536ad15ad709e35338a8` 已推送至 `docs/audit-closure` 并回读一致。固定 CPython 3.14.8 的 `select`／`selectors` 两模块新增 13 组语义记录，必需模块对应从 40/289 推进到 **42/289**，仍有 **247** 行 UNMAPPED；总计 194 组语义。所有已映射模块继续保留 OPEN_SHARED_PROVIDERS，未把源码对应升级为依赖闭包或原生验收。
- 完整核心文件对应包含 96 个 C 函数体（含不启用后端的条件处置）、44 个 Python 函数和 564 条声明／条件／注册语句。Casxi 选择原生 select／poll；epoll、devpoll、kqueue 不启用，DefaultSelector 只有在空 poll 探测成功时才选 PollSelector，否则可能回退 SelectSelector。明确超时单位与取整、EINTR 截止时间重算、fd_set 保留、事件掩码、描述符复用和调用方所有权。
- 规定两项 CPython 移植要求：自由线程 seq2set 在列表锁内检查索引并取得强引用，释放锁后调用 fileno，保留原有重入缩短列表行为；poll 注册数量在缩窄为 C int 前检查 INT_MAX。两项均为已明确但未实现／未执行的交接。另明确等待中注册变化只影响下一次数组重建、同对象并发 poll 应拒绝，以及 PollSelector.modify 未重做注册事件校验的上游行为。
- 三个完整上游测试文件与一个选定 EINTR 类共 **41 个测试定义／139 个继承后入口**，逐项绑定装饰器、条件、辅助定义及具体后端处置；这些入口包含受条件排除的外部后端。EINTR 必须在独立子进程执行，shell／资源限额／socket／信号／测试模块依赖保留。增加 **9 项**具名补充验收定义，覆盖强引用、数量缩窄、fd 复用、重试截止时间、等待中数组稳定、失败清理、后端探测、解释器生命周期与无符号事件；均 NOT_RUN。
- 剩余分区重算为 **255 行**：原生扩展 80、平台条件 43、平台消费者 118、纯值 6、外部平台 8；绑定 929 个不同源文件与 1,257 个不同测试文件，43 行共有 554 处平台标记。仅两模块移出未映射分区，旧语义／测试／来源记录逐项保持不变。修正本批 C 索引将函数内宏结束行误作函数结束的问题，并以反例覆盖；没有变更既有 functools 的索引语义。
- **185 项适用 Python 回归、10 项联检 PASS**，包括完整 CPython 语义来源、分区重新计算、引擎与运行时父契约、三篇技术文档的 18 个本地链接／2 个锚点及空白检查。最终收据：system 相对路径 `artifacts/python-select-integration/20261016T121404.160501Z/summary.json`，SHA-256 `0b86c005b0308464ad3cf057872c513cac29540fb529160582a0dd2b475ffc28`；同目录提交绑定 **1,430 个输入 PASS**。原生运行和上游测试执行没有发生；本批未改内核生产实现，M08/T00 既有本地范围及两项既有形式化适配错误不变。
- M07/T00、M14/T00 继续 IN PROGRESS / QUALIFIED。完整 libc／配置／来源／许可／环境及 Python／Lean 共享提供者、包安装／构建后端与测试依赖仍开放。

## CPython time 与共享时间／截止契约

- system 提交 `7b17abc2743888bfe790f4732ad670ea517594c9` 已推送至 `docs/audit-closure` 并回读一致。固定 CPython 3.14.8 的 `time` 完整核心和 `Python/pytime.c` 共享实现新增 **14 组语义**，必需模块对应从 42/289 推进到 **43/289**，剩余 **246** 行 UNMAPPED，总计 **208 组语义**。所有已对应模块仍为 OPEN_SHARED_PROVIDERS；本批收敛共享时间的行为／适配／验收定义，未关闭全体消费者与原生提供者依赖。
- 绑定 **123 个 C 函数体、506 条声明／条件／注册语句**，覆盖整数及浮点取整、负时间正规化、raw／raising 时钟、CPU 时间回退、休眠、日历与时区、模块寿命。原生选择 realtime／monotonic／process／thread 四类时钟及绝对 clock_nanosleep；tzset 交叉配置默认失败须显式记录，而非伪称已探测成功。共享截止函数忽略 raw 时钟失败，要求启动后不可撤销且无需 Python 状态的单调时钟保证。
- 明确 CPython 端尚未实现的修正：截止时间差和 sleep 加法防溢出、CPU 回退求和检查、时间元组减一／星期及年份输出的宽运算、默认 time(NULL) 错误辨别、格式缓冲增长检查、tzset 失败引用释放与快照发布。过程级 TZ／locale 同步须覆盖环境修改和原生转换，不能以模块无 GIL 标志或子解释器状态代替。上游 `_asctime` 的 Open Group 灵感出处继续显式保留在尚未关闭的派生材料许可范围。
- 三个完整上游测试文件共 **72 个定义／73 个继承后入口**，绑定条件、装饰器、辅助定义和实际断言；附加指定独立子进程的 TimeEINTRTest.test_sleep。明确 C 测试模块缺失、glibc 条件跳过、locale 缺失、单边时间容差与非标准格式仅日志的覆盖盲点。新增 **10 项**具名正反验收要求，包含溢出、raw 时钟失败、跨 CPU 时间、权限、全局状态竞争与失败清理；均为 DEFINED_NOT_IMPLEMENTED / NOT_RUN。
- 剩余分区为 **254 行**：原生扩展 79、平台条件 43、平台消费者 118、纯值 6、外部平台 8；绑定 **927 个不同源文件、1,255 个不同测试文件**。time-entropy 为 22 行，43 个平台条件模块仍有 554 处平台标记。只移出 time 一行，旧来源／语义／测试／拥有者及其他依赖边界逐项保持不变。
- **190 项适用 Python 回归、10 项联检 PASS**；完整 CPython 源对应、分区重算、引擎与运行时父契约、技术文档链接与空白均通过。最终收据为 system 相对路径 `artifacts/python-time-integration/20261016T122801.725476Z/summary.json`，SHA-256 `0b82bea5ff6f39b50bf01b98c3f61a1815fe9328f2d0f8ac3f36f59f24e349b4`；同目录提交绑定 **1,430 个输入 PASS**，四份嵌套收据已回读。本批没有原生运行、上游测试执行或内核生产实现变更。
- M07/T00、M14/T00 继续 IN PROGRESS / QUALIFIED。完整 libc、配置／来源／许可／环境及 Python／Lean 提供者、包安装／构建后端与测试依赖仍开放。M08/T00 既有本地范围和两项既有形式化适配错误不变。

## CPython 日历与时间解析平台语义

- system 提交 `b4023fc833830fae9811dc81f90185eb411f23f2` 已推送至 `docs/audit-closure` 并回读一致。固定 CPython 3.14.8 的 `_strptime`／`calendar` 两模块新增 **13 组语义**，必需模块对应从 43/289 推进到 **45/289**，剩余 **244** 行 UNMAPPED，总计 **221 组语义**。共享 datetime／locale／regex／解释器与原生提供者仍开放；本批完成两模块的平台行为与适配／测试定义，没有升级为依赖闭包或原生验收。
- 完整核心对应 **97 个 Python 定义、62 条模块启动／数据／类声明**，包括 locale 名称与替代数字、格式规则、缓存、日期字段和结果类型、时区偏移、日历值／迭代器／格式化／CLI。纯算法沿用固定上游实现及适用测试，不增加全算法独立证明主张。全部直接与延迟导入绑定来源，五项新来源追加后共 405 项；此前 208 组语义、400 项来源及旧测试／拥有者／依赖记录逐项保留。
- 明确尚未实现的移植要求：格式编译与警告／字符串子类回调移出不可重入缓存锁，使用精确字符串键与代次检查发布；locale／TZ 采用一致的拥有者快照，识别变化后恢复原名的竞争，Z 名称判断不混读新旧状态；指定 locale 的日历格式化使用独立 locale 提供者，保留异常清理与嵌套回调而不在原生全局锁内调用 Python。跨解释器不等于进程 locale 隔离。
- 两份完整上游测试绑定 **136 个定义／入口和 55 项辅助／启动记录**。发现 normalize_calendar 的 `not filter(...)` 始终为假，使 test_output 只比较空列表；明确不计为输出证据，并定义错误日期／缺周／空输出必须失败的独立精确断言。另覆盖 locale 子测试可全部未执行、空 AM/PM 构造盲点、时区元字符与仅真值断言、负 epoch、边界年份、CLI 字节输出和异常恢复。共 **10 项**具名补充验收，全部 DEFINED_NOT_IMPLEMENTED / NOT_RUN；选中 Wikipedia 来源夹具及 locale 数据的完整来源许可仍开放。
- 剩余分区 **252 行**：原生扩展 79、平台条件 43、平台消费者 116、纯值 6、外部平台 8；绑定 **925 个不同源文件、1,253 个不同测试文件**。time-entropy 为 20 行，43 个平台条件模块仍有 554 处平台标记。只有两个模块移出分区，其余行逐项保持不变。
- **194 项适用 Python 回归、11 项联检 PASS**，包括完整源码对应、分区重算、父契约、旧记录保留、技术文档与空白检查。最终收据为 system 相对路径 `artifacts/python-calparse-integration/20261016T124255.997084Z/summary.json`，SHA-256 `cadde34a67070720fa6e36ec4449c55cb1890c3f138342e46cbe2545e4201f14`；同目录提交绑定 **1,430 个输入 PASS**，四份嵌套收据回读一致。初测中新回归用例错误引用辅助记录字段，修正后定向复测与最终全联检通过。本批未执行上游套件／原生运行，未改内核生产实现。
- M07/T00、M14/T00 继续 IN PROGRESS / QUALIFIED；完整 libc、运行时配置／来源／许可／环境、Python／Lean 提供者及包安装／后端／测试依赖仍开放。M08/T00 既有本地范围与两项既有形式化适配错误不变。

## CPython locale 与原生本地化 ABI

- system 提交 `aedcf9ed266818fdf66a138edf67918683c40dab` 已推送至 `docs/audit-closure` 并回读一致。固定 CPython 3.14.8 的 `locale`／`_locale` 新增 **13 组语义**，必需模块对应从 45/289 推进到 **47/289**，剩余 **242** 行 UNMAPPED，总计 **234 组语义**。本批明确平台行为、适配责任与验收定义；共享提供者、数据与许可依赖未结案。
- 完整核心对应 **32 个 Python 定义、41 个 C 函数体、258 条声明／条件／注册语句**，并绑定 44／601／423 项的三张别名数据表。CPython 来源追加六项至 411 项；另校验固定 glibc 2.42 归档与两个货币数据边界文件，确认 localeconv 将不可用字段转换为目标 CHAR_MAX。此前 221 组语义、405 项来源及旧测试／拥有者／依赖记录保留；只纠正 time_source_scope 中一处不存在的头文件文档路径，已增加引用存在性回归。
- 明确尚未实现的移植要求：currency 不可用精度判断使用 CHAR_MAX；数字／货币格式化整次调用复用同一拥有者快照；原生字符串、分组与符号按各类别编码解码，不临时暴露全局 LC_CTYPE；wide 排序键检查加法、乘法、缩窄和第二次返回长度，并在一次排序中保持同一 LC_COLLATE。另规定 langinfo 白名单／多字符串边界、gettext 域及路径寿命、默认编码与进程环境变更、模块失败清理和跨解释器共享状态责任。
- 两份完整上游测试绑定 **63 个定义／72 个继承后入口、53 项辅助／启动记录**。明确空数值被真值判断漏检、两个提供者同时返回错误值、Thai ERA 夹具名称不匹配、en_US 测试受此前编码影响及可全部跳过的盲点；新增 **11 项**具名正反验收，全部 DEFINED_NOT_IMPLEMENTED / NOT_RUN。X11／X.org、MS-LCID 派生表、glibc locale／catalog 数据及实际测试依赖的完整来源／许可仍开放。
- 剩余分区 **250 行**：原生扩展 78、平台条件 42、平台消费者 116、纯值 6、外部平台 8；绑定 **922 个不同源文件、1,251 个不同测试文件**。os-posix-files 为 23 行，42 个平台条件模块有 552 处平台标记。仅 locale 与 _locale 移出分区，其余行逐项保持不变。
- **200 项适用 Python 回归、11 项联检 PASS**，包括新增归档身份／路径／链接／重复成员反例、注释常量排除、别名覆盖与继承选择校验，以及完整源对应、分区重算、父契约、旧记录保留和文档检查。最终收据为 system 相对路径 `artifacts/python-locale-integration/20261016T125745.596130Z/summary.json`，SHA-256 `dd770db69bc9fe9198027de7970fc70b47da223828936f79d0ce4c9669303a4a`；同目录提交绑定 **1,430 个输入 PASS**，四份嵌套收据回读一致。本批未执行上游测试／原生构建运行，未改内核生产实现。
- M07/T00、M14/T00 继续 IN PROGRESS / QUALIFIED；完整 libc、配置／bootstrap／来源许可／系统环境，以及 Python／Lean 共享提供者、包安装／构建后端与测试依赖仍开放。M08/T00 既有本地范围和两项既有形式化适配错误不变。

## libc 最低记录的完整字段定义

- system 提交 `d5c0e0650293573e6c050ab2071240954669a6f9` 已推送至 `docs/audit-closure` 并回读一致。最低十一种记录的 **50 个叶字段**现有精确 C／Rust 路径、类型、偏移、可见性与正反验收定义，包含五个私有保留／存储字段。此有限定义为 **SPECIFIED_NOT_RUN**，完整 libc 导出／原生字段对应仍为 AUDIT_OPEN。
- dirent／stat／timespec 沿用原生文件 ABI 权威定义；其余八种记录采用绑定的 glibc 通用声明。固定 Rust 文件系统分支使用扁平时间戳，已明确与 C 嵌套 timespec 的对应，并保留严格 POSIX.1-2001 字段视图。目录可变记录不能复制固定 sizeof(dirent)，socket storage 的私有字节和对齐成员须由内部探针验收，借用指针不转移所有权。
- AArch64 LP64／小端／unsigned char 的六种头文件模式分别通过 C11、C++17 编译，**12 个正例、109 个反例 PASS**。Clang AST 独立列举每个命名叶字段；逐字段偏移、同宽符号／指针限定或数组长度反例，以及缺失私有字段、缺失嵌套路径、额外／乱序字段及实际声明变异均按具名断言或库存拒绝。生成物保留原始上游文件、GNU 通知及输入／输出散列；不借用宿主头文件。
- 已规定原生四方向参数／回调／返回值验收，逐字段合法值、完整数组、指针拥有者和保留零值检查；实际原生 Rust 绑定、私有内部探针、目标调用和完整附加导出映射尚未实现或运行。声明片段编译资格不等同于已安装 sysroot、Rust ABI 或目标执行。
- **100 项适用回归／13 项联检 PASS**，含十项新字段检查器测试、既有 ABI／Rust 配置／运行时／引擎回归、源码身份、父契约、旧记录保留和文档检查。最终收据为 system 相对路径 `artifacts/libc-record-integration/20261016T131321.637441Z/summary.json`，SHA-256 `d1ae1550d2d80d05ad22955a7da13295acfe22c82d7ec009e52d977f38527c44`；同目录提交绑定 **1,433 个输入 PASS**，五份嵌套收据回读一致。本批不改变内核生产实现或 Python 模块对应数。
- M07/T00、M14/T00 继续 IN PROGRESS / QUALIFIED；Python 仍为 **47/289** 已对应、**242** 行未映射。完整 ABI、配置／bootstrap／来源许可／系统环境，以及引擎共享提供者、包安装与测试依赖继续开放；M08/T00 既有本地范围与两项既有形式化适配错误不变。

## libffi 原生回调映射与寿命契约

- system 提交 `6cdd8b60ff9b49da67fbca32ea5ca291f76ff887` 已推送至 `docs/audit-closure` 并回读一致。本批将固定 libffi 3.8.0 的回调分配、可执行映射、发布与回收边界收敛为 **SPECIFIED_NOT_RUN**，绑定 24 个上游源码文件及八组原生正反验收；完整 libffi ABI、配置／来源许可／测试工具和 ctypes 消费者语义仍为 **AUDIT_OPEN**。没有增加 Python 已对应模块数。
- 明确原生分配器与静态跳板后端的责任：16 KiB 不可写 RX 模板与相邻 16 KiB RW/NX 参数区分离，禁止可执行堆、代码可写别名和临时文件回退。准备完成后经 release/acquire 发布；消费者须注销所有调用来源、确认停止并排空排队／执行中的回调，才可释放根对象、CIF、DSO、槽位和重定位展开元数据。裸函数指针不提供释放后保护，重入销毁必须延期。
- Casxi 专用两文件源码补丁补入 BTI 入口，使用 64 字节槽位并调整 ADR；**两项原生模板正例、四项故障反例、两项非 Casxi 编译对照 PASS**。逐条检查 256 个槽位的实际 AArch64 指令、偏移、符号／段属性及重定位；非 Casxi 完整目标文件逐字节一致。补丁格式曾因上游上下文空白未通过格式门，转换为零上下文补丁后已核对派生源码完全不变并重新通过联检。此为汇编模板编译资格，不是原生 libffi 配置、链接或回调执行。
- 三个上游测试体已对应其实际断言与盲点，含线程测试忽略工作线程失败／结果的问题；原生分配失败、权限、跨核发布、排空回收和故障重试验收仍待实现运行。静态／共享、GIL／free-threaded 及隔离解释器配置均保留。
- **71 项适用回归／12 项联检 PASS**。最终收据为 system 相对路径 `artifacts/libffi-closure-integration/20261016T133056.508626Z/summary.json`，SHA-256 `29cee8df7238b799e3541888d50283967dd816e5e973ece9aaaed1f5b54ae93b`；同目录提交绑定 **1,439 个输入 PASS**，五份嵌套收据回读一致。旧模块对应、依赖／测试记录和未决范围保留检查通过。
- 原生后端／loader 适配未实现，原生构建、调用与上游测试执行仍 **NOT_RUN**；M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED。Python 仍 **47/289** 已对应、**242** 行未映射；本地内核实现、M08/T00 既有范围和两项既有形式化适配错误不变。

## libffi 完整公共接口与 raw 适配

- system 提交 `02d2175407699000f51601c5e5f5a25466c7492d` 已推送至 `docs/audit-closure` 并回读一致。本批将固定 libffi 3.8.0 的 **48 个公共导出（30 函数／18 数据）、十个接口族**及所选原生配置的行为／所有权／错误／正反验收定义收敛为 **SPECIFIED_NOT_RUN**；绑定 74 个上游文件、17 个测试体及八项共享工具身份。配置后的来源／许可／构建工具闭包、测试运行器与 ctypes 消费者语义仍 **AUDIT_OPEN**。
- 原生配置保留静态／共享、release／debug、复杂类型、int128／vector、raw／Java raw 和 Go static-chain helper。明确 CIF／类型图／调用计划的借用寿命、可变参数提升、窄返回值存储、AArch64 参数／返回约定及错误后的部分写入。Go helper 使用 GCC x18 static chain，不代表 Go gc ABIInternal 支持。
- 原生专用三文件补丁修正两条 raw 回调把代码地址当作可写数据的问题；三个旧准备入口改由分配器查询所属代码槽，未登记对象返回 FFI_BAD_TYPEDEF。分配器的权威查询、可执行映射及注销排空后回收仍须实现。非 Casxi 的三个 release 预处理结果与上游一致。
- **四项正例、八项反例、三项非 Casxi 对照 PASS**：C11／C++17 的目标架构头文件覆盖全部导出与公开记录布局；真实通用 C 源码在显式模拟的宿主后端验证 raw 数据地址、旧入口查询、准备错误及调用计划转发。上游未修正源、五处修复回退、缺失导出和错误布局均被拒绝。首轮非 Casxi 对照发现预处理空白差异，保留上游原始缩进后重新联检通过。此为头文件及通用适配资格，不是原生机器调用或完整上游套件执行。
- 17 个上游测试体已记录具体断言与盲点：非 Linux overread、缺少 int128、非 GCC static-chain 分支可能空跑成功；展开用例没有必需的 caught 断言；长双精度整数样例不能证明 binary128 精度。已规定补充验收与禁止必需分支跳过；DejaGnu／Expect／Tcl 精确身份、原生传输及配置／Libtool 派生材料归属仍开放。
- **78 项适用回归／13 项联检 PASS**。最终收据为 system 相对路径 `artifacts/libffi-api-integration/20261016T134547.569727Z/summary.json`，SHA-256 `daf92307492578807ad1fce6df7038757752386d3ca374d0cea5bf644ecb7a97`；同目录提交绑定 **1,447 个输入 PASS**，五份嵌套收据回读一致。旧模块对应、依赖／测试记录及未决范围保留检查通过。
- 原生后端未实现，原生构建、调用和上游测试执行仍 **NOT_RUN**；M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED。Python 仍 **47/289** 已对应、**242** 行未映射；本地内核实现、M08/T00 既有范围和两项既有形式化适配错误不变。

## libffi 测试运行器与原生用例筛选

- system 提交 `a5e8be9f5687d366701f7fb5f742c8d7869b5e21` 已推送至 `docs/audit-closure` 并回读一致。本批将 libffi 所选验收的运行器身份、宿主配置／脚本加载、原生用例选择与目标传输要求收敛为 **SPECIFIED_NOT_RUN**，绑定五个固定来源的 **75 个文件**。复用既有 GNU 权威记录中的 DejaGnu 1.6.3、Expect 5.45.4、Tcl 8.6.18 和外部 zlib 1.3.2；宿主工具与目标库分开计数，不把固定源版本当作已安装工具验收。
- 发现上游 run-many-tests 没有使用 DejaGnu runtests 文件筛选，而 dg-test 也不补筛选，指定单例可能执行整个目录。Casxi 专用补丁在读取用例前调用同源 runtest_file_p，并拒绝缺失／空选择；非 Casxi 行为不变。已有公共 API 及回调契约的 **20 个测试体**保留，在静态／共享、调试／发布和 -O0／-O2 下定义 **160 行必需验收**；缺失、重复、额外、跳过、XFAIL 或只有编译结果都不能结案。
- 规定绝对 Expect 入口及 -N -n、受控 DejaGnu/Tcl 脚本和私有库路径。Expect 禁用自身 rc 仍不阻止 DejaGnu 读取用户 .dejagnurc、site／global／board 及相邻目录脚本；须用独立受控执行账号／镜像，核对实际加载路径，不修改操作者主目录。Tcl 保留线程、脚本／编码树、libtommath 与宿主外部 zlib；Tk/Tcl9 不属于此选中运行器。已有 GPL、NIST、Tcl／Spencer、libtommath 和 zlib 来源通知分别保留，共享对象／生成物归属未被宣布完成。
- 原生 casxi-test-run-v1 交接已规定测试／配置／调用标识、ELF／镜像／库散列、截止和输出限额及退出／信号／排空回收响应。目标 supervisor 提供实际终态，禁止用被测程序打印文本、宿主退出码或默认 Unix／SSH 路径替代。过期响应、输出截断、超时、掉线或未完成回收均不能 PASS。board 适配器尚未实现，160 行原生执行仍 **NOT_RUN**。
- **四项正例、四项反例、一项非 Casxi 对照 PASS**。实际固定 libffi Tcl 循环和 DejaGnu 筛选器在记录身份的宿主 Tcl 8.5.9 上执行，编译／目标派发明确为模拟；全体 20 个测试体的两种优化派发也通过。宿主解释器仅用于适配资格，不替代选中 Tcl 8.6.18／Expect 的完整安装、加载与执行验收。首轮夹具缺少上游 dg-test 包装器的前置入口导致失败，补齐夹具后重新通过；失败产物保留。
- **86 项适用回归／15 项联检 PASS**。最终收据为 system 相对路径 `artifacts/libffi-harness-integration/20261016T135915.982602Z/summary.json`，SHA-256 `9246631fda6839be93242ac8f8cdc94c1948b758a46a4d1c8c1202787e9dcc9f`；同目录提交绑定 **1,454 个输入 PASS**，六份嵌套收据回读一致。既有公共 API／回调所有权与测试盲点、模块对应和其他提供者记录均保留。
- 本批关闭的是选中运行器身份／选择／传输定义的未决边；精确原生 configure／Libtool／后端补丁、配置后生成物／许可归属、共享宿主工具审计及完整 ctypes 消费者仍 **AUDIT_OPEN**。M07/T00、M14/T00 继续 IN PROGRESS / QUALIFIED；Python 仍 **47/289** 已对应、**242** 行未映射，内核生产实现、M08/T00 既有范围与两项既有形式化适配错误不变。

## libffi 原生构建配置与生成输入

- system 提交 `8b076657c47474c0dce89d19d200ac3a27132ef4` 已推送至 `docs/audit-closure` 并回读一致。本批将固定 libffi 3.8.0 的精确 Casxi configure／Libtool／源码选择补丁、再生成顺序与生成输入归属收敛为 **SPECIFIED_NOT_RUN**，绑定五个固定来源的 **58 个文件**、六文件补丁和 14 个导入文件。复用 Autoconf 2.72、Automake 1.17、Libtool 2.5.4、m4 1.4.20；本机私有安装仅用于生成资格，不授予所选 Linux 构建宿主验收。
- 原生三元组与 HOST／TARGET 一致性、显式编译选项、必需静态／共享功能、LP64／小端／binary128／int128 及目标头文件均有准入检查。原生分支选择自有 closures／tramp 后端，缺失文件直接拒绝，避免落入通用可执行堆或 Linux 临时文件路径。自有后端仍未实现；既有 API／BTI／测试筛选补丁已在同一源树组合再生成。
- 独立 C／C++ ELF 分支避免 Linux Libtool 对宿主 ld.so.conf 的读取及 ldconfig 安装动作，隐含库路径为空；实际驱动／sysroot 依赖须另验。原生符号版本探针直接链接和检查 AArch64 ELF64 小端 DSO、SONAME／RUNPATH、版本化公开符号及私有符号隐藏，不再尝试以 libgcc_s 探测版本功能。保留 libffi.so.8 与原有导出节点；未据此确定全局原生 glibc loader 身份。
- 明确先导入 Libtool、应用补丁再运行 aclocal／autoconf／autoheader／automake，最后固定 config.sub／config.guess 来源，防止后续工具覆盖补丁。配置脚本、配置头、Makefile、Libtool、公共头、导出映射、pkg-config 与测试编译输入分别对应生成者。关闭文档构建仍会导入 mdate-sh／texinfo.tex；其通知保留。acinclude 的 libatomic／libstdc++ 派生代码与缺少本地版权块的 asmcfi，完整派生／许可归属仍 **AUDIT_OPEN**。
- **九项正例、十六项反例、四项非 Casxi 对照 PASS**。真实再生成及其 C／C++ 链接命令通过，既有补丁组合、禁用功能／目标不一致、错误 ABI、符号泄漏、缺失版本与旧 RPATH 均有对应检查。链接资格使用无 libc、无执行的 AArch64 Linux 三元组参考 ELF；不冒充 Casxi SDK 或原生运行。验证器首轮暴露 readelf 调用名及组合补丁文件集合问题，修正后重验；失败收据保留。
- **92 项适用回归／18 项联检 PASS**。最终收据为 system 相对路径 `artifacts/libffi-build-integration/20261016T142011.106114Z/summary.json`，SHA-256 `cea9c2976251150cffc8c6b128c6bb6d41a618203199596b98aca1e8ea551abe`；同目录提交绑定 **1,462 个输入 PASS**，八份嵌套收据回读一致。既有模块、接口／所有权／测试记录和其他提供者范围均保留。
- 本批关闭精确构建配置及生成输入定义的未决边；原生后端／SDK／board 与目标输出／执行未验，派生宏许可、共享宿主工具来源闭包及完整 ctypes 消费者仍开放。M07/T00、M14/T00 保持 IN PROGRESS / QUALIFIED；Python 仍 **47/289** 已对应、**242** 行未映射；内核实现、M08/T00 既有范围及两项既有形式化适配错误不变。

## libffi 派生宏来源与通知

- system 提交 `1cd0b72e2262d28789044f26ec15f5b169393fa9` 已推送至 `docs/audit-closure` 并回读一致。本批将 libffi 的链接／符号版本宏和 CFI 探针两族来源与通知要求收敛为 **SPECIFIED_NOT_RUN**，绑定十二份固定历史源码／许可材料；这些是来源证据，不增加历史编译器或原生依赖选择。
- libffi 导入的完整 13,421 字节选项／链接／符号版本代码，在仅替换大写 LIBAT→LIBFFI 并去除边界空白后与历史 libatomic 源码一致；小写变量和当时的重复宏也相同。libatomic 的来源声明、libstdc++ 对应宏和两者包级许可头分别固定。当前版本的后续修改继续绑定现行源码，不声称与历史全文相同。
- CFI 探针能追溯到 libffi 自身：GCC 文件明确注明来自 libffi，去除该来源注释后与回到 libffi 的独立宏完全相同；更早的内联探针经空白／缓存变量前缀规范化亦匹配。保留历史及现行 libffi 的版权、许可和免责文本。
- 对 GNU 派生链接代码采用保留 GPLv3-or-later 义务的分发要求，依据明确注明为历史包级许可推定，不伪造宏文件自身的独立宽松授权。不依赖 GCC runtime exception 或 Autoconf output exception 为第三方输入改许可。实际生成的 configure 仍含派生代码，即使原生分支绕过该逻辑；七份通知材料与完整对应源码／修改说明／再生成输入共同交接。原生发行实物与共享宿主工具闭包仍未验收。
- **95 项适用回归／18 项联检 PASS**；真实再生成资格的 **十项正例、二十一项反例、四项对照 PASS**，包含缺失 GPL／GNU 版权／libffi 原始通知及丢失生成代码对应的拒绝检查。最终收据为 system 相对路径 `artifacts/libffi-origin-integration/20261016T143501.402439Z/summary.json`，SHA-256 `7e3f87aad66ba37ff3dd6b367e92292814b273a543a1d61d3b7ef274e483a3df`；同目录提交绑定 **1,462 个输入 PASS**，八份嵌套收据回读一致。首次来源检查遇到许可行折叠差异，按空白规范化修正后重验，原失败收据保留。
- 本批关闭两族派生宏的来源／通知未决边，不改变既有构建配置、API／所有权／测试矩阵、模块映射及其他提供者范围。完整 ctypes、共享宿主工具闭包和实际原生输出／执行仍开放；M07/T00、M14/T00 保持 IN PROGRESS / QUALIFIED，Python 仍 **47/289** 已对应、**242** 行未映射。

## ctypes 初始化与加载失败清理

- system 提交 `c169ef5f3c8c84d5dd7c4eb036641eaa4339f7ae` 已推送至 `docs/audit-closure` 并回读一致。本批将固定 CPython 3.14.8 的 closure 初始化与动态库加载失败清理三个缺口收敛为 **SPECIFIED_NOT_RUN**，在既有提供者记录中绑定精确两文件补丁；新增一份 `_ctypes.c` 源码输入，其余模块／提供者／测试对应不变。
- 初始化申请从指针大小改为完整 ffi_closure 大小，保留原生后端的最小空间约束；成功后只释放一次，不发布或执行代码别名，分配失败继续抛出 MemoryError。加载审计钩子拒绝时释放转换后的文件名引用，不调用 loader；None 路径无需释放文件名。
- dlopen 成功但 Python 句柄对象分配失败时，关闭刚取得的 loader 引用，并在析构／回入可能改变异常的情况下保留原始异常。此契约要求真实 loader 能回滚合法的新引用；保存异常本身不证明资源已回收，任意无效句柄和完整 loader 语义仍不在本批验收范围。六种必需原生配置中的故障注入与实际资源计数验收另列。
- **两种正例构建各九项检查、七项反例、一项非 Casxi 对照 PASS**。实际编译完整 py_dl_open 和仅限初始化分配／释放前缀，使用本机 CPython 3.14.8 C API 与固定 libffi 头；loader／closure 后端明确为模拟。三项原版源码失败与四项单独撤销修复均须编译成功后在具名运行检查失败，包含文件名引用泄漏、句柄泄漏和主异常丢失。非 Casxi 预处理结果一致。首轮夹具缺少 CPython 内部错误声明头，补齐与上游相符的 core-module 头配置后通过；失败收据保留。
- **60 项适用回归／8 项集成检查 PASS**；已完成的资格收据经全部输入、宿主解释器／编译器／头文件与输出散列回读复用。最终收据为 system 相对路径 `artifacts/ctypes-loader-integration/20261016T144959.831318Z/summary.json`，SHA-256 `c3b0ca8516ed6922bfb6260be23122de4bda80639b96e8d3cd0657b292dccd9b`；同目录提交绑定 **1,466 个输入 PASS**，四份嵌套收据回读一致。宿主完整工具依赖、原生 SDK／loader、完整 ctypes 和目标运行未被授予验收。
- 本批关闭的是初始化空间与两个加载失败清理路径；M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**，Python 仍 **47/289** 已对应、**242** 行未映射。内核生产实现、M08/T00 既有本地范围和两项既有形式化适配错误不变。

## ctypes Python 包与原生库名

- system 提交 `db6aee424924b014e146181ce742cfd2971c6800` 已推送至 `docs/audit-closure` 并回读一致。本批完成 ctypes 的十个 Python 文件、17 组语义、96 个函数及 14 个选中上游测试文件的对应；126 个测试体对应 159 个实际选择入口，含相对导入的继承辅助方法。增加 37 个固定来源输入；此前 234 组语义及 411 个来源记录逐项保持不变。
- 原生库名补丁仅在 Casxi 排除 Apple .fwork 清单解引用：str／bytes／两种 PathLike 名称直接交给 loader，显式模式与句柄旁路保留。原版源码的非空 bytes 类型错误及普通 .fwork 文件误读均有反例。补丁使用完整固定包初始化器，实际加载器为模拟；宿主 `_ctypes` 不能证明原生 AAPCS64、binary128 或目标加载器。
- **八项宿主正向检查、四项反例及两组非 Casxi 对照 PASS**；在同一 macOS 宿主内分别选择 Darwin／Linux 分支，对原版与补丁版的结果进行一致性核对。源记录另规定库发现命名空间、句柄／回调寿命、布局、缓冲所有权、进程 API／枚举及可移植外来数据辅助等八项补充原生验收。上游显式句柄测试在装饰时即被跳过、Linux-only 搜索测试、重复加载跳过及字符串真值断言均有具体补充要求，不以套件 OK 代替覆盖。
- **205 项适用回归／10 项集成检查 PASS**；首次回归暴露临时收据夹具未复制新增两项输入，补齐夹具并断言收据包含它们后通过，实际核验要求未放宽。最终收据为 system 相对路径 `artifacts/ctypes-python-integration/20261016T150836.704267Z/summary.json`，SHA-256 `03c1a13654e7e564e765a0e2195d403efba7cc17abd5c876ee92091f74d68d24`；同目录最终提交绑定 **1,468 个输入 PASS**，五份嵌套收据回读一致。
- Python 现为 **48/289** 已对应、**241** 必需行未映射；剩余分区 249 行含八个外来平台行，原生扩展 78／平台条件 41／平台消费者 116／纯值 6。`_ctypes` C 扩展保持单独 **UNMAPPED**；原生库发现策略、loader／FFI／解释器、共享宿主工具、测试提供者与完整来源许可仍开放。M07/T00、M14/T00 仍 **IN PROGRESS / QUALIFIED**；原生构建、选中上游／补充测试与目标运行仍 **NOT_RUN**，M08/T00 既有范围及两项既有形式化适配错误不变。

## ctypes 原生调用与回调契约

- system 提交 `d08603f8ecce540d3b1dbe69e8094c142f2f0247` 已推送至 `docs/audit-closure` 并回读一致。本批将选中的 `_ctypes` 原生调用／回调边界收敛为 **11 组 SPECIFIED_NOT_RUN** 契约，绑定 CPython 3.14.8 的 **30 个来源文件、58 个 C 函数及九个完整选中测试文件**；138 个测试体对应 **168 个继承执行入口**。契约按组记录现有行为、具体移植责任、适用上游测试及补充原生正反验收，已接入提供库与引擎审计入口。
- 明确参数转换递归保护、可变大小栈分配的受额度堆替换及独立 libffi 调用栈准入、函数配置一致快照、完整 1,024 参数域的 OUT／INOUT 索引、errno 与 Python API 错误边界、回调类型描述与实际对象容量检查、失败返回槽初始化、指针结果寿命及解释器归属／生产者排空回收。保留整数地址调用的受信调用方责任，不把 Python 审计钩子当成内存安全边界。
- 固定源码证实：OUT／INOUT 使用 32 位掩码且结果最多扫描 32 项，回调失败结果未初始化，未标注参数类型时的转换递归缺少对应保护，外来线程的通用 GILState 入口默认主解释器。上游失败返回测试明确不检查 C 结果；线程安全测试只重复写入相同配置，没有同时调用；已规定具体补充验收，不能把上游测试存在或跳过计为覆盖。
- **76 项适用回归／12 项集成检查 PASS**，六份子收据及来源输入回读一致。首次反例夹具误选空测试类的辅助文件，改为实际含测试类的文件后确认删减会被拒绝；核验条件未放宽。最终收据为 system 相对路径 `artifacts/ctypes-native-calls-integration/20261016T152430.310912Z/summary.json`，SHA-256 `cc0e91309a5c41ea71a2b7c0a3c3b70e547bd72c6dfa4afa4f951ffcbde3713d`；同目录最终提交绑定 **1,472 个输入 PASS**。本批没有执行原生调用、上游套件或新宿主 ABI 行为资格测试；这些门保持 NOT_RUN。
- 既有提供库记录、libffi 契约及标准库／分区逐项保持不变：Python **48/289** 已对应、**241** 必需行未映射。完整 `_ctypes` 的类型／布局／存储／缓冲别名／模块生命周期仍 **UNMAPPED / AUDIT_OPEN**；共享解释器、loader、库发现、工具／测试依赖及来源许可仍开放。两项 T00 保持 **IN PROGRESS / QUALIFIED**；M08/T00 和既有形式化边界不变。

## ctypes 存储所有权与元数据失败清理

- system 提交 `e668d3dd145c048f1ff7a550f7434a00aa888fe5` 已推送至 `docs/audit-closure` 并回读一致。本批将选中的 CData 存储／引用／缓冲区边界收敛为 **八组 SPECIFIED_NOT_RUN**，绑定 CPython 3.14.8 的 **27 个来源文件、50 个 C 函数和八个完整选中测试文件**。37 个普通／混入测试体对应 **57 个 unittest 入口**，另有一个模块 doctest 套件的 **13 个示例**；六个 pickle 协议生成类、四个继承方法及 doctest 加载入口都独立对应，没有把动态入口漏算为零。
- 明确拥有／借用存储、对齐与额度、from_buffer／copy 的导出者寿命、受管理导出期间禁止 resize、PyBUF 标志及直接步长验收、引用根与字节的无失败发布、完整宽度引用键、字段实际边界、cast 构造回入检查和 pickle 清理。任意外部裸指针的有效范围／寿命以及不同对象别名的并发同步仍由调用方保证，不扩大为别名全域安全承诺。上游注释掉的步长断言、没有存活导出的 resize 测试及只有引用表形状的检查均有补充原生正反验收。
- 固定源码的 StgInfo clone 在分配独立副本前先复制所有指针，早期分配失败会使目标清理误释放源类型持有的 shape／ffi 元素数组。原生补丁在结构复制后立即清空三个拥有指针，再独立克隆；部分目标可重复清理，源内容与引用计数保持不变。此补丁只在 Casxi 启用，其余存储适配尚未实现。
- **两种宿主编译模式、四项反例和一项非 Casxi 对照 PASS**。真实本机 CPython 3.14.8 C API 执行固定 clone／clear／free 源码投影，每种正例覆盖成功和三处分配失败。原版及分别撤销 shape／元素独立所有权、破坏复制内容的变体须编译成功后在精确命名结果失败。错误的源指针释放被计数并拦截，未让测试实际破坏宿主内存；这不是完整类型构造、原生分配器、free-threaded 或缓冲区运行验收。
- **90 项适用回归／15 项集成检查 PASS**，八份子收据、宿主工具／头文件和资格输出回读一致。最终收据为 system 相对路径 `artifacts/ctypes-storage-integration/20261016T154332.457497Z/summary.json`，SHA-256 `2369a6deaa3121ee2b5132946d9186c11caefe657c3651c233067e8044924878`；同目录最终提交绑定 **1,480 个输入 PASS**。首次资格夹具传入过多补丁目标、缺少实际 ctypes_state 声明及补丁空白检查失败均已修正，失败收据／诊断保留；补丁缩减上下文后的应用结果身份不变，核验条件未放宽。
- 既有模块、提供者、调用／回调和 libffi 语义逐项保持：Python **48/289** 已对应、**241** 必需行未映射。完整 `_ctypes` 类型工厂／布局发布／标量与复数转换／数组指针操作／模块生命周期、共享提供者及工具来源仍开放。M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**；原生构建、选中上游及补充原生测试仍 **NOT_RUN**，M08/T00 和既有形式化边界不变。

## ctypes 类型边界与完整存储真值

- system 提交 `66b34a2ae3b56a6096bed49dd939c222f743c25c` 已推送至 `docs/audit-closure` 并回读一致。本批把选中的类型工厂／缓存、布局发布、标量／复数／位域 ABI、数组与指针、字符串初始化、loader／裸对象接口、模块状态及非活动平台选择收敛为 **九组 SPECIFIED_NOT_RUN**；绑定 CPython 3.14.8 的 **32 个来源文件、180 个选中 C 函数和 11 个完整测试文件**。161 个测试体解析为 **194 个 unittest 入口**，包括来自 `test.support.testcase` 的复数比较辅助方法。完整 C 文件另绑定内联函数、宏生成整数转换、类型槽和 Clinic 输入，不能把显式函数索引当成完整 C 解析器。
- 明确实际 metatype／CData 布局检查、回入后的重新验证、缓存身份与弱引用删除、布局私有候选及无失败发布、继承 ffi 内部描述符的基类寿命、标量有符号移位与非对齐访问、复数值／引用事务、完整指针偏移与切片算术，以及跨解释器进程全局类型表的一次初始化。保留任意自定义指针缓存、合法负指针索引、显式 MS 数据布局、所有必需复数类型和上游逐元素赋值的部分成功语义。各组有明确适配责任及正反验收，除下述补丁外尚未实现。
- 原版 `Simple_bool` 按对象 `b_size` 与固定 16 零字面量比较；字面量含终止符总计仅 17 字节，扩容对象及原生 32 字节 long-double complex 可越界。Casxi 补丁在原有对象临界区内扫描完整有效字节区间，保留逐字节真值，不截断至 16 字节或改为数值比较。参数封送另有按实际类型大小检查固定暂存区的交接要求。
- **两种宿主编译模式、四项反例及一项非 Casxi 对照 PASS**。ASan／UBSan 执行固定 CData 声明和完整真值函数投影，每种正例 **432 项字节／边界检查**；原版须编译成功并报告 `Simple_bool` 从 17 字节字面量读取 18 字节的精确越界。截断长度、包含末尾边界及错误真值三个变体也须命中各自命名失败。宿主使用真实 CPython 头文件和 GIL 宏、合成有效缓冲；未运行完整解释器／模块、原生 binary128 或 free-threaded 模式。
- **102 项适用回归／17 项集成检查 PASS**，九份子收据及来源／工具／输出均回读一致。最终收据为 system 相对路径 `artifacts/ctypes-types-integration/20261016T160420.496562Z/summary.json`，SHA-256 `c1fd9ee099b6b47e0d52e83a6e2257546f2025a3c61ed7085c4823066b300b5a`；同目录提交绑定 **1,487 个输入 PASS**。首次辅助函数参数拼写、非唯一反例定位及 ASan／UBSan 共用退出码配置已修正，失败诊断与收据保留；最终增加精确函数／读取长度／字面量长度断言，未放宽反例要求。
- 上游布尔值测试实际只选择第一个 True 输入，数组缓存测试没有显式回收断言，部分指针／回调测试没有核对所述结果，均规定具体补充验收。此前模块、调用／存储、libffi 及提供库语义逐项保持。Python 仍 **48/289** 已对应、**241** 必需行未映射；下一步是合并核对 `_ctypes` 全部入口、宏／生成包装、配置和依赖覆盖，再决定整模块映射。共享解释器／loader、工具／测试来源与许可仍开放；M07/T00、M14/T00 仍 **IN PROGRESS / QUALIFIED**，原生构建／运行及 M08/T00／形式化边界不变。

## glibc 原生身份与构建选项

- system 提交 `d1e58983b0debe629c8580c34ba996522e60dbb8` 已推送至 `docs/audit-closure` 并回读一致。本批只关闭 glibc 原生配置记录的 `abi-constants-decision` 与 `configure-option-decisions` 两个未知决策，交接为 **SPECIFIED_NOT_RUN**；`platform-data-selection` 仍 **AUDIT_OPEN**。固定 glibc 2.42 的 **135 个来源文件、209 个锚点**，16 项配置决策及九组具名正反验收；完整移植、生成 ABI 基线及原生执行不在本批通过范围。
- 明确私有实验 GNU ABI note、ELF ABI version、GLIBC_2.42 符号下限、20 个库名、独立加载器／缓存身份与路径、真实 unwind／atomic 提供者。保留 GLIBC_PRIVATE／GLIBC_ABI_DT_RELR，缓存拒绝未知字节序；ABI note 和 soname 不代替制品授权，非缓存路径及直接 loader 也须验证原生身份。配置固定 PIE／静态 PIE、完整 mathvec、fortify／stack protector／bind-now、早期 loader ISA 和测试传输；Cortex-A76 不执行 SVE，lazy 与 eager 解析失败时机分开。
- **53 项适用回归／14 项集成检查 PASS**；四项真实来源核验及 Rust／Go／LLVM／CPython 配置引用回读通过。固定上游两个 AWK 生成器在宿主受控输入上通过 **六项检查**，包括 numeric floor、非数字特性节点、后续版本、错误前缀／删除特性负例及全部 20 个 soname；它不是完整 Versions.all、原生 ABI 基线或 loader 运行。最终收据为 system 相对路径 `artifacts/glibc-profile-integration/20261016T223239.805476Z/summary.json`，SHA-256 `9e085872d607c9d45d2fb0bf25d967fb72b590bc6baefaec99c6d405d4762f88`；同目录提交绑定 **1,487 个输入 PASS**。
- 集成首次发现桩／Linux 层引用仍保留 Python 旧整文件摘要。历史 blob 对照确认六个 C／头文件只是在已映射与分区记录间迁移，合并消费仍为同一 **440 个来源**；358 个桩处置、128 个头文件和 31 个系统调用站点语义保持不变。仅更新已核对绑定和 review seal；首次失败及两份历史投影收据保留，没有放宽检查。
- 两项 T00 仍 **IN PROGRESS / QUALIFIED**；Python 保持 **48/289** 已对应、**241** 必需行未映射。原生 configure／构建／完整上游测试／执行均 **NOT_RUN**；没有新增内核生产行为、QEMU／实机或形式化验收，M08/T00 既有范围不变。

## ctypes 整体模块源码与测试对应

- system 提交 `0b892d1360e601218739ee9d89e2c54565e58fb8` 已推送至 `docs/audit-closure` 并回读一致。本批合并调用／存储／类型三份契约及 Python 包／loader 记录，完成 `_ctypes` 整体模块的源码、配置和测试对应，状态为 **SOURCE_SEMANTICS_MAPPED_DEPENDENCIES_OPEN**。复用原有 28 组语义责任，适配及测试仍 **SPECIFIED_NOT_RUN**；整模块对应不授予共享提供者或原生运行验收。
- 九个核心 C／头文件包含 **337 个可调用定义**，另保留非活动 allocator fallback 三个定义；**63 个入口表／规格、192 个宏、14 组整数宏展开**均有责任对应，共 609 项。独立提取器识别两个 Apple 条件函数并校准其相邻函数边界；外来平台保留非活动处置，AArch64 按值参数路径继续必需。整体核验读取固定归档的 **101 个来源输入**。
- 配置对应 **23 个来源成员、34 个源码锚点和六种解释器配置**。保留 LP64、小端、binary128 long double、全部复数／变参／closure 能力；条件宏须按实际 `#ifdef` 语义保持未定义。复数交叉缓存 yes 是具名前提约束下的目标契约假设，不能冒充实测探测结果；编译／链接前置及原生正反验收另列。选用发行归档内既有 Clinic／结构体生成输入，不声称运行过生成器。
- 完整测试包静态解析为 **58 个测试文件、539 个独立测试体、624 个继承／生成选择入口及 13 个 doctest 例**；新增对应 20 个文件，并复用已有三份子契约和 Python 包测试。72 个生成布局中，61 个需原生 C 对照，11 个 MS-layout 的 C 对照在 AArch64 不适用，但其 Python 数据布局仍需验收。保留动态 pickle 协议类、Windows 文件中的通用结构体测试及上游跳过／不足断言的具体补充正反验收。
- **325 项适用回归／21 项集成检查 PASS**；最终收据为 system 相对路径 `artifacts/ctypes-module-integration/20261016T224957.755057Z/summary.json`，SHA-256 `f07c55bd4a47362eb3617df12f0d1d06d0064356098946f2f7573db3dd8b7c67`；同目录提交绑定 **1,494 个输入 PASS**。首次汇总器未识别提供者的 `PASS_SOURCE_BINDING_AUDIT_INCOMPLETE` 状态；所有实际命令均成功退出，保留初次报告后重新核对全部未变化输入和原始收据，修正汇总判定，提供者未知项及 NOT_RUN 状态不变。备用缓存回归证明 `--inputs` 实际透传至三个子验证器，默认缓存缺失仍能核验；加载中验证器身份、执行后输入改动及语义／源码／测试删减均有拒绝检查。现有 2,355 条测试记录、1,693 条函数对应、126 条补充验收、51 个条件门及已有补丁内容逐项保留。
- `_ctypes` 的九个 C／头文件由未映射分区移入完整核心，glibc 消费者并集仍为相同 **440 个来源**；358 个桩、128 个头文件、31 个系统调用站点及七个占位处置不变。仅刷新精确消费者摘要和 review seal；绑定收据 `artifacts/ctypes-module-glibc-bindings/20261016T224755.322854Z/summary.json`，SHA-256 `5a1e52de6aa88105cf761de87a6800bc1d37b4774a430ad45074a9c9f64e8b5c`。其余 296 个引擎模块行和剩余 248 个分区行逐项保持。
- Python 必需模块为 **49/289** 已对应、**240** 行未映射；剩余分区 248 行含八个外来平台行，原生扩展 77／平台条件 41／平台消费者 116／纯值 6。共享解释器、libffi、loader／allocator／线程服务、库发现／工具／来源许可及完整生态仍开放。M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**；原生 configure／构建／上游测试／执行均 **NOT_RUN**，没有新增内核行为、QEMU／实机或形式化验收。

## glibc 平台数据与生成器选择

- system 提交 `c986561a4f3fc6ff846cd0e5587ba38cd90c94ed` 已推送至 `docs/audit-closure` 并回读一致。本批将既有 glibc 配置中的最后一项选择未知 `platform-data-selection` 从 **AUDIT_OPEN** 收敛为 **SPECIFIED_NOT_RUN**：固定原生路径、NSS／resolver、完整 locale／转换器及 IANA 2026e 时区数据／工具，给出十二组具名正反验收。该配置记录不再有 AUDIT_OPEN，不代表 M07/T00、M14/T00 或完整运行时审计关闭。
- 绑定 **155 个 glibc 来源成员、218 个锚点**，以及原始无顶层目录的 tzdata／tzcode 两份归档中的 **40 个成员、八个锚点**。保留全部 500 个 SUPPORTED locale／charmap 对、C/POSIX、完整 gconv 模块／辅助 DSO、两份配置列表和内建转换。localedef／iconvconfig 明确使用匹配的目标程序，经原生／QEMU runner 生成；不再留下“兼容宿主 localedef”这个未决工具选择。CPython 提供者绑定同一份配置，实际原生生成仍未执行。
- NSS files／DNS 为 libc 内建实现；compat／db／hesiod 仅显式启用。保留 RPC 文件查询，纠正上游样例与实现的差异：files 的 publickey／secretkey／netname2user 指针为空，不能声称已支持密钥查询；publickey 与 *_compat 的缺省表须去除隐含 NIS 路径。原生路径保留已有私有 loader cache 命名空间；路径字符串不授予原始内存设备权限。配置发布、加载失败、并发读者、环境过滤与旧模块寿命均有验收定义。
- 时区选择固定 2026e host zic、完整地理区／backward／backzone、无时间裁剪、POSIX 默认数据及独立闰秒 sibling、初始 Etc/UTC，并保留 glibc posixrules。旧 glibc 时区工具／测试数据只作回归，不进入安装集合。原生 zic／zdump／tzselect 另行构建；目标 shell／AWK 与数据发布／缓存寿命仍需实际实现。
- 在记录身份的 **macOS 宿主**上真实编译固定 zic 并执行该数据配方，得到 **599 个区名／链接、1,198 个 POSIX／闰秒文件**；两份源归档的所有重叠文件字节一致，完整生成索引与两个分离输出目录匹配。资格为 **HOST_DATA_RECIPE_QUALIFIED**，不授予选定 Linux 构建宿主、目标工具、原生时间语义或安装验收。原始资格收据为 `artifacts/glibc-platform-integration/20261017T230411.730882Z/host-zone-recipe/summary.json`，SHA-256 `d70a35c863de33cd0a85de9f3c600da8cb1804b4e9693d74a2386582697dbe4c`。
- **124 项回归／18 项集成检查 PASS**；收据 `artifacts/glibc-platform-integration/20261017T230411.730882Z/summary.json`，SHA-256 `c86023421ffd79bb95af8b34f3168c2687780d1c4ac523752b1e6f51366fcbc6`；同目录提交绑定 **1,495 个输入 PASS**。来源替换、无根归档重复／路径／链接、空验收、生成器替换、执行状态夸大、已加载 helper 漂移和检查后输入变化均有拒绝覆盖。原有十六项基础配置、九组 ABI 验收、全部既有清单／来源／锚点、glibc 桩／Linux 层处置、Python 已映射模块及未映射分区保持不变；仅更新有限选择及精确引用。
- M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**；Python 仍 **49/289** 已对应、**240** 行未映射。其余完整配置／来源许可／接口测试、共享提供者、包安装与 Lean 闭包仍开放；原生 configure／构建／运行、完整数据安装均 **NOT_RUN**，未新增内核生产行为或 QEMU／实机／形式化验收。用户态平台数据选择不另设为无关内核机制的开工条件；按计划对具体实现核对适用依赖。

## mmap 模块与虚拟内存交接

- system 提交 `26fa7bc7b1abfc65b1c070898eef40dce0ac8b8a` 已推送至 `docs/audit-closure` 并回读一致。本批完成固定 CPython 3.14.8 的 `mmap` 整体源码／生成包装／测试对应，保留 **SOURCE_SEMANTICS_MAPPED_DEPENDENCIES_OPEN**：两个核心文件、**80 个函数体、502 个声明／条件／锁站点、14 组语义**及两个完整测试文件的 **63 个测试体**，其中十项并发测试。对应的 **12 组原生正反验收**保持 SPECIFIED_NOT_RUN；共享提供者及目标实现不因整模块映射而关闭。
- 公共 VM 行为直接绑定既有 glibc `vm_abi` 的精确语义投影，未另立冲突的映射契约。明确 Python ACCESS_COPY 使用 MAP_PRIVATE，与原生 MAP_COPY 快照不同；Casxi 不选择 Linux／NetBSD 禁止共享匿名映射增长的分支。文件 resize 先 ftruncate 再 mremap，后者失败可能保留已改变的文件长度；零尺寸失败、缩小后游标超出末尾、外部截断故障与配额／引用排空分别有验收要求。
- 四项直接移植义务已具体化：stat／map／后续 size/resize 使用同一捕获的文件描述符身份；flush 在 size.__index__ 回入后重新校验；重叠写入／步长切片使用安全复制与输入快照；缩小后零长度读取先返回空值再形成地址。导出的 memoryview 只保持映射寿命，不阻止其他描述符截断文件，也不自动同步内容写入。可挂起的 CPython 临界区与未来异步 PAL 操作 lease 分开，内核停止／失效确认／排空回收保持自身义务。
- 在 **macOS 宿主**用固定归档的完整 mmap C／Clinic 文件和已记录的本机 CPython 3.14.8 头／运行时编译扩展，实际复现两项反例：回入关闭后 READ/COPY 的 flush 仍成功；`abcdefgh` 通过自身 memoryview 反向赋值得到 `abcddcba`，而快照期望为 `hgfedcba`。原始编译命令、源码、扩展散列与探针输出保存在本收据同目录 `host-counterexamples/`。这是 **HOST_SOURCE_COUNTEREXAMPLES_REPRODUCED**，不是修复已安装或 Casxi 原生执行通过；完整上游套件仍 NOT_RUN。
- **331 项适用回归／21 项集成命令 PASS**；实际固定归档源码对应及分区、引擎、提供库、ctypes 和 glibc 消费者回读通过。最终收据为 system 相对路径 `artifacts/mmap-audit-integration/20261017T232012.084532Z/summary.json`，SHA-256 `1ddb52bdc94ea52dffdadd7791eae8073aa072c31e30a2adee7371e3e794f84d`；同目录最终提交绑定 **1,495 个输入 PASS**。首轮发现新增函数来源字段与旧分区总数断言不完整，修正后重验，首次失败收据保留；其余已通过且输入未变化的检查经回读复用。
- 原有 **252 组语义、2,355 个测试对应及全部旧来源／模块记录**逐项保留；glibc 的 **440 个 C／头文件消费集合**不变，mmap 两文件仅从未映射分区转入完整模块记录。所有既有 glibc 桩／Linux 层处置和 VM 契约、ctypes 调用／存储／类型要求保持不变；只更新精确输入绑定。标准库现为 **50/289** 已对应、**239** 必需行未映射，分区 **247** 行含八个外来平台行，原生扩展 **76** 行。
- M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**。完整配置／来源许可／接口测试、共享提供者、其余模块、包安装和 Lean 闭包仍开放；原生构建／执行和上述移植修复未验收，没有新增内核生产行为、QEMU／实机或形式化成绩。本批向 VM／运行时实现交接具体约束；其余无关生态审计不另作这些机制的开工门。

## 线程初始化失败清理

- system 提交 `2d6be21e026da11b75515d5ec394f608ee3bfa77` 已推送至 `docs/audit-closure` 并回读一致。本批沿已映射 `_thread` 的实际 pthread 提供者补齐两类初始化失败清理：固定 CPython 3.14.8 `Python/thread_pthread.h` 的回调分配／线程创建及条件变量回退锁分配路径。提交了可应用的移植补丁、精确来源契约、真实 pthread 故障注入夹具和五组原生正反验收；不把整个线程提供者标为已关闭。
- 原始源码在三种故障注入下复现缺口：回调内存分配失败后线程属性未销毁；mutex 初始化失败后继续初始化 condition，随后未销毁成功的 condition；condition 初始化失败后未销毁已成功初始化的 mutex。补丁按实际成功的初始化阶段回滚，失败不发布线程句柄，不销毁未初始化对象；成功路径仍由真实子线程释放回调并执行入口。资源计数证明缺失销毁操作，不声称所有宿主 pthread 实现都会因此泄漏堆内存。
- **53 项来源／父契约／拒绝测试、16 次编译、132 次宿主执行 PASS**。四种 stack/scope 宏组合均比较原始／修复代码，分别运行普通和 ASan/UBSan 制品；实际创建／join pthread，并使用和销毁真实 mutex。修复后的资源计数全部归零，失败输出保持不变。通过 `/usr/bin/patch` 应用整个补丁，输出摘要与固定目标一致。只对所选完整函数体加 CPython 最小状态／分配器替身；没有链接完整解释器或运行上游整套测试。
- 首次 Apple clang 17 sanitizer 在进入 main 前初始化自旋；两个对照进程采样确认该工具边界后已终止，失败收据与采样保留。使用本机已安装的 Homebrew clang 23.1.3 完成相同 sanitizer 矩阵。暂存检查又发现统一补丁的空上下文行空白问题，改为无上下文格式后保持 C 输出不变，并重新运行全部适用检查。
- 最终收据为 system 相对路径 `artifacts/cpython-thread-resources-integration/20261017T233319.041751Z/summary.json`，SHA-256 `b74d68ef70b66a7ee776f5fc24c1e370ec003adbc56bf6ec46570ea9ab6184d6`；同目录提交绑定 **1,502 个源码输入**。该数量只表示提交身份，不代表全部路径均被本批执行。公共运行时和引擎的现有语义保持不变，新补丁及工具已纳入两者输入绑定；原生／上游执行状态没有提高。
- M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**；Python 仍 **50/289** 已对应、**239** 必需行未映射。补丁尚未装入 Casxi 原生运行时；其余线程配置、native ID／TLS、join/detach、等待／时钟、取消与整组停止回收，以及完整 glibc／解释器／来源许可与测试闭包仍开放。没有新增内核行为、QEMU、Pi 5 或形式化验收；后续继续按下一项机制的直接依赖交接，不以无关生态审计阻塞实现。

## 锁等待错误与后端选择

- system 提交 `904f182fd556b2bad07b822a3a08ae59caf73c85` 已推送至 `docs/audit-closure` 并回读一致。本批补齐固定 CPython 3.14.8 条件变量回退路径的两项实际错误处置：旧锁等待遇永久错误时停止重复等待、解锁并返回失败；parking 等待仅接受零或 ETIMEDOUT，其余错误进入 fatal 路径，不能误报超时或吞掉新到令牌。有效超时与令牌发布竞争仍保留原成功语义。移植补丁按顺序接在上一批初始化清理补丁之后，完整文件应用结果已核对。
- 使用归档中所选完整等待函数体和真实 pthread mutex，原始／修复版本分别运行普通与 ASan/UBSan 制品；覆盖错误、非错误虚假唤醒、令牌／超时竞争以及真实 pthread 唤醒和超时。原始永久错误在第二次等待处被夹具截获，避免无限循环；fatal 截获后的清理属于夹具，不计为生产进程清理能力。无效对象／mutex 获取失败、完整 PyTime 算术及目标时钟不在此宿主结论内。
- 两个实际源码选择器分别编译 **80 组宏配置、160 个选择结果**：旧锁要求未设置 broken 标志且至少有 timedwait 或 clockwait，parking 则必须有 timedwait 且不读取该 broken 标志；TSan 会禁用或绕过 clockwait。普通原生配置要求可用的私有匿名 semaphore、两种 timed API 及可靠单调时钟；fallback／TSan 单调截止适配继续 AUDIT_OPEN。原生 clock 错误处置、保留原截止的重试、等待者引用排空及停止回收须独立验收。
- **55 项来源／父契约／拒绝测试、5 次编译、84 次等待执行 PASS**；引擎和公共运行时两份来源契约均为 CONTRACT_INPUTS_VERIFIED。变更文档三份、29 个链接与空白检查通过。首次原始版本编译因未使用的 fatal 截获函数触发 Werror，零例执行；只给该预期未使用函数加注解后完整重跑通过，失败收据保留。
- 最终收据为 system 相对路径 `artifacts/cpython-thread-waits-integration/20261017T234529.246451Z/summary.json`，SHA-256 `1b326837ac56d1badda04ee12e8172e2caf435f3147dbd476f673c7e84d65026`；同目录提交绑定 **1,509 个源码输入**，仅表示提交身份。原初始化补丁、标准库对应和分区、父契约既有语义逐项保留，仅新增等待交接及其输入绑定。
- M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**，Python 仍 **50/289** 已对应、**239** 必需行未映射。六组原生正反验收、补丁安装、完整上游套件与线程提供者审计仍未完成；没有新增内核行为、QEMU、Pi 5 或形式化验收。后续按下一项线程／等待／VM 功能的直接依赖交接，无关生态审计不作为其开工门。

## 线程身份与存储生命周期

- system 提交 `72365d56055df0ed4f35a06ae2896505499794a6` 已推送至 `docs/audit-closure` 并回读一致。本批对固定 CPython 3.14.8 增加显式 Casxi 原生线程 ID 分支：公共头启用导出，pthread 后端通过原生 libc gettid 读取正值 pid_t；零／负值在无符号转换前进入 fatal 路径。保留独立平台身份，补丁按初始化清理、等待修复、身份适配的顺序应用，完整输出逐一绑定；原生 libc 提供者及补丁安装仍未验收。
- 明确数值 TID、pthread 描述符／代次及 Python ident 的区别；活跃线程 ID 不重复，回收复用不授予权限，LP64 转换不得丢位。raw join/detach 恰好一次消费，失败须在消费前发生，成功 detach 可以在线程尚未结束时返回，不能用来证明栈／TLS／回调已排空。高层 Python join 的 once／退出事件沿用既有实现对应，未以 raw 包装夹具宣称其完整并发验收。
- 现代 TSS 明确初始化／发布与删除需排他，跨线程槽独立，失败保留状态，NULL destructor 不负责释放保存的对象；删除接口丢弃底层错误，合法独占删除必须成功。旧整数键 API 保留真实配置开关，超 INT_MAX 键须删除并报 ENOMEM，不兼容分支保持上游失败／空操作，空的 ReInitTLS 不证明 fork 修复。七组原生正反验收与四个精确上游测试体已绑定，完整目标执行仍 NOT_RUN。
- 核对固定 glibc 源码确认 pthread_join 是取消点；CPython 包装没有屏蔽取消。受管调用者必须排除直接 pthread_cancel，包括在 join 处交付的延迟取消；这是准入前提，不是已实现的屏蔽。完整原生取消互操作和整组停止／结算／排空协议继续开放，不能从宿主 join 成功推导。
- **55 项来源／父契约／拒绝测试、6 次编译、56 次生命周期执行、两组 Casxi-only 导出检查 PASS**。两种旧键兼容宏配置分别运行普通与 ASan/UBSan；真实 pthread 验证两个同时存活线程的身份／TSS 隔离、join 和仍运行线程的 detach。原生 gettid 数值为注入输入，仅资格化适配与拒绝分支。首次夹具编译因 gettid 替身命名冲突和原始禁用分支未用参数失败，零例执行；限定修复夹具后完整重跑通过，失败收据保留。取消前提明确后又按最终输入重验资格及两份父契约。
- 最终收据为 system 相对路径 `artifacts/cpython-thread-lifecycle-integration/20261017T235556.765912Z/summary.json`，SHA-256 `dc67bcc1e6a51835b3cb50d7f08457e5774eb67940137be59f1692407bff4708`；同目录提交绑定 **1,516 个源码输入**，仅表示身份。三份变更文档、32 个链接与空白检查通过；前两批补丁和相关来源、原标准库对应／分区及父契约既有语义保持不变。
- M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**，Python 仍 **50/289** 已对应、**239** 必需行未映射。线程名称、完整配置／栈、时钟、取消、外来线程／解释器关闭及完整提供者／来源许可闭包仍开放；本批没有新增内核行为、QEMU、Pi 5 或形式化验收。下一项实现继续按自身直接依赖核对，不等待无关生态审计。

## 线程启动配置与失败处置

- system 提交 `28415335489a2a10063884d99331a70032f19264` 已推送至 `docs/audit-closure` 并回读一致。本批对固定 CPython 3.14.8 增加第四个连续移植补丁：条件属性初始化失败后不再访问未初始化存储，时钟选择失败销毁已初始化但未发布的属性；线程的 PTHREAD_SCOPE_SYSTEM 设置失败时销毁属性并返回失败，不分配回调、不创建或发布子线程。前三批补丁与完整应用输出保持绑定。
- Casxi 配置在缺少单调条件支持时编译拒绝；运行时条件属性初始化或单调时钟选择失败进入 fatal 路径，避免此启动路径静默退回墙钟。成功属性仍由运行时持有，终结／重初始化的销毁顺序尚未解决；宿主夹具清理不能计为生产实现。
- 栈配置复用既有 glibc 契约：原生 PTHREAD_STACK_MIN 为 128 KiB，默认值按有限 RLIMIT_STACK 或 2 MiB 回退推导，线程创建的 THREAD_STACK_SIZE 保持零。C setter 的零值、非零能力开关、最小值及属性验证分开核对；无效值和提供者失败保留旧解释器值，Python 包装另有页大小下界。属性接受不证明实际 backing、TLS／递归容量或 guard 已满足。
- **56 项来源／父契约／拒绝测试、12 次可运行变体编译、204 次宿主用例 PASS**；另有两组编译准入探针，其中一个按预期拒绝缺少单调条件支持的 Casxi 配置。原始／修复代码分别覆盖 minimal、portable、native-macros 三种配置及普通／ASan/UBSan，实际使用 pthread 属性、条件变量和 create/join。宿主 setclock 结果为注入输入，不是原生单调等待计时；原生栈下界来自已绑定契约，不是生成的目标 sysroot；fatal 截获只证明请求进入该路径。
- 引擎和公共运行时两份来源契约均为 CONTRACT_INPUTS_VERIFIED。三份变更文档、36 个链接与空白检查通过。最终收据为 system 相对路径 `artifacts/cpython-thread-startup-integration/20261018T000623.561686Z/summary.json`，SHA-256 `c5f47df2772a474f11f16573dee64003bc1f7445df4c52f3324ad4be56b643da`；同目录提交绑定 **1,523 个源码输入**，仅表示身份。前三批线程补丁、栈 ABI 权威、标准库对应／分区和父契约既有语义均保留。
- 三个明确缺口继续 AUDIT_OPEN：自由线程共享 stacksize 与 Python 旧值读取／设置序列的同步；成功条件属性的运行时终结／重初始化；原始时钟调用失败与 semaphore fallback／TSan 截止适配。没有用串行夹具通过关闭这些并发、生命周期或时钟责任。
- M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**，Python 仍 **50/289** 已对应、**239** 必需行未映射。补丁安装、完整配置与提供者／来源许可闭包、上游套件和原生执行仍未验收；本批没有新增内核行为、QEMU、Pi 5 或形式化验收。下一项线程／等待／VM 实现只核对自身直接依赖，不等待无关生态审计。

## 单调等待与时钟失败边界

- system 提交 `910bce574bfcc55ef9fb8d49e1c00b6ce7399010` 已推送至 `docs/audit-closure` 并回读一致。本批增加固定 CPython 3.14.8 的第五个连续移植补丁，统一 Casxi 两套等待后端：普通配置仅在两种 timed semaphore API 均可用、无 broken 标志且非 TSan 时选择 semaphore；TSan 宏、缺失 timed API 或 broken 配置统一选择条件变量。其他平台的选择规则保持原样；实际生成配置与 TSan 拦截器未验收。
- legacy／GIL 条件截止要求既有单调属性已初始化，缺失时进入 fatal 路径。parking 条件变量自行创建临时属性、选择 CLOCK_MONOTONIC、初始化条件变量并立即销毁属性，不借用尚未解决终结顺序的运行时全局属性。Casxi 条件回退不再换算墙钟，也不选择 relative-NP 分支；真实时钟与 pthread 提供者仍须原生验收。
- 原生时钟读取须成功且非负：timed semaphore 锁在失败时返回 PY_LOCK_FAILURE，不开始等待；不能返回时钟错误的条件／parking／共享 deadline 助手进入 fatal 路径。semaphore 零等待改用 trywait，parking 只在零等待时将 EAGAIN 解释为 timeout；零等待和无限 semaphore 等待不读取时钟。条件零等待保留既有令牌检查与条件等待语义，不能从前者外推。
- legacy 非可中断重试沿用同一绝对截止；parking 将中断／虚假唤醒返回调用者，由已检查的共享 deadline 助手维护剩余时间。实际固定 PyTime 微秒乘法、加法、time_t 转换与 timespec 规范化完整函数体纳入夹具，原生剩余时间减法改为饱和运算。覆盖 INT64_MIN/MAX、负纳秒规范化、微秒和截止相加溢出及减法下溢；不运行未定义的原始下溢作为成功对照，也不宣称全部 PyTime 算术已验。
- **75 项来源／父契约／拒绝测试、12 次变体编译、594 次宿主用例 PASS**；另外两次选择器编译比较修复前后各 160 组宏配置，合计 **640 个选择结果** 通过。普通、fallback、TSan 宏三种配置各有普通和 ASan/UBSan 对照；时钟结果和实际等待均在提供者边界注入，宿主 mutex／属性存储为真实 pthread 对象。TSan 宏不是实际 TSan 执行，Darwin 属性选择替身不是单调计时；fatal 后清理归夹具。
- 四次早期失败分别暴露夹具未显式选择 POSIX semaphore、仅条件配置使用的计数器触发 Werror，以及 parking EINTR／失败墙钟的预期值错误；修正夹具与独立预期后完整重跑通过，失败收据全部保留。引擎和公共运行时父契约均为 CONTRACT_INPUTS_VERIFIED；五份变更文档、49 个链接、一个锚点与空白检查通过。
- 最终收据为 system 相对路径 `artifacts/cpython-thread-clocks-integration/20261018T001917.725508Z/summary.json`，SHA-256 `ffe7d29b6eea75e016e9bf530ca8657fd68f20d156ced34abea28def83c982b3`；同目录提交绑定 **1,530 个源码输入**，仅表示身份。前四个补丁、栈 ABI 权威、标准库对应／分区和父契约既有语义保持；将本次时钟／fallback 适配从 AUDIT_OPEN 转为有七组原生正反验收的 SPECIFIED_NOT_RUN 交接，自由线程栈同步与成功属性终结／重初始化继续开放。
- M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**，Python 仍 **50/289** 已对应、**239** 必需行未映射。补丁原生安装、时钟／等待提供者、实际 TSan、完整解释器与上游套件尚未验收；没有新增内核行为、QEMU、Pi 5 或形式化验收。下一项线程／等待／VM 实现依自身直接依赖推进，不以无关生态审计作为开工条件。

## 栈配置的原子发布

- system 提交 `01419a42fc2ee3ddb62f6325764c11ba8ab72bd2` 已推送至 `docs/audit-closure` 并回读一致。本批增加固定 CPython 3.14.8 的第六个连续移植补丁：解释器栈配置使用上游 uintptr 原子 load／exchange；C getter 和线程创建读取一次快照，C setter 与 Python 包装先验证再原子交换。Python 返回本次发布真正替换的值，避免两个并发 setter 之间的 get／set 空窗；公共 C 签名及其他平台分支保持。
- 原子交换仅发布尺寸标量，不提供解释器寿命或栈内存发布协议。私有 helper 的旧值输出只能为空或调用者私有且不别名的存储；getter／setter 仍要求附着于存活解释器，无 tstate 的创建保留平台默认。使用既有 128KiB 最小值与默认／guard／TLS 约定；属性验证不是实际 backing 分配，后续设置也不改变已创建线程的栈。
- 固定 Python 接口省略参数时重置为零并返回旧值；参数／属性失败不发布，不得回滚其他写者。返回对象分配失败发生于发布之后，保留已提交的新设置。旧值用无符号转换，避免 C 端较大有效设置被 Python 返回为负数；SIZE_MAX 用例是显式提供者替身，不证明可分配该大小。
- **79 项来源／父契约／拒绝回归、12 次变体编译、220 次宿主用例 PASS**。另外实际编译并运行两次宿主 TSan 并发测试，分别使用 native GIL／free-threaded 宏配置；普通／ASan 与 TSan 共六次并发正例，每次核对两个解释器合计 **2,048 次设置**的完整旧值→新值链，并完成 **48 次真实 pthread 子线程创建**。把实际上游 atomic load 故意改为普通读取后，TSan 以 66 退出并报告对应 load／exchange 与解释器全局存储的数据竞争，负例按预期拒绝。
- 两次早期失败分别为源码投影遗漏右边界新增的 `#endif`，以及 Darwin TSan 默认 abort 导致退出码与判据不一致；补齐投影边界并显式设置 `abort_on_error=0` 后通过，失败收据保留。随后加强私有输出前提与竞争诊断匹配，最终完整重跑通过；中间一次 PASS 留作被最终输入替代的历史收据。引擎和公共运行时父契约均 CONTRACT_INPUTS_VERIFIED；五份变更文档、54 个链接、两个锚点及空白检查通过。
- 最终收据为 system 相对路径 `artifacts/cpython-thread-stack-integration/20261018T003058.428473Z/summary.json`，SHA-256 `0baf79e15eaa8c7261f9d91ffd1dd99ff5fe723bf889c75cbc06d3bd84a8c5a0`；同目录提交绑定 **1,537 个源码输入**，仅表示身份。六份补丁完整应用后的源码哈希一致；前五份补丁、栈 ABI、标准库对应／分区及父契约既有语义保持。自由线程栈配置从 AUDIT_OPEN 转为具有七组原生正反验收的 SPECIFIED_NOT_RUN；成功条件属性终结／运行时重初始化继续 AUDIT_OPEN。
- M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**，Python 仍 **50/289** 已对应、**239** 必需行未映射。宿主 TSan 仅验证所选源码与夹具；Casxi 原子／pthread 提供者、完整解释器、目标 TSan 与上游套件均未验收。没有新增内核行为、QEMU、Pi 5 或形式化验收。下一项线程／等待／VM 功能按自身直接 ABI、寿命、并发及证明依赖推进，不要求先关闭无关生态审计。

## 条件属性的调用内寿命

- system 提交 `394e3b4cf6bed9d99f618cb6dbe9ff0b592a82ef` 已推送至 `docs/audit-closure` 并回读一致。本批增加固定 CPython 3.14.8 的第七个连续移植补丁：Casxi 启动只用临时条件属性探测单调时钟支持；每次 legacy／GIL 条件初始化独立创建、配置和销毁临时属性，不再向运行时保存属性指针。条件变量保有自身配置及调用者寿命，截止计算直接检查单调时钟，不依赖共享属性是否存在；其他平台分支不变。
- 固定源码显示，运行时 fini 删除 TSS key，却没有销毁旧条件属性；再次初始化会用初值覆盖运行时存储。完整终结路径还允许 OS 线程继续存在，因此不能凭 Python 已终结就假定共享属性访问者全部排空。本次通过移除该项长期所有权避免新增不充分的终结 hook；不修改公共 ABI，也不宣称整个解释器可以并发终结或重用。
- 属性初始化失败不使用／销毁未初始化存储；时钟选择或条件初始化失败销毁已初始化属性，并从条件创建返回提供者错误。启动探测失败进入 fatal；属性销毁失败也进入 fatal，避免返回一个资源状态含糊的普通结果。原生进程收容和资源回收须另验。parking 条件属性沿用第五个补丁的独立临时所有权。
- **93 项来源／父契约／拒绝回归、12 次变体编译、124 次宿主用例 PASS**；另外两个实际宿主 TSan 配置通过。普通／ASan 与 TSan 合计六次并发正例，每次四个工作线程创建并销毁 **1,024 个真实 pthread 条件变量**，同时运行 **64 次所选运行时生命周期**；独立重复用例也覆盖 64 次初始化／双次 fini。基线只观察一次 fini 后仍有属性，然后由夹具清理，不执行覆盖活属性的重复初始化作为成功对照。漏掉销毁、恢复共享指针依赖、缺失单调时钟配置三个反例分别拒绝。
- 夹具编译完整选中的条件、线程初始化、runtime init／fini 及外层生命周期函数；runtime 结构、身份、状态和小时钟算术是显式边界，TSS key／属性／条件／线程使用真实宿主对象。Darwin 不支持 pthread_condattr_setclock，仅记录请求并注入错误，不宣称真实单调等待。所选并发调用只覆盖条件辅助函数；完整 Py_Initialize／Py_Finalize、扩展全局状态、外来线程和上游 test_embed 套件尚未执行。
- 首次编译因夹具重复定义宿主已有的 POSIX 宏而失败，移除冗余定义后完整重跑通过，失败收据保留。引擎和公共运行时父契约均 CONTRACT_INPUTS_VERIFIED；六份文档、61 个链接、两个锚点及空白检查通过。最终收据为 system 相对路径 `artifacts/cpython-thread-conditions-integration/20261018T004100.066574Z/summary.json`，SHA-256 `986e465e6c5e085165a19bc291e6ce2b0461a99f93dfd675f8dd40ec2e55fbec`；同目录提交绑定 **1,544 个源码输入**，仅表示身份。七份补丁完整应用哈希一致，前六份补丁、栈 ABI、标准库对应／分区及父契约既有语义保持。
- 成功条件属性终结缺口转为具有八组原生正反验收的 SPECIFIED_NOT_RUN 交接；整个运行时仍须串行生命周期所有者、停止准入、回调／join 完成及旧代 Python／外来消费者排空，挂起守护线程不等于原生退出。M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**，Python 仍 **50/289** 已对应、**239** 必需行未映射。没有新增内核行为、QEMU、Pi 5 或形式化验收；后续线程／等待／VM 功能仍只以前置于该功能的 ABI、寿命、并发及证明义务为开工范围。

## 线程启动登记与引用所有权

- system 提交 `1055a9b123eac1904d587b481b9048174c87374e` 已推送至 `docs/audit-closure` 并回读一致。本批增加固定 CPython 3.14.8 的第八个连续移植补丁：先以句柄锁取得 NOT_STARTED → STARTING 的唯一启动权，再登记非守护线程；只有该次成功取得启动权的调用负责失败回滚。重复启动在接触退出链表前拒绝，原始工作线程的登记保留。登记仍在原生创建及 ready 通知之前，不引入句柄锁与 HEAD_LOCK 的嵌套持有。
- 修复 joinable wrapper 的另一条错误路径：空参数元组分配失败时释放本次持有的句柄对象引用；既有调用者引用保留，新建且未返回的包装和 raw handle 回收。此补丁修改所有应用该补丁构建的共同模块代码，公共 API 不变；没有安装原生解释器。
- **303 项回归、四次变体编译、70 次宿主用例 PASS**，另有一次实际宿主 TSan 并发运行通过。普通／ASan 与 TSan 合计三次竞争正例，每次 16 个调用者得到一个成功者、一个真实 pthread 子线程、一项完整退出登记和 15 次重复拒绝。17 个串行场景覆盖 daemon／non-daemon、STARTING／RUNNING／DONE、快速退出、分配／原生创建失败、禁止线程、终结准入及 audit 拒绝。提前登记、遗漏引用释放、遗漏失败回滚三个编译反例分别拒绝。
- 夹具编译完整选中的模块／句柄／启动／工作线程退出／包装构造函数和原始链表头；解释器状态、对象 API、锁／事件／once 与原子引用提供者是显式宿主边界。基线链表损坏和引用泄漏先观察，再由夹具显式修复／释放；没有遍历损坏链表。完整 Python join／shutdown、终结时故意保留 Python 引用的分支、GIL／自由线程完整解释器及外来线程均未验收。
- 首次完整标准库来源复验发现共享 `python_stdlib_audit.py` 的旧摘要。AST 对照确认源码索引逻辑未变，仅线程语义指纹及交接拒绝检查改变；精确刷新三个 ctypes 子记录和 provider 引用，保持原语义和拒绝规则，再通过 455 个来源成员／266 组语义的完整对应及引擎、运行时父契约检查。失败收据保留在 `artifacts/python-stdlib-audit/20261018T005538.691498Z/summary.json`；线程夹具没有失败尝试，早期 PASS 因后续交接绑定变化被最终 PASS 取代。
- 最终收据为 `artifacts/cpython-thread-admission-integration/20261018T005536.669720Z/summary.json`，SHA-256 `4dc97c7831fcdb78a0981c5c06f61383a11fb299db32eb3d0526c0af1fdc2894`；同目录提交绑定 **1,551 个源码输入**，仅表示身份。八份补丁完整应用哈希一致，前七份补丁、栈 ABI、标准库对应／分区和父契约既有语义保持；文档及空白检查通过。
- 八组原生验收交接均为 SPECIFIED_NOT_RUN。完整运行时串行生命周期、停止准入、join／回调完成与旧代消费者排空，以及原生线程／解释器提供者仍开放。M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**；Python 仍 **50/289** 已对应、**239** 必需行未映射。没有新增内核行为、QEMU、Pi 5 或形式化验收；全部生态审计仍不是每项线程／等待／VM 机制的开工条件。

## 同步错误的失败收容

- system 提交 `107074451dfcc7b79279cea1ba1dcefe7c5fa00f` 已推送至 `docs/audit-closure` 并回读一致。本批增加固定 CPython 3.14.8 的第九个连续移植补丁，限定 `__casxi__` 分支：legacy 条件锁与 parking fallback 在 mutex 准入失败后不再继续修改锁位／token；signal／unlock／sem_post 失败进入已有 fatal 路径，不返回普通成功。逻辑 acquire 已置位后解锁失败也不再伪装成普通获取失败。
- legacy 与 parking 的选中 destroy 错误在后续销毁／释放前停止；parking 改为先销毁条件变量，再销毁其 mutex，legacy 条件初始化失败的 mutex 回滚销毁也检查结果。成功 destroy 不证明没有使用者：调用者仍须独占对象寿命并排空 waiter／waker。fatal 不承诺局部回滚，禁止推测性重试、unlock 或 free；原生进程收容、兄弟停止和在途引用排空另验。
- **78 项回归、十次变体编译、159 次宿主用例 PASS**，另有两套实际宿主 TSan 并发运行通过。普通／ASan 与 TSan 合计六次并发正例，每次完成 **1,000 次真实 parking 往返握手**；两后端均覆盖 legacy 锁跨线程释放。独立 oracle 检查停止位置、操作顺序、锁位／token、存活资源及 backing 释放尝试；四个删除关键检查的编译反例分别拒绝。非 Casxi 编译变体保留基线行为。
- 夹具执行真实宿主 mutex／condition／pthread；macOS 缺少匿名 semaphore，使用 named semaphore 桥接，不能据此验收原生匿名存储。正例使用无限期等待，时钟接口及条件初始化是明确边界，不增加 deadline 验收。错误注入发生在提供者操作消费前；基线错误路径的未持锁 unlock 只记录而不实际调用，backing 释放先计数、观察后再清理，避免把宿主未定义行为当作成功对照。fatal 拦截不是原生进程回收。
- 首轮第 66 个用例因夹具把 `unlockfail` 后缀误认成 `lockfail` 而拒绝；实际源码停止在正确的解锁失败点。修正为完整后缀匹配后全量重跑通过，生产补丁未因该错误改变，失败收据保留。引擎和公共运行时父契约均 CONTRACT_INPUTS_VERIFIED；三份文档、32 个链接及空白检查通过。
- 最终收据为 `artifacts/cpython-thread-sync-integration/20261018T011119.500519Z/summary.json`，SHA-256 `d3ab7720c1b05550de12af3642a4162eeaba8d244df02f742db7d6b2d72c107e`；同目录提交绑定 **1,558 个源码输入**，仅表示身份。九份补丁完整应用哈希一致，前八份补丁、标准库语义对应／索引／分区、栈 ABI 和父契约既有语义保持。新增八组原生正反验收交接均为 SPECIFIED_NOT_RUN。
- M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**；Python 仍 **50/289** 已对应、**239** 必需行未映射。原生同步提供者与 fatal 收容、等待对象停止／排空／地址复用、受管取消／外来线程和完整配置／来源／许可／上游执行仍开放。本批没有新增内核行为、QEMU、Pi 5 或形式化验收；后续机制继续按自身直接依赖推进。

## 原生线程名称与配置上限

- system 提交 `337756f91f14e4b44d94218a3e6ec95129ceb935` 已推送至 `docs/audit-closure` 并回读一致。固定 CPython 3.14.8 的名称上限表缺少 Casxi，启用命名接口后长名称不会按原生上限截断；第十个连续移植补丁在 `configure.ac` 和随包生成的 `configure` 同时加入 Casxi 分支，选用 **15 字节名称加一个 NUL**。选中的 get／set 消费者函数保持上游源码。
- 原生接口明确采用返回错误号的 GNU 形状 `pthread_getname_np`／`pthread_setname_np`；libc 持有描述符代次并同步名称快照／更新，过短缓冲或过长输入返回 ERANGE，失效描述符按原生句柄契约返回 ESRCH。名称仅为描述元数据，不赋予身份或权限，也不要求为此新增内核原语。六组原生正反验收交接仍为 SPECIFIED_NOT_RUN；提供者实现尚未执行。
- **137 项回归、40 个配置分支用例、四次变体编译、50 次宿主 C 用例 PASS**，另有实际宿主 TSan 并发通过。普通／ASan 与 TSan 共三次并发正例，各由四个真实线程完成合计 **400 次名称写入／读取往返**。缺少上限和把 NUL 计入上限的两个编译反例均拒绝；十份补丁连续应用后的完整文件哈希一致。
- 名称测试覆盖空串、恰好上限、过长、内嵌 NUL、截断多字节序列以及编码／分配／get／set／decode 失败的资源清理。夹具使用真实 macOS pthread 命名接口及明确的单参数 setter 桥接；输入已编码为字节，对象／codec／分配器采用 C shim，不能据此宣称 Python Unicode 编解码通过。配置检查只执行两个来源的实际 case 块，未执行完整 configure、原生函数探测或 Autoconf 重新生成。首轮因宿主 Darwin 扩展声明未启用而编译失败；修正夹具后全量通过，生产补丁未变，失败收据保留。
- 最终收据为 `artifacts/cpython-thread-names-integration/20261018T012347.143913Z/summary.json`，SHA-256 `fdd4f76b2459245612fcf403593be40728694948c2259ef13cdf975f78a6e120`；同目录提交绑定 **1,565 个源码输入**，仅表示身份。两份父契约均 CONTRACT_INPUTS_VERIFIED；三份文档、36 个链接及空白检查通过。前九份补丁、Python 语义对应／索引／分区、栈 ABI 和既有父契约语义保持；生命周期记录新增名称交接，完整线程配置／来源／许可边界继续开放。
- M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**；Python 仍 **50/289** 已对应、**239** 必需行未映射。完整原生配置、名称提供者、受管取消／外来线程、停止／排空与真实解释器运行仍未验。本批没有新增内核行为、QEMU、Pi 5 或形式化验收；完整生态审计继续作为 T00 结案要求，下一项内核线程／等待／VM 机制仅以前述功能自身的直接依赖和适用证明／集成门为前置。

## 六个值与元数据模块的语义对应

- system 提交 `7901125056b91fce8601f491de28520df35c2977` 已推送至 `docs/audit-closure` 并回读一致。固定 CPython 3.14.8 的 `__future__`、`_compat_pickle`、`colorsys`、`keyword`、`this`、`token` 完成模块源码语义对应；新增 8 条语义记录、14 个函数对应、29 条上游测试对应和七组原生补充验收。已有 266 条语义记录、2,418 条测试对应及此前函数对应均保持。Python 现为 **56/289** 已对应、**233** 必需行未映射，计数不表示工作量百分比。
- 无 import 不能推出无平台依赖：明确编译器 future 标志、WindowsError 内建分支、pickle 非双射名称表／真实消费者、冻结关键词集合、token 编号／边界以及 `this` 的输出／缓存／reload／失败语义。数值算法依赖固定上游与适用测试，不新增独立算法证明。完整 compiler/parser/tokenizer、Python/C pickle、并发字典、浮点及标准流提供者仍开放。
- **318 项审计回归 PASS**；固定模块在宿主实际执行 21 项上游测试、9 组补充行为检查，4 个行为突变反例均被拒绝。实际固定 pegen／token 生成链分别逐字节重建 `keyword.py` 与 `token.py`，加载的 pegen 输入逐一绑定。另行对应的七项 CompatPickleTests 和一项 tokenize 消费者测试未在本批执行；宿主结果不代替原生解释器、C pickle 或完整编译器验收。
- 固定源码联检覆盖 483 个成员、274 条语义记录，完整 ctypes 聚合来源对应仍通过；剩余分区为 241 行（233 必需、8 外平台），其中 76 原生扩展、41 平台条件、116 平台消费者、0 PURE_VALUE。18 行仅随已映射集合更新导入依赖关系，其他行事实和词法规则保持；测试别名统计修正为 105。三份文档／21 个链接及空白检查通过，父引擎和运行时契约均 CONTRACT_INPUTS_VERIFIED，运行时绑定 217 个本地输入。
- 最终收据 `artifacts/python-value-integration/20261020T074749.274001Z/summary.json`，SHA-256 `fcf510dc787959fff10e8a95d6ba0aa0f39ad30903cf1f2b48e9cca15a0d2b8f`；同目录提交绑定 **1,568 个源码输入**，仅表示身份。十份线程移植补丁、栈 ABI、原有 `this` 补充夹具及内核／证明源码保持。预检曾捕获来源引用恢复和误改 ctypes 索引问题，均在资格检查前修正。续作回归修正了源码成员／平台导入集合的旧计数、因首行已无测试而失效的删除反例，以及把 True 与 1 判作相同的反例变更检查；改用明确有测试的 os 行和保留 JSON 类型的比较，原有验证器拒绝规则保持，三次失败日志及最终重跑通过结果保留。
- pegen `sccutils.py` 的 mypy／ActiveState 历史派生通知及 `_compat_pickle` 的 lib2to3 来源链继续 **AUDIT_OPEN**；输出可重建不关闭许可缺口。七组原生验收和完整配置／构建／目标运行仍 **NOT_RUN**。M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**，本批没有新增内核、QEMU、Pi 5 或形式化验收。后续审查明确的派生来源与未对应平台接口；线程／等待／VM 实现仍按自身直接依赖和适用证明／集成门推进。

## 值模块的派生来源与通知要求

- system 提交 `38e7dafc3aca663498e58794128cb15ddda9e8c7` 已推送至 `docs/audit-closure` 并回读一致。补齐 pegen `sccutils.py` 的 mypy／ActiveState 历史来源、两份 recipe 的原始许可，以及 `_compat_pickle` 的 lib2to3 字面映射来源；固定 15 个历史文件、7 组函数来源比较和两组字典差异。具名来源问题已明确，原 `value-generator-derived-attribution` 从 AUDIT_OPEN 转为 **SPECIFIED_NOT_RUN**，实际通知安装仍待执行。
- 七组函数比较中五组经明确的注解／文档字符串和 recipe 建议的 `yield from` 投影一致，两组真实差异逐项保留；不将 topological-sort 的输出类型、孤立点处理等改写隐藏为完全一致。mypy 修订仅为匹配的源码与许可见证，不能据此推断未记录的原始复制提交或日期。lib2to3 的 48 条字面映射原样进入最初 51 条表；当前 41 条表的删除与新增亦完整保留。这些是来源对应，不是算法证明。
- 新增三份完整 MIT 通知，保留 Jukka Lehtosalo 及贡献者、Paddy McCarthy、Mark Dickinson 的版权与许可文本。明确 generator 源码通知、兼容表来源／CPython 许可及精确发行清单三组安装义务；源码包、宿主 SDK 和设备运行时须各自回读实际安装结果。生成的 keyword/token 表没有图算法实现体，不能仅凭执行过生成器推断整个产物的许可。
- **332 项审计回归 PASS**，其中新增 14 项来源／通知检查；固定值模块再次在宿主实际执行 21 项上游测试、9 组补充行为检查，4 个反例均被拒绝，`keyword.py` 与 `token.py` 两份输出逐字节重建。固定来源、分区、完整 ctypes 聚合及父引擎／运行时契约均通过；两份变更文档的 6 个本地链接和空白检查通过。483 个 CPython 源成员、274 条语义记录、Python **56/289** 已对应及 **233** 行未映射保持，运行时本地输入增为 224。
- 最终收据 `artifacts/python-value-provenance-integration/20261020T080219.816817Z/summary.json`，SHA-256 `1408b1af85785100c15e26bd85293ac79335748b2489e4d7bef6f8dae2b3f74c`；同目录提交绑定 **1,575 个源码输入**，仅表示身份。历史 lib2to3 README 的初始猜测路径返回 404 后，读取真实目录并固定实际存在的 `__init__.py`、映射文件和根 LICENSE，没有补造来源。父审计仅改变值模块来源交接与主入口联检，已有 ctypes 原生助手、十份线程补丁、模块分区及内核／证明源码保持。
- 实际发行通知安装、原生配置／构建／运行和完整形式化验收继续 **NOT_RUN**；M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**。本批不新增内核、QEMU 或 Pi 5 验收。尚余共享解释器／平台提供者、233 行模块对应、包安装／原生扩展、Lean 及公共工具链配置等必需审计范围；线程／等待／VM 实现按各自直接依赖和适用证明／集成门推进，不等待全部审计缺口结案。

## Python 安装与卸载的恢复边界

- system 提交 `0db5cf16b4d501605146e89e07080984a731441f` 已推送至 `docs/audit-closure` 并回读一致。明确固定 pip 26.2.1 的 wheel 安装及卸载两条具名行为缺口；绑定 25 个源成员、四个核心文件的 74 个函数定义，以及三个完整单测文件和两个功能测试中的 67 个上游测试定义。十一组原生义务交接为 **SPECIFIED_NOT_RUN**；选中的上游套件本批没有执行。包安装总审计仍有七组 **AUDIT_OPEN**，原平台标签交接继续独立保留。
- 提供精确可应用的恢复补丁：独立保存 `.pth` 原始行以恢复完整字节；保留并报告失败恢复的源与操作，只重试失败项；在删除当前目标前检查恢复源存在。原始与修正源码各实际执行 16 组宿主夹具，四个撤回修正的突变均在具名断言处被拒绝，每次加载的 177 个 pip 文件逐一核对。实际文件／映射／硬链接／符号链接与错误注入有宿主证据；编排器使用真实入口及夹具需求回调，不冒称完整安装工程验收。
- 规定真实系统必须承担的边界：稳定目录权限及组件祖先检查、并发修改串行化、旧 FD／mmap／已加载扩展的后备保留、配额与短写、跨文件系统复制／删除、取消及恢复记录、持久化顺序。上游未验证所有 incoming RECORD 成员哈希，较晚拒绝可留下早先写入；元数据名称仅做规范化后的前缀检查。补丁不提供整包／多包原子性、并发隔离或断电恢复；显式 commit 仍会清理恢复源，协调层必须保护失败后的恢复所有权。
- **96 项相关回归 PASS**；最终固定来源、宿主资格、包安装父审计及引擎／运行时契约联检通过，两份文档的 10 个本地链接与空白检查通过。Python **56/289** 已对应、**233** 行未映射及原模块分区保持；原包安装 34 项测试对应、18 组 vendor 与平台标签检查保持。运行时绑定 231 个本地输入；来源身份不表示执行所有依赖。
- 最终收据 `artifacts/python-installation-integration/20261020T082715.219154Z/summary.json`，SHA-256 `ce96e4f339cdaf7dbd8a73cb1567adff2464567b1b1510370724585e0df26946`；同目录提交绑定 **1,582 个源码输入**。保留父引擎测试旧输入数 5 与新集合 12 不符的失败日志，修正期望数后原缺失／变更／链接拒绝断言仍在。首次暂存空白检查捕获补丁四行仅含空格的上下文，规范化后补丁仍产生相同源码摘要，96 项回归与宿主／父契约全部重验。原始失败和此前收据保留，没有放宽检查规则。
- 共享提供者及来源／通知、选中测试运行器／夹具、认证／代理／构建环境及其余包流水线语义继续 **AUDIT_OPEN**；十一组原生安装义务、原生配置／构建／执行与完整形式化验收仍 **NOT_RUN**。内核／证明源码保持，本批没有新增 QEMU、Pi 5 或内核行为验收。M07/T00、M14/T00 仍为 **IN PROGRESS / QUALIFIED**；线程／等待／VM 实现依各自直接依赖和适用证明／集成门推进，不等待整个 T00 结案。

## Python 认证与构建环境的语义交接

- system 提交 `775d22e7b1ce0a9dd2eed0fd0dacacffb4449ebe` 已推送至 `docs/audit-closure` 并回读一致。将已有 `semantic-coverage` 缺口交接为 **SPECIFIED_NOT_RUN**：上一批 wheel／卸载语义与本批认证、构建安装器／环境、约束和哈希行为均已明确，保留精确源码、适用测试及原生正反义务。包安装独立 **AUDIT_OPEN 从七组降为六组**；这是具名语义缺口交接，不是完整包生态或目标实现验收。
- 本批固定 26 个源成员与两个实际 vendored Requests 成员，绑定核心文件及选中调用者的 95 个函数定义、四个完整测试文件的 41 个测试定义和十五组原生义务。源码对应保留参数化、夹具与生成脚本中的断言；41 个上游测试定义本批没有作为上游套件执行。子进程／进程内两种安装器及 virtual／venv／off 模式保持，进程内加 venv 的上游部分支持限制没有提升为等价或已验收。
- 实际复现并修正构建上下文启动错误：日志或进度上下文在 `as stream` 赋值前失败时，原始代码以 UnboundLocalError 遮蔽原因；补丁提前初始化流，保留原始异常并恢复嵌套计数。固定原始／修正源码各通过 18 组宿主夹具，四个突变分别验证错误原因、no-input 提供者门、构建依赖哈希边界和环境恢复。每次加载的 255 个 pip 文件逐一绑定；凭据、传输、安装器和元数据使用明确的模拟提供者，virtual／venv 目录创建与环境恢复实际在宿主执行。
- **85 项相关回归 PASS**，包安装及引擎／运行时父契约联检通过；两份文档／14 个本地链接和空白检查通过。上一批卸载恢复补丁与本批补丁共同应用后，两套真实模块宿主夹具分别再次通过 16、18 组，源码结果与各补丁摘要一致。原 34 项包安装测试对应、18 组 vendor、原生标签和 Python **56/289** 已对应／**233** 行未映射保持；运行时本地输入增为 238。
- 最终收据 `artifacts/python-pipeline-integration/20261020T085205.301614Z/summary.json`，SHA-256 `eeb420efc35e8e15c5256bacefc97351cde9b157228af0cf5f5e40b233e49160`；同目录提交绑定 **1,589 个源码输入**，仅表示身份。明确 netloc 缓存及最长共同路径选择不构成完整来源权限，no-input 仍允许显式 keyring 提供者，虚拟隔离的 `.pth` 与环境／工具 PATH 不构成系统沙箱，进程内构建依赖不继承顶层哈希校验，子进程输出／截止／停止回收须由原生服务承担。源码修正不提供原生取消、整包回滚或安全隔离。
- 六组独立审计继续开放：vendor 测试适配、选中运行器／夹具依赖、复制／生成材料来源、原生信任与可选提供者、构建后端／工具链、发行归属；新增识别的 keyring PATH 辅助代码复制自 shutil 的精确历史来源保留在原来源缺口中，没有补造归属。十五组原生义务、真实配置／构建／运行及完整形式化验收仍 **NOT_RUN**。M07/T00、M14/T00 仍为 **IN PROGRESS / QUALIFIED**；本批内核／证明源码保持，线程／等待／VM 实现继续按直接依赖和适用证明／集成门推进。

## Python 复制代码与生成数据来源

- system 提交 `3a4ddbd06a651f980d6631c8fdc4ab794c21e2df` 已推送至 `docs/audit-closure` 并回读一致。新增复制代码／生成数据来源契约及可复现检查器，把六项具体来源问题中的五项建立为明确的源码对应；**copied-data-provenance 仍为 AUDIT_OPEN，包安装仍保留六组独立开放审计**。尚未固定的来源是 certifi 在线生成服务的部署版本、精确 Mozilla certdata 快照及它们到选定 PEM 的重建。
- jaraco.text 3.7.0 经 setuptools 65.6.3 到 pip 引入提交的五个函数完成十五次 AST 对应，只归一化一处明确的文档拼写修正，完整内联 MIT 通知一致。keyring PATH 辅助函数与 pip 引入提交一致，其选择 PATH 的两个语句与 CPython 3.11.1 的 shutil.which 片段一致；该 CPython 版本是源码／许可见证，未冒充上游没有记录的精确复制修订。
- SPDX 3.27.0 的 **699 个 license／79 个 exception** 元数据全部重建对应；没有执行生成器的在线 HTTP 提供者，也没有据此批准发行许可。IDNA 从 **10 个 Unicode 17.0.0 原始输入**实际离线运行未修改生成器，主表逐字节一致、映射表完整 AST 一致，差别仅为格式化。生成的测试文件未作为上游套件执行。Pygments 从 Unicode 11.0.0 的两个输入独立重建 **32 张表、1,114,112 个码点**，不使用检查宿主的 Unicode 版本，也未声称识别其原始生成宿主。五个生成成员均与 wheel 原样一致。
- **92 项相关回归 PASS**，包安装、引擎和运行时父契约检查通过；2 份文档／14 个本地链接及空白检查通过。固定 7 个已有归档、22 个所选成员和 27 个外部输入；完整 Unicode 通知及本地重建算法所适用的 Pygments BSD 通知均保留并校验。运行时本地输入增为 244，原 34 项包安装测试对应、18 组 vendor、两份 pip 修复补丁、原生 CA 契约和 Python **56/289** 已对应／**233** 行未映射保持。最初检查器夹具中的变量名及生成测试文件名错误已按真实源码修正，最终成绩不使用失败结果。
- 最终收据 `artifacts/python-packaging-origins-integration/20261020T091243Z/summary.json`，SHA-256 `c8b872c2910e3c86332baaa26ead5290d5718830c41db1d061579bb411b3085c`；提交绑定 **1,595 个源码输入**，仅表示身份。certifi 的 Git／sdist／wheel PEM 一致，但固定 Makefile 调用未固定版本的 mkcert.org 服务；当前服务输出或邻近日期的 Mozilla 数据不能补造历史身份。实际通知安装、SPDX 等发行处置、提供者／后端／测试适配、完整配置与真实目标执行仍开放。M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**；本批没有内核／证明源码修改或新增原生、形式化验收。全量审计仍为 T00 收尾条件，线程／等待／VM 实现按直接依赖及适用证明／集成门推进。

## Certifi 固定源码离线重建

- system 提交 `c6de15ed8d8ab91e8853c6fa8b5cd0135301114c` 已推送至 `docs/audit-closure` 并回读一致。本批实现选定 certifi PEM 的固定源码离线重建，关闭“没有可复现重建路径”这一具体缺口；**历史服务部署及原始 Mozilla 输入关联仍未证实，copied-data-provenance 保持 AUDIT_OPEN，包安装六组审计仍开放**。重建结果不能反推服务当时实际运行了哪份源码。
- 固定 mkcert `90d0d3395d94391b365bf6a3a3bfa444be5cc4b8` 的全部 11 个普通文件，以及 Firefox beta `4acf6f0d6ccb0f7008080e0d91b15258c4c6686c` 的 certdata／COPYING。实际生成器使用 beta；网站及解析器注释里的旧 Mozilla-central 地址不代替代码事实。显式时间 `2026-06-17T00:00:00Z` 下，运行原解析／证书转换／写出逻辑和 certifi 原始 ASCII 转义脚本，得到 **118 张证书、234,354 字节**；整份 PEM 与固定 Git／sdist／wheel 的选定发行包逐字节一致，SHA-256 `bbc7e9c01d7551bb8a159b5dedd989b8ee3ce105aff522b68eb1b01bf854cab0`。
- 可复现入口仅增加显式时间参数，保留 `distrust + 398 days` 的严格 After 判断。默认包装函数由逐证书读钟变为每次调用读钟，因此仅验收显式时间重建，不宣称与历史服务在任意调度下等价。未改动源码的壁钟输出另有带时间观察，本轮也匹配发行包，但不充当未来确定性判据。构建使用隔离的 Go 1.27.1 darwin/arm64、禁用 cgo／模块网络；原始及附加测试的依赖捕获与最终回读绑定 **1,284 个 Go 源码／工具输入**。没有启动 HTTP 服务、读取宿主信任库或安装根证书。
- **97 项相关回归 PASS**，原始 **6 项**上游测试及加入三项用例后的 **9 项**测试通过；信任类型、证书关联和截止边界三个已编译执行的语义反例均在指定断言失败。包安装／引擎／运行时三个父契约通过，2 份文档／17 个本地链接、Go 格式及空白检查通过。初次暂存区检查发现补丁上下文空白，改成无上下文差异格式后重新完成全部适用检查；应用后的源码摘要保持相同。原有 7 个归档、22 个成员及五项来源关系保持，外部输入增为 30；运行时本地输入 248，引擎包安装输入 29。原 34 项包安装测试对应、18 组 vendor、两份 pip 修复补丁、原生 CA 契约与 Python **56/289** 已对应／**233** 行未映射保持。
- 最终收据 `artifacts/ca-origin-integration/20261020T094135Z/summary.json`，SHA-256 `ae08b7239f61d412e996d214d0f4da9608e04bb12a3a99f94788c1f0c5a136f6`，提交绑定 **1,599 个源码输入**。mkcert／Mozilla／certifi 来源通知均固定保留，实际发行材料安装、信任策略与 TLS 目标执行未验。历史服务身份不能用同输出猜测补齐；其余提供者／后端／测试适配、完整配置及真实目标执行仍开放。M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**；本批没有内核／证明源码修改或新增原生、形式化验收。全量审计仍为 T00 收尾条件，线程／等待／VM 实现按直接依赖及适用证明／集成门推进。

## Python 固定核心测试运行器

- system 提交 `a9420be7f37625cf780f13b394c1098bf2adcbf0` 已推送至 `docs/audit-closure` 并回读一致。本批固定 34 项选定 pip/vendor 测试共同使用的 pytest 核心图，并实现实际执行约束，补齐核心工具身份和防止空跑通过的检查。**完整测试夹具／插件闭包、vendor 适配和六组包安装审计仍为 AUDIT_OPEN**；没有把核心图固定等同于全部测试依赖结案。
- 精确固定 pytest 9.1.1、iniconfig 2.3.0、packaging 26.2、pluggy 1.6.0、Pygments 2.20.0 的官方发布元数据、sdist 与纯 Python wheel。检查 RECORD 全成员、来源对应、版本约束及 8 份通知；**452 个 Python 成员中 451 个与源码逐字节一致**，唯一生成文件 `iniconfig/_version.py` 单独绑定，源构建及历史 wheel 构建身份未验。实际元数据在 CPython 3.14.8 的 macOS／Casxi 无 extras 配置下导出同一四条核心边；Windows／旧 Python／开发组排除不扩大选定验收根。pytest 复制代码来源、生成过程、完整发行通知仍开放。
- 运行器从固定 wheel 以 `-I -S -B` 启动，清除环境中的 pytest 配置，禁用自动插件发现与缓存，固定配置／根目录／显式插件来源。核对完整参数展开后的节点集合、setup/call/teardown、模块确切路径与摘要、源码及策略前后摘要、必要断言行实际执行。策略本身的完整性仍需审阅；该工具不提供恶意代码沙箱，不把已导入模块当成正确使用证明，也不覆盖子线程中的全部断言。
- **98 项相关回归 PASS**；实际固定 pytest 执行 **2 个正向参数用例、11 类拒绝场景**，覆盖漏选、skip、xfail／XPASS、断言失败、错误模块、提前返回、源码变更、未绑定插件、取消选择和 teardown 失败。错误模块与提前返回的用例虽被 pytest 自身报告通过，守卫仍按指定语义拒绝。另执行 **2 个原始 Certifi 测试体**，仅把模块导入改为 `pip._vendor.certifi`，函数体逐字节保持，完整 pip wheel、四个实际模块来源及必要断言行均核对；**其余 32 个选定测试和完整 34 项套件未运行，原生执行未验**。资格工具早期的内置插件识别、拒绝原因记录及字节类型问题已修复，失败产物保留，最终收据仅引用重验成功结果。
- Pygments 的 SQL lexer 与 terminal formatters 均被 pip 移除，不能导入宿主完整包来冒充内置覆盖；Rich 原 demo 依赖已移除的 Markdown，broken-pipe 用例会提前返回，须采用保留 Console 路径并要求退出状态断言。tomli 分支、distro 平台守卫，以及 requests／truststore／pip 的服务、构建与子进程夹具仍须明确适配。原 truststore 的系统信任安装／卸载夹具未执行。
- 最终收据 `artifacts/python-test-runner-integration/20261020T100223Z/summary.json`，SHA-256 `e4ca08b120148ae802c7cba9e536192f0699838d4983ceca09747aa428b38d41`，提交绑定 **1,606 个源码输入**。核心审计、包安装／引擎／运行时三个父契约、2 份文档／17 个本地链接及空白检查通过；运行时本地输入 255，引擎包安装输入 36。原 34 项测试对应、18 组 vendor、两份安装修复补丁、来源重建、原生 CA、后端契约及 Python **56/289** 已对应／**233** 行未映射保持。M07/T00、M14/T00 仍为 **IN PROGRESS / QUALIFIED**；没有内核／证明源码修改或新增原生、形式化验收。全量审计是 T00 收尾条件；线程／等待／VM 实现继续按自身直接依赖和适用证明／集成门推进。

## Python 内置 vendor 选定测试

- system 提交 `ab47c8c55a8875d80ef14b1ff083d8c1d92b7c4c` 已推送至 `docs/audit-closure` 并回读一致。本批将已有内置代码宿主执行证据从 2 个 Certifi 测试体扩展至 **15 个原选定测试体、18 个展开用例**，覆盖 12 组 vendor 进程；原 34 个必需根保留，**其余 19 个根、完整测试依赖和六组包安装审计仍开放**。
- 固定 17 份测试／夹具投影及 8 份完整上下文来源，逐字节保留每个选定函数和装饰器，命名空间改写仅在明确的导入处进行。保留 Rich 自动颜色清理、urllib3 集成选择及 HTTP/2 缓存清理、setuptools 普通／集成选择和 xdist 自动夹具；未请求的服务器／构建／虚拟环境夹具不额外成为验收根。IDNA 的函数内导入通过明确别名绑定至内置 codec；tomli alias 固定内置纯 Python 分支，MessagePack 核对 fallback，setuptools 实际使用内置 packaging。原上游全局选项同名冲突由独立进程解决，未删改原选项语义。
- **100 项相关回归 PASS**；18 个正向用例全部完成 setup/call/teardown，原始 assert、unittest／mock 断言和异常上下文行实际执行，模块路径与摘要均核对。另有 **13 类实际语义反例**：接受旧缓存、忽略数组限额、错误平台标签、接受越界后端路径、漏报 IDNA 错误、遗漏默认 CA 调用、错误解决冲突、版本成员判断错误、证书资源缺失、遗漏 Console 输出和接受非法 TOML。反例仅修改独立产物中的包行为，并主动绑定修改后的摘要；它们均在指定测试调用及预期诊断失败，不能靠源摘要拒绝、setup 或 teardown 失败冒充检出。
- 来源审计及包安装／引擎／运行时三个父契约通过，2 份文档／15 个本地链接和空白检查通过。最终收据 `artifacts/python-vendor-tests-integration/20261020T101737Z/summary.json`，SHA-256 `66e1fe912cd78df268ff2f1187f4c7051a8561289ef3ba11dac9b2392e1d3b95`，提交绑定 **1,612 个源码输入**；运行时本地输入 261，引擎包安装输入 42。原核心运行器、来源重建、安装／流水线补丁、后端与原生 CA 契约保持，18 组 vendor 及 Python **56/289** 已对应／**233** 行未映射保持。
- 剩余根包含 pip 安装／构建／服务器、distlib 支持、distro Linux 配置、platformdirs mock 插件、requests／truststore 服务、Pygments 已移除格式化器／lexer，以及 Rich broken-pipe 子进程路径。TLS mock 路由不等于证书链验收，后端路径测试仍保留上游宽泛 Exception，IDNA 一秒阈值未改动但宿主通过不代表目标性能，证书存在／PEM 标记不代表信任策略。发行通知安装、完整配置／依赖及原生 PAL／执行仍未验。M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**；本批无内核／证明源码变更或新增形式化验收。内核线程／等待／VM 实现继续按直接依赖与适用证明／集成门推进。

## Python pip 单元夹具与固定插件

- system 提交 `ef5e79d21c67e7dee735eef2f47372c6709aaf21` 已推送至 `docs/audit-closure` 并回读一致。本批新增 **8 个 pip 单元根、distlib 与 platformdirs 各 1 个根**；原 34 根保留，已有宿主执行扩展到 **25 个原测试体／36 个展开用例**，其余 **9 个根** 继续开放。
- 固定 33 份 Python 投影、31 份完整上下文、67 个额外夹具／辅助函数定义和 pip 完整 262 文件／7,339,015 字节数据树。保留原测试与装饰器、pip 的 collection／sharding hooks、resolver／HOME／XDG／临时目录自动夹具、keyring 清理、真实 ZIP／wheel helper、distlib setup／teardown 和 platformdirs reload。原 pip 七项 addopts、warning filter、markers 与 xfail_strict 均绑定；临时文件进入独立产物目录。数据成员没有扩大成新测试根。
- pytest-subket **0.8.1** 与 pytest-mock **3.15.1** 的官方元数据、sdist／wheel、全部 **21 个 wheel 成员／7 个 Python 来源对应**及 RECORD 已核验；显式加载真实入口，保持禁止自动插件加载和原五包核心。补明 subket 未声明的 pytest 依赖。其 `.pth` 缺少 sdist 对应输入，当前 `-I -S` 不执行；子进程网络保护、完整复制来源、生成器与历史构建、发行通知仍未验收。
- **123 项针对性回归 PASS**；15 个独立组中的 36 个正向用例完成所有阶段和原断言行，**23 类实际包语义反例**均在预期调用中失败，setup／teardown 通过，不能以摘要或模块错误冒充检出。新增反例覆盖认证、缓存、回滚、hash、重复 wheel metadata、目录创建及三项路径拒绝诊断；路径保护始终保留。核心运行器另经 **11 个实际拒绝反例和 2 个 Certifi 原测试体**复验。首次 platformdirs 守卫要求未加载版本模块而拒绝的记录保留；最终只绑定实际加载模块，完整 wheel 仍逐文件绑定。
- 来源审计、包安装／引擎／运行时父契约、文档链接与空白检查通过。收据 `artifacts/python-unit-plugins-integration/20261023T000609Z/summary.json`，SHA-256 `13f0c1f7766226a03eb38288c6729285ae5e6f538fec20d7aa3e8a104ba180a9`，绑定 **1,612 个源码输入**。18 组 vendor、六组 AUDIT_OPEN、Python **56/289** 已对应／**233** 行未映射、运行时 261 与引擎包安装 42 输入保持。
- 剩余九根为 pip 自签 TLS 与三个功能性构建／解析／卸载根、distro、requests、truststore、Pygments formatter 和 Rich broken-pipe。原 rollback 断言不检查恢复后 symlink 身份，distlib 不重读 known-good 文件；socket wrapper 不构成网络沙箱。本批无内核／证明源码变更，无新增原生运行或形式化验收；M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**。内核实现继续按直接依赖及适用证明／集成门推进。

## Python 命令错误与真实 TLS 夹具

- system 提交 `bd5112b4c07d96b0c96c6e49f647caa21eac1d53` 已推送至 `docs/audit-closure` 并回读一致。本批补齐 distro 命令错误与 Requests HTTPS 降级两个原选定根的限定宿主执行；原 34 根保持，已有 **27 个原测试体／42 个展开用例、17 个独立组**，其余 **7 个根** 继续开放。
- 固定 **36 份 Python 投影、44 份完整上下文、75 个额外夹具／辅助函数定义**和 **270 个数据文件／7,345,364 字节**；原 33 份投影与 67 个额外定义保持逐字节一致。distro 保留原装饰器、平台判定和断言，通过局部 Linux 夹具配置在 macOS 宿主实际执行原五条 shell 命令；可执行权限、`/bin/bash` 身份和退出状态均绑定。126／130／255 是夹具显式退出码，不授予原生权限错误、信号或 Casxi 进程能力验收。
- Requests 保留原测试体、URL 包装及代理环境清理，显式采用标准库 HTTP／TLS 服务器和固定私有 CA、叶证书／密钥；使用回环地址及动态端口、独立 HOME 和不存在的 NETRC，不修改宿主信任。实际 TLS 握手、HTTPS 认证头存在、302 后 HTTP 认证头移除均有服务器观察，两条已接受连接、两个监听器和线程均已关闭。该结果不代表原 pytest-httpbin／HTTPBin、证书生成器或原生 TLS 提供者已经执行，也不把 CA 签发叶证书称为自签叶证书。
- **129 项针对性回归 PASS**；42 个正向用例完成全部阶段及原断言行，**25 类包语义反例**在预期调用中失败且 setup／teardown 通过。新增反例检出 distro 错误结果和重定向认证头保留；TLS 反例仍执行真实双连接并完成清理，不能以源摘要／模块错误冒充行为检出。核心运行器另经 **11 个实际拒绝反例及 2 个 Certifi 原测试体**复验。两次早期失败均保留：首次遗漏三份 helper 的父输入登记，补齐后又发现引擎回归仍断言旧 42 输入。登记与旧断言均修正为实际 45 输入，本记录仅绑定最终通过收据。
- 来源、包安装／引擎／运行时父契约、文档链接和空白检查通过；收据 `artifacts/python-command-tls-integration/20261023T002202Z/summary.json`，SHA-256 `8a5b8fbffc3c8d2f593d3ad1de3631fe304ba20a4449f0a3a409e9f79346fca2`，绑定 **1,615 个源码输入**及本批 17 文件范围。运行时本地输入 **264**、引擎包安装输入 **45**；18 组 vendor、六组 AUDIT_OPEN、Python **56/289** 已对应／**233** 行未映射保持。原五包核心与两个固定插件保持，无新增上游插件验收。
- 另固定 **32 条来源锚点**，并为剩余七根记录具体边界：pip 真正自签 localhost 叶证书／服务器／加密依赖，以及构建隔离、冲突解析、缺少 RECORD 卸载的真实环境与子进程；truststore 系统信任夹具和 Darwin 锚点；Pygments 已移除 formatter 的产品实现选择及外部包回退拒绝；Rich 已移除 Markdown 的 demo 依赖和真实 broken-pipe 子进程归因。仍需完整夹具／命令闭包、复制来源、发行通知及原生提供者验收。本批无内核／证明源码变化或新增原生、形式化验收；M07/T00、M14/T00 保持 **IN PROGRESS / QUALIFIED**，内核实现继续按直接依赖及适用证明／集成门推进。

## 剩余范围

M07/T00、M14/T00 均未关闭。Rust libc ABI 方法的最低 323 名称对应已固定；独立导出／字段／类型闭包、真实配置采集及直接链接真实库的声明投影工具已通过宿主资格，bootstrap／extra_traits 的具体源码适配已规定，检查器／模板来源归属已规定，最小集合已有七组可执行合法值补充验收，七组共享声明／原生适配及目标 JSON 查询已明确，最低十一种记录的 50 个叶字段及正反验收定义已明确，声明片段通过目标架构编译资格；继续补齐实际原生上下文、原生 Rust 字段／内部探针及额外导出／特例的完整补充映射。errno、ioctl、文件时间戳及栈／TLS 四类最低原生定义契约均已规定，实际实现／目标运行仍未验。58 行通用头与全部替换 ABI 已有明确处置。详细调度契约亦已规定，含十一组待执行原生验收。glibc ABI 常量、16 项有限配置与九组原生验收已规定，平台数据选择、匹配目标 locale 生成器与固定 2026e 时区配方已规定；macOS 宿主数据生成资格通过，完整目标生成／安装及语义验收仍开放。M07 还须收敛其余完整配置／bootstrap／来源与许可、系统环境和接口测试对应。M14 已对应 56/289 个必需模块，233 行仍未映射；剩余分区的 41 个平台条件模块须逐分支处置，76 个原生扩展行及 116 个平台消费者的完整语义／依赖闭包仍需对照已有审查逐项补齐，不能把这些总行数理解为全部未经审查。六个值／元数据模块已有完整模块语义、选中测试及七组原生验收对应；历史派生来源与三份完整通知已明确，实际发行通知安装、完整共享解释器／消费者和真实目标执行仍开放。locale／_locale 的 ABI 哨兵、类别快照与排序缓冲适配已规定，完整原生数据、历史派生材料许可及共享提供者仍开放。日历／时间解析的缓存重入与 locale 快照适配已规定，datetime／locale／regex 和 CLI／测试提供者仍开放。共享时间换算与截止语义已规定，原生时钟／CPU／时区环境提供者与消费者闭包仍开放。libffi 原生回调映射、发布与排空回收契约、BTI 模板适配、全部 48 个公共导出的十族接口／调用 ABI 定义和 raw 适配已规定；选中 DejaGnu／Expect／Tcl／zlib 运行器身份、脚本加载、20 个测试体的 160 行矩阵与原生传输交接亦已规定。精确原生 configure／Libtool／源码选择补丁和生成输入归属已规定；自有后端／board 尚未实现，实际原生产物与执行未验。两族派生宏来源与通知要求已规定；ctypes 十个 Python 文件的语义与选中测试已对应，原生库名补丁已规定并通过宿主资格；完整 _ctypes C 消费者语义、入口／宏／生成包装、配置和测试对应已由整体契约合并核验，原生适配及共享宿主工具来源闭包仍开放。ctypes 初始化空间及加载拒绝／结果分配失败的清理补丁已规定并通过宿主 C API 资格，选中的调用／回调转换、配置快照、错误、资源寿命与解释器归属已有十一组具体适配和正反验收定义；选中存储／引用／缓冲区已有八组具体适配及正反验收，继承元数据失败清理补丁已通过宿主资格；类型工厂／布局发布／标量与复数转换／数组指针操作／模块生命周期九组适配与正反验收亦已规定，完整存储真值补丁通过宿主 ASan／UBSan 资格；调用／存储／类型与全部模块入口、宏／生成包装、六配置及完整测试包已合并对应，共享解释器／loader 提供者、库发现及真实 loader 回滚仍开放。mmap 的完整模块与 63 项上游测试已有对应，12 组原生验收及描述符捕获／回入检查／别名复制／零长度读取适配已规定，宿主反例不代替原生修复与 VM 提供者验收。线程创建属性与回退锁初始化的两类失败清理已有固定源码补丁并通过宿主 pthread／ASan／UBSan 资格，等待永久错误重试与异常误报的修复已有连续可应用补丁并通过宿主对照；两套后端选择和普通单调时钟要求已明确。Casxi 原生线程 ID 导出与有效值拒绝已有可应用补丁，TSS／旧 TLS／身份复用和 raw join/detach 七组交接已规定并通过宿主资格；pthread_join 的取消点与受管调用者前提已明确。线程启动的条件属性初始化／时钟失败和 system scope 失败已有可应用修复，单调条件编译准入与栈配置失败保留旧值已通过宿主资格；自由线程栈配置已有第六个原子发布补丁及七组原生验收交接，宿主实际 TSan 已验所选源码；成功条件属性已有第七个调用内所有权补丁及八组原生验收交接；线程启动登记、失败回滚与元组分配失败引用清理已有第八个补丁及八组原生验收交接，所选源码宿主竞争与 TSan 已验；整个运行时的串行初始化、旧代消费者排空与重用仍需独立验收。单调等待后端选择、原始时钟错误处置与饱和 deadline 助手已有第五个可应用补丁及七组原生验收交接；宿主注入边界已通过，实际时钟／等待提供者和目标 TSan 仍未验。选中 legacy／parking 的 mutex、wake 与 destroy 错误已有第九个原生失败收容补丁及八组交接，宿主顺序／资源观察与两后端 TSan 已验；原生 fatal 收容及 waiter／waker 排空仍未验。线程名已形成第十个配置补丁，两个配置来源统一 15 字节上限，名称 ABI／错误／字节截断及六组原生验收已交接；宿主实际名称与 TSan 已验，真实 Unicode codec、完整 configure 和原生描述符提供者仍未验。完整线程提供者配置、取消互操作／停止／外来线程及原生生命周期仍开放。pip 安装／卸载语义与十一组原生义务已对应，三处恢复修正通过宿主资格；稳定路径权限、取消／持久化恢复、旧映射及 loader 回收的原生执行仍未验，认证／构建环境、两种安装器、约束／哈希及进程错误边界已对应十五组原生义务，日志上下文错误保留补丁通过宿主与两补丁组合资格，原 semantic-coverage 已交接为 SPECIFIED_NOT_RUN。jaraco／shutil 复制函数及 SPDX／IDNA／Pygments 生成数据五项来源关系已对应，IDNA 实际离线重建及其余独立比较通过；certifi 已有固定 mkcert／Firefox beta 源码、显式时间与原始 ASCII 转义脚本的离线重建，118 张证书及整份 PEM 逐字节一致；历史服务部署及原始 Mozilla 输入关联仍未证实，实际发行通知／许可处置另验。pytest 核心五包与两个固定插件已有来源及执行绑定；27 个原选定测试体、42 个展开用例保留原函数／装饰器和适用夹具，25 类实际包语义错误由原断言检出。distro Linux 命令夹具和 Requests 私有 CA／真实 TLS 重定向已有明确适配的宿主证据，不能替代原生平台或上游服务器套件。剩余 7 个根、完整 34 项测试的插件／夹具／命令闭包、复制来源和其他 vendor 适配仍开放，不能以宿主结果代替完整套件或原生验收。包安装的共享提供者／信任、运行器／夹具、vendor 适配、后端工具链、尚余 CA 生成来源及发行归属六组审计仍开放。数据／信任输入、Lean 原生提供者及测试依赖也仍开放。

后续目标构建和执行继续为 NOT_RUN。未来执行义务不能承接尚未确定的接口、依赖或许可证；上述六十四批均未授予整个 T00、完整形式化或原生生态验收。

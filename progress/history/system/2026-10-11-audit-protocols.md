# 接口清单、并发协议与后续实施顺序

日期：2026-10-11（America/Los_Angeles）。续作基线为 system `9b4236bdcd33a931ae031d7abdb756ed6a8f87b4`、build `7db634c60e6680e9d5a8f943bd21740a5eb7ef47`。用户要求推进审计、E03、原生运行时和多核，真实应用接入后完成 E05/E06，并授权自行安排 Pi 5 测试。本记录是中间检查点，尚未完成全部目标；执行状态以 [项目页](../../archive/system.md) 为准。

## 依赖和接口清单

新增 system `docs/runtime-catalog-lock.json` 固定 19 个源包或 POSIX 索引的压缩字节、大小、来源和版本；已有 12 组参考之外补 Rust、CPython、MicroPython、Lean 和三个 Issue 8 索引。构建器把归档作为数据读取，不执行上游构建脚本或解出链接。

清单含 163,349 条原始接口记录：4,501 个带版本的 glibc AArch64 导出、393 条全 ABI Linux 共同 syscall 表、156,971 条含历史版本/平台上下文的 Go API，以及 POSIX 的 1,243 个函数/数据名、86 个头文件和 155 个工具。这些不是去重后的 Casxi 支持接口；Linux 还需按 arm64 配置筛选，Go 还需处理 release contexts、别名和例外。107,991 条测试源码/夹具记录不是已注册或已执行用例数量。

9,650 个词法测试关联只记 LEXICAL_CANDIDATE，153,699 条仍 UNMAPPED。Go 的 API 声明另关联 `cmd/api::TestCheck`；核对安装目录中 51 个 API/检查器源文件与固定官方源包一致后，真实主机 `TestCheck` 通过。它只证明上游声明检查运行，不证明 Go 在 Casxi 的运行时行为。

Qt 的非标准 JSON 保留原始哈希与解析警告；`src/dbus/qt_attribution.json` 重复 `Version` 身份字段仍明确为审查缺口。初次严格解析失败的 `artifacts/runtime-catalog/20261011T221400.557982Z/failure.json` 保留。传递构建/许可证闭包、完整语义测试关系、实际 target/补丁和 sysroot 配方仍开放，M07/T00、M14/T00 与 E07 不结案。

## 并发所有权与协议实现

unsafe/汇编/链接布局清单覆盖 119 个文件、569 处源码位置，与逐文件 SHA-256 绑定。它补充原有 109 项静态清单，逐类列出每核/线程/进程/设备所有权与迁移义务；全部并行准入为 DENIED。词法扫描不覆盖宏展开、动态别名或弱内存证明，不能代替逐项语义迁移审查。

`src/smp/` 实现唯一执行 claim、预留后结算的严格父预算总账，以及停止→失效→引用/设备排空→回收的状态协议。取消保留未确认执行；迁移/同步转借保留原预算源，陈旧或重复结算失败，超支全额记债；回收目标集冻结后不会因掉核/超时缩小。实际适配器仍须在一个事务中协调所有祖先账本、上下文、调度和原生权限。

8 项主机测试覆盖上述协议，含四核停止顺序与失效确认顺序的 24×24=576 对排列。没有启动第二颗 CPU、执行跨核 TLBI、迁移实际线程或回收真实并发页。M08/T00/T01–T04、E01/E02/E04 的硬件/弱内存门保持开放。

## 验证和提交

本地 system 提交：`f29f5dbd6caec4f1e7b9abb6b6ef5cb364c9b883`（接口与依赖输入清单）、`662b65a7ece59c79587505b0560fc85dc7842f2c`（执行、预算和确认回收协议）。

- 软件收据：`artifacts/audit-protocol-validation/20261011T223706.765941Z/summary.json`，SHA-256 `a78e8f5afcfd92b6da99e6886facf327c24409215d74211546fa43ec6a395d27`；12 项命令全部 PASS。
- 844 项 Rust 测试 PASS，6 项显式固件夹具未运行；550 项 Python、格式、主机/目标 lint、构建、参考清单和两种状态清单检查通过。
- QEMU `artifacts/qemu-bootstrap/20261011T224314.415112Z-virt/summary.json`：三次启动、每次两轮原有集成负载通过；ELF SHA-256 `85839bf7699c5926807aefbd47735e132db9eb72c845a84d3a47d5f760630d50`，build-id `f8f38abdf297cf0cf32759adb3046905f5dba2d1`。它不执行尚未接入的 SMP 协议。
- 最终接口收据：`artifacts/runtime-catalog/20261011T223906.324536Z/summary.json`，SHA-256 `ead867e0ecf1afc9c3c782a56493213fada13c9a5f1fe4ff44c6be1d4f2d6109`。
- Go API 检查：`artifacts/go-api-audit/20261011T223916.610323Z/summary.json`，SHA-256 `8010004fac7e2c63a538e22739b8aaf02f2c6c739cf1d1d2b379768f84c65f0f`。
- 提交后的 `acceptance.json` 与上述软件收据同目录；756 个已提交文件和完整路径集合与验证输入逐字节一致，SHA-256 `e5d91d0c5372f01a6586c0a395b17fdc28859eb8a5a4b11dee7f345fbe525dc7`。completed_checks=PASS，整体 QUALIFIED。

本轮修改的五份 system 技术文档中 22 个本地链接通过，空白检查通过。没有新增 TFTP 发布、继电器操作、存储卡读写或 Pi 5 验收；既有物理结果保持绑定其原制品。没有合并、推送或更新 Linear。

## 后续条件

按 [计划中的执行顺序](../../../plans/archive/system.md#当前推进顺序) 继续。用户确认已有 HDMI 显示器和键盘/鼠标，可用于后续 E06；尚未连接或执行真实界面测试。CAS 功能/性能分支保持独立，集成时固定已验版本。当前没有依据采用新分配器、无锁结构或并行优化。

## Rust 传递依赖复核

本地 system 后续提交 `b16fc9af6d9e780d30285f2c7a1470863a8d65ae` 增加 `scripts/audit-rust-library.py`。Rust 1.99.0 上游 library 锁文件的 49 个包、113 条边均有唯一解析；30 个 registry 归档核对原 Cargo checksum，backtrace Git 子模块固定为 `d902726a1dcdc1e1c66f73d1162181b5423c645b`。记录源码/manifest/许可证输入，拒绝遗漏边、同名版本歧义、篡改下载、源目录额外文件和链接逃逸。五个外平台包未包含独立许可证文件，仍保留显式审查缺口，不推断可分发。

实际离线 Cargo metadata 给出 std 的 bare-metal 15 包和 Linux unwind/backtrace 21 包视图。两者是 workspace 特性合并后的普通/构建依赖可达图；bare-metal 的 no-defaults 视图仍因其他成员带入 panic-unwind。因此不将它称为实际编译的最小 sysroot，也不据此宣称 Casxi 原生 backend 已存在。已核对的编译器/工作区 manifest 与固定来源一致；没有执行上游 build script 或目标代码。

最终收据 `artifacts/rust-library-audit/20261011T230741.931938Z/summary.json`，SHA-256 `c0553d71bac5a156a528a253e76d07e2c9c181d937f03644d42477708b516ab8`；同目录 `validation.json` 绑定本次工具/锁/文档源字节。555 项 Python、8 个本地文档链接及空白检查通过。保留三次前序失败：首次命名工具链读取版本超过原 20 秒时限，第二次缺少 rust-src，第三次 std feature 参数前缀不适用于当前 manifest；使用仓库已安装且经同一精确 commit 检查的工具链和修正后的参数通过，没有放宽原时限。

M07/T00 与 E07 仍为 IN PROGRESS / QUALIFIED。配置后的实际 target/PAL、完整语义测试映射、其他运行时/框架传递依赖和许可证义务尚未闭合；此处仅推进 Rust 库依赖输入子范围。新原生通道计时工作尚未验收，不继承本节仅工具变更的结果。

## 原生计时分解与平衡采样

system 本地提交 `3fc77e2ebfab862454a74ebecdfe4843a4990068` 将原生通道计时升级为 schema 3。真实调度结算区间与无可调度线程时的空闲区间按每对工作者的创建→回收窗口裁剪；一次控制者 dispatch 跨越旧对回收和新对创建时不会整笔错记或重复计费。增加 Ready-at-idle-entry 子集与剩余控制器耗时；这些都是架构定时器经过时间，不是 IPC CPU 周期。复制和共享均先解析 Frame 权限，共享特有的映射/封存开销仍保留。`#` 与 `0x17` 分别选择复制先行和共享先行，语义 case 编号和完整回收检查保持一致。

18 项软件命令通过：846 Rust 测试、6 个显式未运行固件夹具、557 Python、主机/目标检查、virt/物理入口缓存开关构建、三次 virt 与两种物理入口各一次模拟启动，每次两轮交替顺序。`artifacts/channel-accounting-validation/20261011T232432.760252Z/summary.json` 的 SHA-256 为 `c8bf987e36ab6f5b1760a8c52ba587276d478cc2553928c17b4891ff798e0498`；提交后的 `acceptance.json` 核对完整 764 个已提交源文件与原验证相同。

`cd84fa9` 补充 `tests/channel_experiment.py` 和 3 项独立分析测试；它按冷启动为单位保留整体与两种执行顺序的分层统计。实机完整存储/驱动候选还通过追加构建/lint、限定栈检查和新的采样流程模拟。相应 `physical-candidate.json` 在上述目录：ELF `6ba83b06d217c26092dec4d1a4d021d3761e157814c28df4f71cb998a9d2cb79`，镜像 `41adeaadaf45f414791ea64d82d55f9f8f2d41bc66bb2b7d59a062d2eb9a321d`。限定栈 QUALIFIED，最坏界 NOT_PROVEN；不能把直接调用链小于栈容量当作完整栈证明。

A/A 与 A/B 的采样规则在采集前冻结为每阶段 8 次独立冷启动，每次前置回归两轮、RP1 检查后再预热两轮、测量四轮，交替共享先行/复制先行。A/A 标签按 A1/A2/A2/A1/A1/A2/A2/A1 分配，但两组运行完全相同；以相邻冷启动均值的最大相对波动乘 1.25，并与 10% 取较大值作为经验检测门。A/B 必须在该结果冻结后重新采集，不复用 A/A 样本。该规则不是置信限，不声明 p99 或总体统计显著性。

实机已按用户授权开始自动 TFTP/继电器采样，结果尚在采集；不能把候选准备或部分启动记为完整通过。保持原有 GPIO 回环，仅执行通道/驱动回归，不发送存储请求。范围仍限定 16 字节、单次事务、单核、缓存开启；CPU 频率与温度未观测，大载荷/批量/受控负载与完整 E03 仍开放。没有依据采用任何优化。

## 固定小载荷的 A/A 与 A/B 实机结果

同一 system `cd84fa9b4304c9e1e13afef2c754921678ae86eb`、同一完整驱动镜像完成 8 次 A/A 和另外 8 次 A/B 网络冷启动；全部功能门 PASS。每阶段 32 个测量周期，保留两种执行顺序，每次冷启动是独立统计单位。每轮均先串口 PORT_OPEN 后上电，至少 10 秒断电间隔，独立随机回显和网络镜像链、完整回收、RP1 停止栅栏与串口恢复均核对。最后一次断电收据为 COMMAND_SENT；继电器不提供电压读回，不由该命令单独推定实际电源状态。没有发送 SD 存储请求。

- A/A：`artifacts/pi5-e03-matrix/20261011T234116.607682Z-AA/matrix.json`，SHA-256 `3631ce9e4f95f78c61bb2196f0051f3ffa428d6f2a69bcf4b52054463d13777e`。
- A/B：`artifacts/pi5-e03-matrix/20261011T235638.960939Z-AB/matrix.json`，SHA-256 `0f50ed79dc0845e9a6416e69a1961fa4064f2267bca15464c5ace8cf13153fbd`；执行前绑定前一 A/A 收据的哈希，全部重新采集。

A/A 的完整生命周期均值约 50.083 ms，其中约 34.1 ms 是记录到的空闲区间、约 10.2 ms 为计费 dispatch、约 5.8 ms 为其他控制器工作；总耗时变异系数约 0.000026–0.000032。按预先定义的经验规则，各项检测门均为 10%，不是置信区间。A/B 的两种顺序及合并结果所有指标均为 INCONCLUSIVE，未采用优化。完整生命周期的合并相对差约 -0.001%，但顺序分层分别约 +0.339% 和 -0.341%，方向相反，不能据此宣布哪种 IPC 更快。

此结果验证了计时/回收与实机重复性，同时暴露固定负载明显受 50 ms 调度周期影响。后续正式 E03 仍需补大载荷/批量、实际生产者/消费者计费分项、避免控制者轮询掩盖传输成本的等待协议、受控负载和频率/温度观测。它没有关闭完整 E03，更没有关闭 M07、M08 或 E05/E06。已有 HDMI 显示器与键盘/鼠标尚未用于本轮测试。

## Python／Lean 外部依赖输入

system 本地提交 `63c120b` 增加 10 个固定源码归档及 leantar 的完整 Cargo 锁闭包：71 个包、128 条依赖边、70 个 registry 归档均校验 checksum、成员身份、manifest 和许可声明输入。MicroPython 的 Berkeley DB、micropython-lib、Mbed TLS 及其 framework 与实际 Gitlink 相符；Lean 的 GMP、libuv、mimalloc、CaDiCaL 和 leantar 固定为可重取的源码。未执行上游构建脚本。

离线 Cargo metadata 给出 Darwin/AArch64、Linux/AArch64 与 bare-metal AArch64 默认特性视图，分别可达 42、43、36 个包。它们是配置后的源码关系，不是三种目标编译或运行通过。7 个跨平台包没有单独许可文件，许可证解释、完整分发义务、平台补丁、原生 target/sysroot、语义接口与上游测试仍须继续审查。Lean 默认可下载宿主 leantar 二进制，原生配方必须另行锁定源构建工具和编译器，不能继承宿主可执行文件。

最终收据：`artifacts/engine-library-audit/20261012T001107.544757Z/summary.json`，SHA-256 `0e19c37421267e0b25180a0ee98019c216f269aca10c0ef166ae36a7d7f63851`。审计输入和生成器源码在执行前后校验；3 项独立拒绝／逃逸测试及本地文档链接、空白检查通过。M07/T00、M14/T00 和 E07 继续保持 IN PROGRESS / QUALIFIED，未由这些清单关闭。

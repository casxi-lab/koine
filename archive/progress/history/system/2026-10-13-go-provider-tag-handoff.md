# Go 构建模式、原生提供者与 wheel tag 交接

日期：2026-10-13（America/Los_Angeles）。接续[LLVM、CPython 与 CApath 配置交接](2026-10-13-runtime-configuration-handoff.md)，完成其列出的下一项 Go cgo／动态构建依赖，并同批交接 GNU／LLVM 原生提供者边界和 CPython 原生 wheel tag。保持[本阶段目标](../../../plans/archive/system.md#本阶段收敛与关闭检查)：M07/T00、M14/T00 继续 IN PROGRESS / QUALIFIED；M08/T00 当前已启用本地源范围 COMPLETE / PASS；E03、E05/E06 暂缓。

## 本批关闭的接口问题

- **Go 原生配置**：固定 Go 1.27.1 gc 工具链在 `casxi/arm64`、`GOARM64=v8.0` 下的纯 Go 与 cgo 两个 profile，保留 exe、archive、PIE、c-archive、c-shared、shared、plugin 七种必需模式，对应 178 个实际源码成员和 glibc 2.42、LLVM 23.1.3、pkgconf 2.5.1、Bash 5.3 四个外部来源。明确 c-archive／c-shared／shared／plugin 及 `-linkshared` 必须外部链接，PIE 在端口不支持内部 PIE 时同样如此；`CGO_ENABLED=0` 不消除 OS 线程、GC、VM、安全点、计时器、netpoll 与熵要求。BUILD／HOST／TARGET 工具职责、绝对路径驱动包装、私有 pkg-config 搜索路径以及四个动态套件（testcarchive、testcshared、testshared、testplugin）的入口、选择器、适用守卫和夹具树均已绑定。上游支持表拒绝未注册的 `casxi` 目标，注册、代码生成、链接器、启动／TLS、运行时服务、cgo 胶水和插件装载是明确的端口实现责任；`GOEXPERIMENT=default` 须以空环境值表示。八项义务中七项为 SPECIFIED_NOT_RUN。
- **GNU／LLVM 原生提供者**：固定原生 AArch64 应用 SDK 的 ABI 边界，对应 GCC 16.2.0、glibc 2.42、LLVM 23.1.3 的 25 个选中归档成员、六个接口族和六项验收义务。每个原生 LLVM 应用进程只有一个 LLVM `libunwind.so.1` 和一个 compiler-rt atomic 域；C 清理 personality 由 compiler-rt 的 `gcc_personality_v0.c` 编入该 unwind 库并导出，不新建第二个 unwinder，也不把 libunwind 改名为 libgcc_s。glibc `misc/unwind-link.c` 的装载与 personality 查找须指向实际选中的库，缺失导出必须失败。GNU Fortran 驱动和 libgfortran 构建规则显式请求共享 libgcc，原生 spec 与链接规则需要逐条补丁；科学计算 OpenMP 使用 GCC／gfortran 生成对象和单一原生 libgomp。固定版本 Clang 对不支持的 OpenMP 运行时不向前端传 `-fopenmp`，因此链接 `-lgomp` 不等于 Clang 生成 GOMP 兼容代码。
- **CPython 原生 wheel tag**：绑定 CPython 3.14.8、pip 26.2.1 及其内置 packaging 26.2，对应 21 个源码输入、23 处锚点和十个上游测试体。原生解释器平台规范化为 `casxi_aarch64`，GNU libc 不意味 Linux 兼容；六个既有配置情形的 ABI 顺序、stable ABI 序列及完整有序投影的数量与摘要已固定。查清内置 `_abi3t_applies` 对 3.2 及以上的 free-threaded 版本一律返回真，而固定 CPython 3.14.8 头文件拒绝 free-threaded Limited API，所以原生适配必须为该版本移除 `abi3t`，并拒绝 FT `abi3` 与 GIL ABI 覆盖。同一策略须绑定 `sys_tags`／`cpython_tags`、pip `get_supported` 及全部消费者；pip `Factory` 另行缓存不带目标参数的 `get_supported()`，该缓存同样要使用选定策略。

父运行时、GNU、packaging、backend 与 engine 契约按精确输入摘要引用三份新记录。packaging 审计的 `native-platform-tags` 由 AUDIT_OPEN 改为 SPECIFIED_NOT_RUN，其余七项保持 AUDIT_OPEN；六项 NOT_RUN 实现义务含义不变。CPython 标准库分区、初始配置和六种模式要求均未改动。

## 验证与发布

152 项适用工具测试 PASS：Go 配置 13、原生提供者 15、GNU 13、wheel tag 14、packaging 21、runtime target 10、engine 33、backend 33。Go `--sources` 归档核验、GNU 审计（含 25 个提供者成员的实际归档核验）、wheel tag 来源门、packaging／backend 来源绑定以及 runtime／engine 父契约检查全部通过；改动文档的本地链接和 `git diff --check` 通过。内核、架构、固件与形式化源码无变化。

该批内容在提交前由另一轮执行复核：先确认工作区 1,315 个输入与首次集成验证（`20261013T225808.304481Z`，PASS）记录的摘要逐一相同，再完整重跑同一组 16 条命令，结果一致。另对照固定源码抽查七条结论，均成立：Go `minBootstrap` 为 `go1.24.6`、支持表不含 `casxi`、实验名解析不接受字面 `default`；packaging `_abi3t_applies` 的实际返回条件；pip `Factory` 的 `get_supported()` 缓存；CPython 3.14.8 `Python.h` 对 FT＋Limited API 的 `#error`；glibc `unwind-link.c` 经 `__libc_dlsym` 解析 `__gcc_personality_v0`；Clang 仅对 OMP／IOMP5 运行时传 `-fopenmp`；gfortran 驱动与 libgfortran 的 `-shared-libgcc`。抽查不替代验证脚本的逐字节绑定，也不是对上游算法的独立审查。

1,315 个仓库输入与提交 Git blob 一致，工作区干净。system 提交 `18698ade1cf00ce906cc07fdc4936acc925705a7` 已推送 `origin/docs/audit-closure`，远端回读一致。本批无新 main 合并，也没有上游 configure／build／test、完整 sysroot、QEMU 或 Pi 5 执行。此前完整工具套件的两项形式化适配错误仍未解决，本批未重跑完整套件，`formal_acceptance=false`。

以下路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/runtime-handoff-integration/20261013T230827.737869Z/summary.json` | `94e4b09c93d7f8b32e36b827ab9b18559332ea48f9b9738b9427b8e803240d1a` |
| `artifacts/runtime-handoff-integration/20261013T230827.737869Z/commit-binding.json` | `ca477f1aa0e52e0a1d4e5a2cc81d5e25873e8dcf60db6c7f732944ea8810fcbe` |
| `artifacts/go-native-configuration/20261013T230829.837486Z/summary.json` | `f351409db20a14fcafe50b90d1c1f4d821580f4bd52deb7de93c5f3a81c1f44c` |
| `artifacts/gnu-runtime-audit/20261013T230830.262906Z/summary.json` | `6df67a994f3b0aeb684445ee86fd20ffc4b00b7771a848c5785529de542406d3` |
| `artifacts/python-native-tags/20261013T230832.817110Z/summary.json` | `489a8ec56ae56f719742ec71ead04d52306efb6643270b0f98629bf043259d93` |

## 剩余依赖与下一步

M07/T00 的“必需运行时配置与依赖图”仍缺三条边：Go bootstrap gc 的精确可执行／源码身份（dist 只规定 `go1.24.6` 下限，最低版本不是选定输入）、glibc 配置图和 Rust 完整配置图。原生提供者契约另留三项 AUDIT_OPEN：实际发出的 helper／算术／atomic 覆盖、所选科学包是否需要额外的 Clang OpenMP 互操作，以及补丁／对象／包的许可归属。下一项优先补 Go bootstrap 身份与 Rust／glibc 原生配置交接，复用已固定来源和平台契约。

M14/T00 的 wheel tag 命名与准入已交接，剩余仍是 provider 锁／生命周期／模块隔离、认证信任更新与 pip 信任组合、所选 backend／编译器／样例图、测试 harness 依赖和发行归属。CPython 标准库分区仍为 40 已映射／249 必需未映射，分层状态提案未应用；provider 仍为九项 AUDIT_OPEN、SQLite 扩展测试 SPECIFIED_NOT_RUN。

已明确的平台行为、适配责任与正反测试交给后续实现，实际生成物身份随构建取得；不重新逐函数审查成熟上游算法，不递归展开未选测试／开发／CI。审计完整关闭后按既定顺序推进一般应用入口、运行时线程／等待／VM、真实标准库切片及通用／Pi 5 多核。

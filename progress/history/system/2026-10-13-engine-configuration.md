# 引擎配置与熵接口失败语义审计

日期：2026-10-13（America/Los_Angeles）。对应 `system/M14/T00` 与 E07 的配置／接口／测试关系，遵循 [阶段校准](2026-10-12-scope-calibration.md) 后的审计优先顺序。system 实现提交 `a238c520526f677f9d20f2fe3761bb87c424b1a8`，父提交 `d336d5418ec0b06393cfa5b26030aa50c54f2db9`，分支 `feat/runtime-foundations`。

## 本次查清的要求

| 范围 | 实际检查与结论 | 仍须完成 |
| --- | --- | --- |
| MicroPython AArch64 配置 | 对固定 1.27.0 源码 Unix standard 头文件，使用 Clang 23.1.3、Cortex-A76 freestanding 目标及实际 newlib 头文件预处理；九项条件选择一致 | 完整 Casxi 配置、构建图及引擎目标构建／运行 |
| 寄存器／异常路径 | native emitter 和 inline assembler 均未启用；GC 寄存器捕获使用 setjmp，NLR 使用独立 AArch64 路径；thread=1、GIL=0、FFI=1、POSIX VFS=1 | 原生 GC 根、NLR／异常边界和 libffi 可执行回调；emitter 未启用不能豁免 FFI W^X／缓存／寿命 |
| 熵接口 | 原样提取固定上游 HAL 函数及错误宏，主机编译两条分支，注入 11 项系统调用结果；短／零读取会带未填充字节正常返回，设备分支读取错误会在 close 前抛出 | 完整输出或明确失败、有限中断重试／取消、错误前描述符清理；真实来源／健康检查及原生适配仍未实现 |
| Lean 构建配置 | 固定 4.34.1 的默认 C 后端 `LLVM=OFF`；可选集成 LLVM 后端要求 major 19；非 Emscripten 构建要求 OpenSSL 3 Crypto/SSL 与 libuv | 完整原生配置、传递图、工具角色和接口／测试／许可关系 |
| Lean bootstrap | stage0／stage1 与默认 Linux-musl leantar 下载路径已绑定源码 | Casxi 构建必须显式提供正确目标的工具；LLVM 23 C/C++ 编译器不能代替 LLVM 19 后端依赖，Linux 下载工具不能作为原生 Casxi 工具 |

本批没有确定最终 Python 引擎，CPython 仍是独立候选。以上是配置和源行为审计，未实现新的熵服务或 Python／Lean PAL，也未执行设备本地编译／运行／检查。

## 测试映射与验收边界

原 17 项要求继续保留；新增两条仓库探针分别声明 `CROSS_PREPROCESS` 和 `HOST_SOURCE`，绑定 runner、辅助代码、夹具及上游源码。绑定器核对路径、非链接文件、唯一锚点、层级、前提与读取前后字节，不执行上游测试，也不会把源码存在改为目标通过。

原来四项没有已审查测试映射的要求中，两项现在有上述有限探针。Lean 分配／原子引用计数所有权、映射模块寿命仍未映射；其他已有映射项仍有原生负面／并发和完整语义覆盖缺口。不能将“两项映射已补”理解为这两项功能或全部 PAL 验收完成。

MicroPython 首轮配置探针因本地解析器不接受 `nlr_aarch64` 中的数字而失败，原始记录保留在 `artifacts/engine-configuration-audit/20261013T070530.362452Z/summary.json`。实际预处理输出正确；修正解析器并增加数字标识回归后，重新执行最终源码绑定验证。这不是上游配置修复或原生引擎通过。

## 验证与收据

system 原始目录为 `artifacts/engine-configuration-validation/20261013T072105.224648Z/`。`summary.json` SHA-256：`ecd37279dfe6a007a70b3a75cc27580804c3ff70a023fe1398f278c06ad82781`。

- 1,053 个输入在检查前后逐文件一致；提交后逐文件核对 Git 内容，tree 为 `700206680bcd2415eaa7b2b03b8ae7b65d532d02`，`commit-binding.json` PASS。
- Python 全量 738 PASS；包括新增八项绑定／解析／失败保留回归。运行中输出的合成串口失败文本属于预期负例，不是本批实机结果。
- 最终实际探针 `artifacts/engine-configuration-audit/20261013T072116.436790Z/summary.json` 为 `SOURCE_PROBES_VERIFIED`，SHA-256 `c2a1748001d2423a298d4faf39d826b07cc3ab423b491849cf8f2b9db37529d7`；核对实际源／头文件依赖和编译器字节。
- 最终固定源绑定 `artifacts/engine-contract-audit/20261013T072119.215902Z/summary.json` PASS，SHA-256 `7c031e8be00e10d9f2b10fdda2d82180115e492d25746c9523ecd261cac3e148`。此项始终为 PARTIAL、目标配置 NOT_SELECTED、目标构建／执行及上游测试执行 NOT_RUN。
- 406 个本地 Markdown 路径、空白检查通过；路径检查不含远程 URL 和锚点。
- 生成物保持私有目录 0700、文件 0600。生产固件输入未变化；本批无新 Rust／固件构建、QEMU 或 Pi 5 结果，未操作 TFTP、继电器或存储卡。

## 当前优先级与状态

M07/T00、M14/T00、M08/T00 均保持 IN PROGRESS / QUALIFIED，优先完成这三个审计任务。本批只关闭所述配置未知项与部分源测试映射，不关闭任何 Task。

- M07/T00：完整传递配置／构建、许可以及逐接口／测试对应关系继续补齐。
- M14/T00：实际目标配置／选型、完整 PAL 语义、Lean 剩余未映射测试、完整外部库／许可／测试关系继续补齐。
- M08/T00：沿用 [五项有条件审查](2026-10-12-concurrency-review.md)，继续逐项核对全部适用共享状态、unsafe、所有权／锁序／内存序与平台前提；完整文件绑定和静态覆盖不授予全局并行准入。

审计应查清要求、责任和验收，不提前把完整 Python／Lean、POSIX/Linux 或桌面实现作为关闭前置。未解析的审计项必须查清；明确但未实现的目标能力分配给其正式 Task。用户进一步明确三个审计全部完成后先进行源码合并。三个审计收敛后先将已验证源码合并 `main` 并同步协调记录，完成合并后再按 [既定顺序](../../../plans/archive/system.md#本阶段收敛与关闭检查) 推进一般 SDK、共享运行时、Go 切片和通用／板级并行。E03、E05/E06 继续暂缓。

本批两个仓库只做本地提交；没有合并、推送或同步 Linear。

协调文档与空白检查 PASS；任务验收定义及状态保持原边界，仅在审计收敛与后续实现之间加入用户确认的源码合并节点。

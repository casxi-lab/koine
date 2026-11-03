# LLVM、CPython 与 CApath 配置交接

日期：2026-10-13（America/Los_Angeles）。接续[Texinfo 与有限审阅边界](2026-10-13-texinfo-audit-scope.md)，完成三个已选平台配置的具体交接。保持[本阶段目标](../../../plans/archive/system.md#本阶段收敛与关闭检查)：M07/T00、M14/T00 继续 IN PROGRESS / QUALIFIED；M08/T00 当前已启用本地源范围 COMPLETE / PASS；E03、E05/E06 暂缓。

## 本批关闭的接口问题

- **LLVM 运行库配置**：固定 compiler-rt builtins／atomic／CRT、libunwind、libc++abi、libc++ 的 BUILD／HOST／TARGET 职责、九条构建依赖交接、四类生成器及四个 suite 入口，对应 54 个实际配置／模板／许可源成员。保留完整 hosted C++、静态／动态库及适用 C++20／23 验收。查清普通上游配置不会自动提供 Casxi CRT 或 wholly-static atomic archive，这些已有明确实现责任；静态 suite 还需显式 archive／隔离库目录和链接结果验证，不能用测试模板名代替。未选 instrumentation／dev／CI 不新增为当前门。
- **CPython 六项配置责任**：保留已有六行 requirement 和初始配置，固定 29 个源码成员、24 处配置／ABI 依据、12 个实际测试入口、四组 PAL 契约及五组缺失测试义务。明确 Casxi 原生身份、SOABI／EXT_SUFFIX／sysconfig、BUILD Python 与目标工具分工；区分运行时子解释器和编译配置，拒绝固定上游不允许的 FT／Limited API、FT／trace 等组合。配置审计不会自动新增全组合发行要求。端口、生成配置、编译和目标执行均 NOT_RUN。
- **CApath 生成和生命周期**：复用 certifi 2026.6.17 的 118 个证书和 OpenSSL 3.5.0 来源，核对 16 个 OpenSSL 配置／接口／测试／许可成员；明确 native Configure、固定源码 HOST rehash、规范 PEM、碰撞编号／错误拒绝及不可变代次租约。结构校验明确返回 HASHES_UNVERIFIED，不计算或认证 X509 subject hash；实际工具、目录生成、安装、租约和 TLS／更新未执行。认证更新的密钥／协议／存储及 pip 信任策略仍是真实未知项。

父运行时与引擎契约引用新的配置记录，子记录只绑定相关父字段，避免整文件摘要循环。CPython 配置和提供者共享同一锁／生命周期／模块隔离责任，不重复计数。GNU 文档修正已固定 pin／宿主来源仍写成未选择的描述，未变更任何版本或验收状态。

## 验证与发布

119 项适用工具测试 PASS：CA 20、CPython 配置 19、LLVM 配置 11、engine 33、runtime target 9、CPython provider 17、GNU 10。真实归档／来源检查、父子引用、改动文档链接及 diff 检查通过；独立复核没有阻塞发现。LLVM 实际 `--sources` 检查在统一验证中运行，未用仅检查清单的结果冒充归档核验。

首轮集成的两组测试失败来自夹具组合：新增 CPython 配置引用未准备对应假输入；CA 夹具覆盖共享目录，丢失 provider 的 synthetic CPython 条目。仅修正两份测试夹具，保留原验收条件和生产校验器，重跑受影响的两组测试及绑定测试文件的 provider 来源门后通过；其他输入未变的结果经摘要核对复用。首轮失败保存在 `artifacts/runtime-configuration-integration/20261013T223218.029417Z/`。

1,303 个仓库输入与提交 Git blob 一致，工作区干净。system 提交 `ca84675f2186e6f98b81f8709d0c508456b288ba` 已推送 `origin/docs/audit-closure`，远端回读一致。本批无新 main 合并、内核／架构／固件／形式化源码变化，也没有上游 configure／build／test、完整 sysroot、QEMU 或 Pi 5 执行。此前完整工具套件的两项形式化适配错误仍未解决，本批未重跑完整套件，`formal_acceptance=false`。

以下路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/runtime-configuration-integration/20261013T223445.078942Z/summary.json` | `5e32f27ecc7565e95e4e3c9a2e3954214ccc1624c93afeba131fbd08cb802a85` |
| `artifacts/runtime-configuration-integration/20261013T223445.078942Z/commit-binding.json` | `3018d9c52235599e1b4a7ef5093a78fa89772f8a67e47bf96c587a2073094450` |
| `artifacts/llvm-runtime-configuration/20261013T223221.345811Z/summary.json` | `7b31b2435ed27dc5d9158b6595e9e32d76112addddf645a48cee1e7d67b094f5` |
| `artifacts/cpython-native-configuration/20261013T223222.216651Z/summary.json` | `dbcc810a7d58e1db50e4fe6d1672915936b021c52cc4aa3c224bcad228529af2` |
| `artifacts/native-ca-bundle/20261013T223221.247694Z/manifest.json` | `807490bd1f98746acfbc2747cb57de1ba2d765f24539583901eb90a55477e5f7` |

## 剩余依赖与下一步

M07/T00 仍需收敛所选编译器 bootstrap／生成对象归属、glibc／Rust／Go 配置依赖、GNU／LLVM 混合运行时提供者选择和平台接口／测试对应。下一项优先补 Go 的 cgo／动态构建模式实际外部工具与运行库依赖，复用既有来源和平台契约。

M14/T00 仍需配置后的 provider 锁／生命周期／模块隔离、来源与许可对应、完整 PAL／标准库与包构建映射，包括具名扩展夹具和 GUI 依赖；认证信任更新／pip 策略继续单独保留。CPython 标准库分区仍为 40 已映射／249 必需未映射，分层状态提案未应用。provider 仍为九项 AUDIT_OPEN、SQLite 扩展测试 SPECIFIED_NOT_RUN；配置／来源通过不关闭这些剩余项。

已明确的平台行为、适配责任与正反测试交给后续实现，实际生成物身份随构建取得；不重新逐函数审查成熟上游算法，不递归展开未选测试／开发／CI。审计完整关闭后按既定顺序推进一般应用入口、运行时线程／等待／VM、真实标准库切片及通用／Pi 5 多核。

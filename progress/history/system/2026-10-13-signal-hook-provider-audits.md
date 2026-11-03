# System 信号、构建钩子与测试提供库审计

日期：2026-10-13（America/Los_Angeles）。继续按[审计关闭后先合并源码](../../../plans/archive/system.md#本阶段收敛与关闭检查)执行。**M08/T00 当前已启用本地源码 COMPLETE / PASS；M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED。** 完整 CPython 生态保持必需，E03、E05/E06 暂缓。前批见[复制协议与原生提供库审计](2026-10-13-copy-native-provider-audits.md)。

## 本批关闭的有限缺口

- M07/T00：为 tempfile 自身测试固定 doc-comment 0.3.4 候选选择，两种 Linux 配置各七包、六条依赖边、47 条排除边。完整读取 doc-comment 十一成员、构建脚本与宏；十二个外层文档源码块不等于生成或执行测试。候选锁仍须受控 Cargo 对照。fastrand 的四类改编来源已绑定具体比较材料，链接引入时间、外部修订和代码对应分别记录；精确复制来源、适用权利、许可兼容性和实际分发通知仍开放。旧图各语义部分及原输入前缀保持不变，新加十九输入。
- M14/T00：新增 signal／_signal 十三组语义和五十八个测试定义的源码对应，现为 **31 模块、125 组语义、327 个来源，258 个必需模块未映射**。wakeup fd 借用、主线程／解释器条件、原子发布和原生参数边界均保留。sigtimedwait 超时分支、siginterrupt 查询返回值和 pthread_kill 转换错误三条候选仅为源码发现，未复现、未宣称已确认缺陷；解释器和 OS 提供者仍待审。独立复核修正了六个仅设置 wakeup fd 的测试归属。
- M14/T00：完整映射 pyproject-hooks 1.3.3 的 63 个成员、104 个函数定义、34 个测试定义、七类语义和六条原生验收义务。明确继承环境、搜索路径、子进程完成、警告重放、标记先于解压、缓存身份缺失和部分输出的责任。三份夹具 RECORD 的六条不匹配记录原样保留；这些夹具不是已验可安装 wheel。解释器、后端及测试运行器依赖继续开放。
- M14/T00：完成固定 pkg-config 0.3.32 主机构建辅助库的本地配置、子进程、解析与链接输出、测试和通知对应，新增五类语义。32 个测试体和三个仅编译示例未运行。Lean 子审计现为 1201 来源、130 家族、123 测试记录和 95 项发现；外部程序、`.pc` 文件、SDK、测试依赖和其他原生提供者仍开放。
- 审计工具：独立复核发现导入后替换辅助脚本可能让报告绑定不同字节；已在语义扫描前对照四份导入期工具源码，并覆盖正常副本及替换反例，最终回读仍保留。此检查假定可信 Python 加载，不声称安全加载器或上游执行隔离。

## 验证与范围

冻结后的 **1,641 项本仓 Python 工具测试、五组实际来源核验、文档链接及空白检查 PASS**；1,165 个输入与最终提交的 Git blob 逐一绑定。来源匹配、清单和测试对应不代替语义论证，也不等于原生能力通过。

没有执行下载的上游源码或目标程序，没有新增 Rust／QEMU／Pi 5 验收。相对并发审计基线 `e9e2dfd` 的内核运行时代码未变。仅本地提交，未合并 main、推送、更新 Linear 或操作硬件。

本地提交：

- `7c9eb35728dac4873ad439a4a97dd87813a16738`：docs(runtime): map standalone tests and adapted source origins。
- `e82b9c5b9a4e1572354f9cd3a3dec4446837bad7`：docs(python): bind complete hook provider and loaded audit tools。
- `47fe4c77547fa8f796540dc951fac65da42cd1e3`：docs(engine): map signal semantics and host probe contracts。

以下收据相对 `casxi-system`：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/upstream-audit-integration/20261013T180927.238762Z/summary.json` | `685835d79e078dbdd0938f1fb02a81f1b4ff6240d4406be419755301e19ec3b3` |
| `artifacts/upstream-audit-integration/20261013T180927.238762Z/commit-binding.json` | `6a01e61929762a0e2396038b10646116924dacabc9c29547604715cc128e1bd4` |

## 剩余工作与合并门

M07/T00 继续收敛 fastrand 独立测试依赖选择、共享系统接口提供者、有效生成配置、嵌套许可和接口／测试关系。M14/T00 继续收敛 CPython 未映射模块和解释器 PAL、Lean 原生构建提供者及 Python 包构建链；本批本地映射不关闭这些依赖。已知且有明确后续责任和可执行验收的实现义务可以保留 NOT_RUN；未知依赖、配置或语义仍为 AUDIT_OPEN。

M08/T00 的完成只适用于当前已审本地实现；新增共享状态或并行准入前须更新。**三项 T00 全部关闭后先合并源码，再推进 M07/T01–T02 与 M08/T01–T04。** 本批不改变该顺序，也不缩减完整 CPython 生态要求。

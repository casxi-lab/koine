# System 生产依赖图、构建前端与提供库审计

日期：2026-10-13（America/Los_Angeles）。**M08/T00 当前已启用本地实现 COMPLETE / PASS；M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED。** 本批继续仅处理三个 T00 的审计范围，未推进运行时或多核新功能。三个 T00 全部关闭后先合并源码，再恢复其他目标；[关闭条件与执行顺序](../../../plans/archive/system.md#本阶段收敛与关闭检查)不变。前批见[构建链、Lake 命令与 Python I/O](2026-10-13-command-io-audits.md)。

## M07/T00：Cargo 完整所选静态生产图

从固定 Cargo 根、锁文件及所有选中清单重建生产依赖图，覆盖 332 个 registry 身份和 9 个 workspace 身份。Linux x86-64／AArch64 两种参考配置分别包含 350 个解析实例、1,031 条激活边和 1,346 条明确排除边；宿主构建域、目标域、proc-macro、resolver 2、可选依赖与弱 feature 转发均保留。所选图和锁文件全库存不同，不能把存在于锁文件的包自动算作当前生产依赖。

1,061 个清单、构建入口、辅助文件、许可与测试成员绑定到固定归档。读取新增的 27 个构建入口，保留共享 cc 的九个消费者、编译器／外部工具环境、ICU 数据、生成 helper 及直接系统调用边界。49 项图校验与 61 项父审计测试通过；两个官方 Cargo 文件及 350 个消费输入的来源回读通过。

这关闭的是声明的静态选中图与入边 feature 联集对应，不是实际 Cargo 执行、历史产物重建或完整依赖 API／嵌套许可／测试审查。实际生成配置、外部提供库和完整成员语义仍开放；Rust／Go／C++／GNU 与其余工具链范围也仍有各自审计项。**完整 M07/T00 未关闭。**

## M14/T00：完整本地 Python 构建前端

固定 `build` 分发的 14 个运行时成员、43 个测试／夹具成员及 3 个配置／许可成员，完整阅读本地前端与测试。183 个上游测试定义逐项对应装饰器、模块标记、条件、夹具、异常及 mock 断言。整份构建链审计达到 13 组语义、239 个测试定义；原有十三分发及非 frontend 记录逐值保留。

语义涵盖后端调用与输出准入、解释器依赖检查、环境生命周期、pip／virtualenv／uv／keyring 选择、元数据、CLI、归档、报告与子进程日志。独立复核补充固定解压目录的 dot／dot-dot 顶层预清理边界：删除发生在解压过滤前，必须先做目录准入并保留根目录及父目录的无关文件。此项只有源码观察，没有执行删除复现或宣称上游修复。

十二项明确原生测试保持 NOT_RUN。`flit_core>=2,<4` 测试夹具与所选 4.1.0 不相容、动态 tomli、未固定的远程 fixture、测试 runner 及外部编译／库链继续 AUDIT_OPEN。完整本地前端映射不关闭完整包生态和原生扩展链。

## M14/T00：CaDiCaL 平台提供库

新增六组语义覆盖 Lean 所选构建配置、CLI／环境、文件／压缩发布、信号／计时、测试资源路径和 Lean solver 子进程消费者。63 个完整或明确分段的实现／测试／配置文件已审；82 个编译 C++ 单元的清单与许可库存明确不等于完整 SAT 算法体审查。新增八条测试映射与九项源码限制，Lean 审计总计 858 个来源、100 组语义、108 条测试记录、69 项发现或限制。原有 732／94／100／60 条记录及顺序保持。

实际 native SDK、压缩／分页工具、诊断辅助工具仍有三项明确 AUDIT_OPEN；六项已定义的原生家族回归保持 NOT_RUN。进程输出配额、取消／回收、压缩子进程错误与描述符寿命、signal／clock 和测试弱断言均保留。196 项本地测试及六份固定归档回读通过，没有执行上游工具。

## M14/T00：CPython 编码模块

完整映射 `codecs`、`_codecs` 及 `encodings` 的 123 个包成员，包括 70 个单字节表和 24 个 CJK 包装器，添加二十组语义。保留 70 份完整表、别名、状态／BOM、流包装、错误回调、IDNA／Punycode、压缩与外部 OS 分支的差异。原始字典字面量顺序、重复键及最终生效值分开绑定，不用求值后的字典替代源条目。

15 个测试模块及 multibyte 支持体带来 350 个测试定义、851 个选择器；总计 232 个来源、11 个模块、50 组语义、877 个测试定义与 1,954 个选择器。旧八模块、30 组语义、527 定义及 1,103 选择器逐值保留。CJK native、Unicode／对象与解释器原语、压缩及其他提供库仍开放；278 个必需模块尚未映射，八个 foreign-OS 模块保留明确分类。完整 CPython 生态未缩减，也未关闭标准库审计。

free-threaded registry、BOM 失败状态等静态观察保持未执行候选；没有将源码观察当成已复现缺陷、内存安全证明或目标支持。实际测试 guard、资源 skip、缺少直接 oracle 的成员及额外原生验收要求均绑定。

## 整合验证与提交

父契约精确关联全部 100 个 Lean 语义组、11 个 CPython 模块、实际语义归属和子文件身份。1,278 项本地 Python 测试、五组固定来源校验、文档链接与空白检查全部通过。1,151 个验证输入首尾无漂移，内容与最终 Git blob 一致，工作区干净；tree 为 `aa5eb0429b81c4f7daeb09c504dfdbefcdc69914`。父级仅绑定来源，不替代子审计或目标运行。

独立复核覆盖前端完整本地成员、父契约保留／归属和编码模块的重点语义。审查期间补正了 dot／dot-dot 预清理、mac_arabic 重复键与 U+FFFE 字典／trie 分支。最终来源与保留检查已重新执行，旧结果仍保留；没有将部分复核宣称为第二次完整上游代码审计。

本地提交：

- `34cda4d933072a643b0bc5641f0007e3c9fe0aaf`：完整所选 Cargo 静态生产图。
- `50c71e953115298b361e1fc77d30a6354ad80aa5`：完整本地 Python 构建前端。
- `cb27d4cf3636e540e66f894617a797e1423fb29e`：CaDiCaL、CPython 编码与父契约整合。

本批没有修改自 `e9e2dfd` 已审基线起的内核运行时代码，M08/T00 当前范围关闭结论保持。没有新的 Rust／QEMU／Pi 5／上游引擎运行成绩；没有 main 合并、推送或 Linear 更新。E03、E05/E06 继续暂缓。输入、测试与成员数量用于查漏和提交绑定，不用于推算完成百分比。

以下路径相对 `casxi-system`：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/upstream-audit-integration/20261013T155117.139051Z/summary.json` | `14ff2d724d176c684a7e94890adeb5e4567ed3b7d63b239a94704ee3d5487945` |
| `artifacts/upstream-audit-integration/20261013T155117.139051Z/commit-binding.json` | `1bd4b3c6771585766659062db9f526cc09d23624a5bf332fc6dd2c1666c2f77f` |
| `artifacts/runtime-cargo-audit/20261013-root-graph-01/summary.json` | `afc1e5d7c4b268b7cc148464f99dbd46a65840fe43f8043275ac7da82bdbbbab` |
| `artifacts/python-backend-audit/20261013T155125.122892Z/summary.json` | `6c60c0bdcfa31bc60d7553909b36e8de52281679d28887e6c40ff7c819720572` |
| `artifacts/lean-pal-cadical-integration/20261013T153955.087367Z/final-summary.json` | `3975a748ad4eeb02ee0e30e97678ddec7314288bbf814d32e97a7ca6f2a5b2a4` |
| `artifacts/python-stdlib-audit/20261013T155042.660934Z/summary.json` | `6a4d95a30ae3d49a4a15c1566539d1514d77b4fd7e3b17303116ef4acf97446e` |
| `artifacts/python-stdlib-codec-integration/20261013T155038.303691Z/preservation-summary.json` | `8066dc656ce0ea69c3e733531333da19b38d65495491482a6e9b80a018bf5251` |

## 下一条依赖

继续集中 M07/T00 的实际生成配置、提供库实现、嵌套许可与完整接口／测试对应，以及 M14/T00 的余下标准库、解释器／PAL、原生工具与包构建提供库配置。已明确的原生行为可作为后续实现的 NOT_RUN 验收；未解析来源、配置或接口继续作为审计缺口，不能转成 NOT_RUN 来提前关闭。全部三个 T00 满足完整定义后，先复核并合并源码，再推进既定运行时和多核任务。

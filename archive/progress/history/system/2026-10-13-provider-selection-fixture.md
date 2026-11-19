# 启动工具来源、提供库选择与扩展验收契约

日期：2026-10-13（America/Los_Angeles）。接续[审计粒度调整](2026-10-13-audit-convergence.md)，按有限交付推进 M07/T00、M14/T00。两项仍 IN PROGRESS / QUALIFIED；M08/T00 当前已启用本地实现范围保持 COMPLETE / PASS，E03、E05/E06 暂缓。

## 已关闭的具体责任

| 范围 | 本批交付 | 保留的验收边界 |
| --- | --- | --- |
| M07/T00：GCC bootstrap 静态来源选择 | 父 build-tool 实际消费既有 seed 子契约，绑定来源锁及去除反向绑定区段后的完整审阅投影，并独立检查反向绑定。两架构固定镜像和来源重新核验；不再把已经完成的静态选择重复列为未知 | 静态支持集合不代表实际构建消费轨迹；对象许可／补丁归属和动态提供者仍 AUDIT_OPEN。官方二进制 seed 保留信任边界，未声称源码重建 |
| M14/T00：Lean 的 bundled zstd 配置选择 | 固定 root→zstd→safe→sys 的 feature 和 HOST 依赖，完整对应 pkg-config feature 与环境变量缺失／空值／非空／非Unicode的八种组合，以及预生成／bindgen 两种选择 | 默认所选 bundled 配置不消费外部 `.pc`/系统 zstd；启用外部配置或其测试前仍须补相应审计。拒绝环境覆盖属于待实现的 Casxi 准入层，原生执行 NOT_RUN |
| M14/T00：SQLite 扩展测试来源与 oracle | 新增本地 C 扩展、原生 Python runner、编译与启动授权契约，补默认禁用、允许装载与 SQL 调用、审计钩子拒绝、独立连接授权、缺文件／符号及连接／库卸载检查 | 该项为 SPECIFIED_NOT_RUN；原生编译／执行未做。提供者其余九个源审计项仍 AUDIT_OPEN，十项原生验收均未完成 |

SQLite 夹具由两连接装载同一 DSO：首次关闭记录一个回调析构 `D` 且另一连接仍可调用；最终关闭追加 `DU`，完整轨迹必须为 `DDU`。这检查回调及库析构，不证明物理页回收。启动器必须保证从首次 hash 核验至最终加载期间制品与路径属于不可修改的同一代。当前未覆盖初始化 OOM 注入、带未结束语句的 zombie 连接和并发卸载；这些边界保留。

固定 CPython 的 `pysqlite_connection_load_extension_impl` 在错误转换后未释放 SQLite 分配的 `errmsg`；SQLite 头文件明确要求调用方释放。这是源码确认的端口修正义务，尚未在目标复现。原生夹具要求启用 SQLite 分配计数，重复缺文件／符号错误后回到正值基线；不放宽此 oracle 来接受未经修正的路径。

## 验证与发布

- 冻结后的 569 项相关工具专项检查 PASS；SQLite C 仅进行了宿主头文件语法检查，Python 在宿主拒绝执行并保持 native NOT_RUN，未将这两项当作原生运行。
- CPython 提供者固定归档、Lean 47 份归档及父子契约输入核验 PASS。Lean 1,246 来源、150 家族、135 测试记录、107 项发现保持。
- build-tool 实际核验 30 个来源 pin、148 个来源成员及 24 个编译器成员；子审计 1,142 个来源成员，两架构 206/205 ELF 与各 62 个 binary package 重算一致。最终输入绑定与实测收据复用分别记录，完整镜像未因后续纯措辞修正重复解码。
- 全树输入验证前后与提交一致，生产内核／运行时／形式化源码未改。没有本轮 QEMU、实机或完整形式化验收；上一批完整 Python 套件的两项形式化适配错误仍未解决，本批未重跑完整套件。
- 四个 ordered-container 模块的接口／测试分层提案已形成，但新增持久映射状态及检查器变更被自动审批拒绝，要求明确授权。提案留在 ignored work；本批没有应用该变更，现有 40 个深审模块、249 个必需 UNMAPPED 及原检查门保持。

system 提交 `63f222121b8a1607f5a2b5b3dea52d09e8439711` 已推送 `origin/docs/audit-closure` 并回读一致；本批不新增 main 合并，也不关闭完整 T00。详细收据路径均相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/audit-boundary-integration/20261013T205713.855877Z/summary.json` | `cc84d86cb62e10a9521cb22573f9e969ba3404abc7a1de85800de0117a12614b` |
| 同目录 `commit-binding.json` | `0ac6e67b0db1a15e57f4c527e717af9106516eddf8cf016f1b2b6992eee11aab` |
| `artifacts/lean-provider-activation/20261013T204928.820855Z/source/summary.json` | `0dbb200894364d71a99d396c66e60f09ce250fe737c138124803ad62a8bf29ef` |

## 下一步

继续按[有限交付组](../../../plans/archive/system.md#t00-审阅粒度与有限交付)关闭配置、依赖、许可和平台接口的真实未知项，复用本批已关闭的三项责任。已定义的原生实现／测试回到所属后续任务。标准库分层状态提案等待所需明确授权，不以新标签关闭共享解释器依赖或完整生态要求。每批完成适用验证后先提交推送。

# Texinfo 测试提供库与平台审阅边界

日期：2026-10-13（America/Los_Angeles）。接续[宿主 DBM 与编译参数](2026-10-13-host-dbm-compiler-flags.md)，按[有限交付](../../../plans/archive/system.md#t00-审阅粒度与有限交付)补齐已选择的测试执行依赖，同时修正仍将通用算法或未选开发环境作为前置的审阅描述。M07/T00、M14/T00 保持 IN PROGRESS / QUALIFIED；M08/T00 已启用本地实现保持 COMPLETE / PASS；E03、E05/E06 暂缓。

## 本批交付

- Texinfo 已选 `--enable-tp-tests` 的两个入口 Data::Compare、Test::Deep，共固定六个外部发行版：Data::Compare 1.29、Test::Deep 1.205、Clone 0.51、File::Find::Rule 0.35、Number::Compare 0.03、Text::Glob 0.11。核对 30 条 configure/build/runtime 必需依赖，九条未启用的自测、开发或推荐依赖保持非活动；核心提供者复用 Perl 5.42 与 ExtUtils::MakeMaker 7.76。
- 六份官方发布元数据、六份归档、79 个配置／模块／源码／许可成员建立字节对应；增加 15 个 Perl 核心源成员，普通宿主来源成员合计 219，提供者矩阵 12 行。固定版本满足对应最低版本的比较已经审阅，不宣称实现通用 CPAN 版本求解器。
- `Data::Compare ()` 不导入或扫描插件，但仍加载 Clone XS 与 File::Find::Rule；`Test::Deep ()` 仍构造 Test::Builder。Clone 的 XSLoader、同一 Perl CORE／Config、头文件和编译器边界明确；MakeMaker 对 B::COW 的相关诊断不自动安装依赖或运行提供库自测。实际配置／构建、加载路径与 TAP 执行仍 NOT_RUN，广义生成对象归属和其他已选工具缺口仍开放。
- Cargo、Python 包构建和父运行时契约统一为：完整追踪所选依赖、配置、来源／许可、平台接口及适用测试；深入审查自研／修改的移植代码和相关 ABI／FFI、unsafe、并发、所有权及错误处理。固定的成熟上游通用算法作为明确的信任依赖，不要求逐函数重审。所选测试的真实执行依赖保留，助手自身的测试、未选 vendor 套件和整组 dev／CI 不自动成为新验收根。
- 保留全部 34 个已选 pip/vendor 测试及实际 collection／fixture 路径；文档环境仅在选择实际文档构建时纳入。已有平台 CA 来源直接复用；尚未明确的 OpenSSL 配置、认证更新／回滚／时间和上下文代次仍开放。已明确但未实现的适配与实际目标运行分别交给后续实现验收，不以此重开来源选型。

## 验证与发布

372 项适用工具测试 PASS：宿主工具 51、seed 50、target 8、engine 31、Cargo 61、Cargo graph 49、jobserver 27、解析收据 36、Python packaging 19、backend 33、metadata 7。Texinfo 新增 12 项专项检查包含实际六份元数据／归档及重复规范化归档成员的拒绝。来源核验覆盖 219 个宿主成员、25 个既有 DBM／crypt 成员、79 个 Texinfo 提供库成员及 seed 的 1,142 个来源成员；OCI 镜像字节未重扫。

首轮 Cargo 检查因旧收据绑定旧脚本身份而失败。保持检查器规则不变，真实重跑一次受控离线 metadata，生成锁和两种 Linux 过滤后的依赖／特性结果保持一致；没有执行上游 build script 或测试。旧输出保存在新产物的 `previous-record/`，原历史产物保持。最终复验通过，`fastrand_own_tests` 原始字节、已选根及版本不变。排版恢复后另核对 JSON 语义与父绑定，并重新运行 Cargo 来源门；输入未变的宿主和 Python 检查复用首轮结果。

独立复核通过；1,295 个仓库输入与提交 Git blob 一致，工作区干净。system 提交 `5ec71344c874dc681c9e266e6d2b2c81c234fa10` 已推送 `origin/docs/audit-closure`，远端回读一致。本批没有新增 main 合并，没有内核／架构／固件／形式化源码变化，也没有 QEMU、Pi 5、完整 sysroot 或原生应用验收。

以下路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/audit-texinfo-scope-integration/20261013T221003.154228Z/summary.json` | `f4e666a2ea96c8913a2dde4e0541998ca36aa6e2b09684d71b544bebc908b683` |
| 同目录 `commit-binding.json` | `bf6bc466b60fb748181a0a558b2adaeb353626c485e49f21b7d5a2aa0c5cf722` |
| `artifacts/audit-texinfo-scope-integration/20261013T220513.520144Z/host-sources.json` | `fde3dfd39eab98366b89050d118f7223957d48cf2ab27decac0538dac9b658f5` |
| `artifacts/runtime-cargo-resolution/scope-refresh-20261013T220715Z/run.json` | `376d23060cd94048d979271b80c85b8264ec43a294243f9ec1df066c364187e2` |
| `artifacts/runtime-cargo-audit/20261013T221003.154228Z/summary.json` | `4b209646a8b79d5f3c1026502f36e6ff8a9e4f149d01fb1ee37116dd64777140` |

CPython 标准库仍为 40 个已映射／249 个必需未映射模块，分层状态提案未应用；provider 保持九项 AUDIT_OPEN 和 SQLite 扩展测试 SPECIFIED_NOT_RUN，实际目标执行均 NOT_RUN。此前完整工具套件的两项形式化适配错误仍未解决，本批未重跑完整套件，`formal_acceptance=false`。上述局部通过不表示完整 T00 已关闭。

## 下一条依赖

继续按有限缺口表处理真实未知项；可先复用固定 CA 数据与 OpenSSL 来源，明确默认存储／哈希目录生成接口、错误处理、更新权限及对应测试责任。实际安装和 TLS 运行归后续实现验收。其他必需 HOST／TARGET 配置、来源／许可和 PAL 测试映射继续具名保留；不重新审阅上游密码算法或递归扩大测试生态。

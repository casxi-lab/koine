# 宿主配置、Lean 编译器选择与平台 CA 数据

日期：2026-10-13（America/Los_Angeles）。接续[来源选择与扩展契约](2026-10-13-provider-selection-fixture.md)，只处理实际配置、来源和平台接口边界。M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED；M08/T00 当前已启用本地实现范围保持 COMPLETE / PASS；E03、E05/E06 暂缓。

## 本批交付

| 范围 | 已明确的责任 | 仍需完成 |
| --- | --- | --- |
| M07/T00：宿主可选提供库配置 | sed、Guile、Perl、gettext 的十项激活／输出契约；绑定固定源码中的配置开关、环境变量、扫描规则、通知和相关测试边界 | 实际受控构建未运行；Perl DBM／crypt 的精确提供库、所选对象与嵌入材料的许可归属仍开放 |
| M14/T00：Lean C 编译器选择 | 所选 bundled zstd 的 C／汇编调用、cc 变量优先级、wrapper／路径／空值规则，以及 macOS 交叉和设备本地两个配置；复用公共 LLVM／glibc／Rust 来源 | 编译器标志、SDK 准入实现及真实构建／测试仍需后续交付；未审选中提供库和测试辅助依赖仍开放 |
| M07/T00、M14/T00：系统 CA 来源 | 明确选择未修改的 certifi 2026.6.17 发布 PEM，独立于 pip；源码包与固定 Git revision 中的 PEM／LICENSE／README 一致，生成器可重复输出完整数据和清单 | OpenSSL 原生配置、hashed CApath 的生成工具、认证更新的 key／协议／存储绑定仍开放；目标安装、TLS 与更新验收 NOT_RUN |

宿主配置保留实际生成器所需模块。Perl 的 54 个 XS 来源目录、47 个 Linux 候选和 7 个非活动平台项是源码库存，不代表 configure 最终产物或完整 API 审查。Guile 的终端探针无虚构的禁用开关；受控搜索路径和生成值拒绝检查仍是待实现构建义务。归一化输出检查不证明原始配置文件的来源或执行结果。

Lean 的完整原生配置要求 `target_env=gnu`；旧图中的空值仅保留为历史投影。两种必需 HOST 配置均重新静态推导，仍为 43 个节点、55 条边，feature 与选中关系一致；不冒充 Cargo 的实际构建输出。所选调用不启用 C++／CUDA，不自动扩大到未消费分支。

CA 生成器读取源归档数据，不运行 certifi、上游生成器或宿主 trust 配置。输出为原样 PEM、通知和 118 个证书字节指纹；这不证明 X.509 或证书策略正确。固定上游根纳入政策属于明确的信任依赖，不递归重建其历史。OpenSSL 默认路径设置可在没有可用根时返回成功，故目标验收必须检查实际根和成功／失败握手；每个 SSL context 应保留一致代次，单纯替换 symlink 不能保证 lazy CApath 与已加载根一致。

## 验证和发布

- 607 项相关工具测试 PASS：CA 10、CPython provider 17、Lean 458、宿主工具 33、seed 50、target 8、engine 31。
- 实际来源回读 PASS：宿主工具 192 个成员及既有 seed 的 1,142 个来源成员；本批未重扫 OCI 镜像字节，`image_bytes=NOT_CHECKED`。Lean 47 份归档、CPython 提供者和父契约核验通过。
- CA 两次生成的四个输出文件完全一致，未写入 Mac 系统 trust store 或 Pi 5。
- 1,295 个仓库输入在集成验证前后与提交一致；内核、架构、固件、形式化和 Cargo 源输入无本批变化。独立复核覆盖配置边界及本地 CA helper 的精确源码加载。
- 没有新增 QEMU、Pi 5、原生运行或完整形式化验收。上一批完整 Python 回归的两项形式化适配错误仍未解决，本批没有重跑完整套件。
- 标准库持久映射状态及检查器未改：仍为 40 个深审模块、249 个必需 UNMAPPED。此前分层状态提案的自动审批拒绝及待明确授权边界继续保留，详见[前批记录](2026-10-13-provider-selection-fixture.md)。当前来源／配置工作不依赖该提案批准。

system 提交 `33214e47f61c777bedff02da63345a5ce57eee54` 已推送 `origin/docs/audit-closure`，远端读回一致，工作区干净。本批不新增 main 合并，也不授予完整 T00 结案。以下路径均相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/audit-tool-ca-integration/20261013T212232.274639Z/summary.json` | `85d3a648b9ef3b1bb0fccfa133a944b8a80398e66ebbae61031d9b06d0c6adb9` |
| 同目录 `commit-binding.json` | `87faf0d95c9b9535dd845e19b3312a0cfed0f5723c4ba1baf66995926e67e49d` |
| 同目录 `lean-source/summary.json` | `eab526e712d72dbc408c261bfb9dd7014e1382fe5421e519b7673e7796a5f733` |
| `artifacts/runtime-host-provider-configuration/20261013T211943.146989Z/sources.json` | `194c22961677fa637d13011fc2d5a5f5aeeb2851e81ada154d5fdd6e346a831f` |
| 同目录 `focused.json` | `3f175d2325db678ccbbbd0eb8143e779ceb8c3edfa2bb02815b74b4c110f401c` |
| `artifacts/native-ca-bundle/20261013T211459.089638Z/repeatability.json` | `5f41182edcb4b6ea2801039726825818c81180c755e00d67b750f4baf013263f` |
| `artifacts/cpython-provider-audit/20261013T212234.354674Z/summary.json` | `321d6055963444d70fb5fc7d2d7682f560648d3c2b13b9bb0f731900a48ec642` |

首次宿主专项验证保留了三项旧反向哈希绑定拒绝，刷新对应父输入后同一冻结四文件的 33 项全部通过。CA 初始修订中的测试夹具不完整和输入／路径审查问题已修正，最终收据只对应上列提交；Lean 既有字节码缓存导致的一次失败也保留，最终直接测试对应冻结源码。没有通过降低测试要求消除失败。

## 下一步

按[有限交付定义](../../../plans/archive/system.md#t00-审阅粒度与有限交付)处理仍未知的依赖提供者、配置、来源／许可和平台接口；上述已明确责任直接复用。实际构建、原生测试与平台实现保持对应后续任务归属。完整生态目标保留，但平台无关算法不逐函数重审，测试辅助库的全部测试与历史工具链不自动递归进入审计。

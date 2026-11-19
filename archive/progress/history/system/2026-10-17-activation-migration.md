# 共享组激活依赖：输入拒绝修复与规格迁移

本批继续 [共享组故障／取消](2026-10-16-shared-group-stop.md) 的直接依赖，未扩展到无关生态审计。system 实现提交 `bfabae935232c0f29aaf786a5653b6ddb294d782` 已推送并回读 `feat/shared-group-stop`；协调使用已授权的 `docs/shared-group-stop`。状态仍为 **RUNTIME_VALIDATED_FORMAL_OPEN**，不关闭 M08 或形式化功能门。

## 独立规格与生产修复

`verification/group-stop/activation-migration.md` 定义拟议 `SYS-ACTIVATION-MIGRATION-001` v1，覆盖 `activate`、`activate_on` 的所有可表示 pool／handle、64 位容量、全部 256 个原始 CPU 值及计数边界。普通拒绝不得 panic，错误必须保持整个 pool；错误先后次序、owner 全 key 与存活状态、成功字段 frame、最大 serial 成功一次后变为零耗尽均明确。

独立审阅后按该规格先复现：39 项聚焦检查中 19 PASS、20 FAIL，发现 owner 缺失／越界 panic、错误 owner key 被接受，以及非法 CPU 索引 panic。生产修复仅在 `activate_inner` 增加索引前范围检查，并复用完整 process identity 查找；owner 查找失败统一为 `InvalidState`，保留两入口原有 identity／Busy 优先级和 serial 规则。最终增加一个 raw CPU 与 serial=0 优先级检查，共 40 PASS。所有 0–255 CPU 值已枚举，4 个合法成功、252 个非法拒绝。

旧 scalar OW-13 的完整输入域与新语义不同。新规格要求独立全域精化，再通过明确 alpha 投影证明兼容：旧拒绝分支不加 owner／serial 前提，旧成功分支才要求 owner 有效且 serial 非零。旧契约、定理、负例、冻结 baseline 和策略均未修改。`quiesce_on` 任意收据总性与跨生命周期 serial 保持仍是独立 OPEN 义务。

直接并发复核只修改 resource 激活论证，更新 resource 的两个实际源／测试指纹和 safe-consumers 共用测试文件指纹。唯一传递更新为 supervisor 对 resource 文档的绑定；其所引用的 resource-owner-publication 整条记录、生产支持源码与 anchors 均未变。20 份绑定均有效，静态共享声明仍为 146。人工结论保持 CONDITIONAL_MANUAL_REVIEW，whole_kernel 为 INCOMPLETE；空 opaque 表的测试 frame 不冒充任意已填充表的通用证明。

## 当前候选验证

| 检查 | 结果 |
| --- | --- |
| 完整 Rust library | 1,064 PASS，0 FAILED，6 既有 ignored |
| 最终聚焦激活回归 | 40 PASS；修复前反例另存 |
| 并行协议套件／上下文协议 | 43／24 PASS |
| 新诊断工具反例 | 27 PASS |
| 栈分析器／并发绑定检查器／静态清单检查器 | 5／18／2 PASS |
| 格式、主机及 SMP 目标 clippy、用户镜像与内核构建 | PASS |
| 共享 fault／cancel，1/2/4 核 × 两种 TCG × 三轮 | 18／18 次启动 PASS |
| 普通共享退出／私有停止／私有退休 | 6／4／6 次启动 PASS |
| 当前源码、ELF、build、协议检查器绑定 | 52 次新启动全部匹配 |
| 20 份并发清单／146 项声明／15 个改动 Markdown 本地路径／空白 | PASS，限定机械范围 |

本批使用重新构建的候选，不把前批 52 次运行沿用为新源码验收。目标 lint 首次因用户镜像指纹过期拒绝，按仓库构建流程重建后通过；主机 lint 的测试元组复杂度改用 test-only 别名解决，未加 lint 抑制。限定栈直接链仍为前台 54,864／59,312、异常 5,456／9,280 字节；结论 REVIEW_REQUIRED，完整最坏界 NOT_PROVEN。Pi 5、弱内存及性能验收未新增。

## 工具与证明边界

诊断 pilot 新增实际 `new/activate/activate_on` 根，并支持显式选择 system 安装 bundle 与精确 SHA-256。运行前后完整校验工具安装，核对实际源文件字节、精确根身份与透明本地 body；选中的 Option 依赖如实际到达则必须有透明 body。工具选择／输出边界、提取失败、缺失产物、输入漂移和公理库存都有拒绝反例。Helper 必须产生非空 `.olean`，工具成功退出本身不代表证明成功。27 项工具测试使用测试夹具，不代表当前 activation 已实际提取或精化。

前次工具准备会话消失后，原 BUILDING 收据保持不动并记录中断；在独立 `work/formal-20261017` 开始一次冷构建。此源码提交时 bootstrap 仍在进行，Charon 和 full-MIR 已完成，opam／Aeneas 后续尚未完成；资格与封存尚未运行，不能使用为合格安装。控制器仅在各前序真实成功时进入 qualify、seal。原始恢复记录在 `artifacts/formal/tool-recovery/20261017-cold/`，实时状态从该目录复核。

当前 `check-formal.py check` 为 METADATA_ONLY；feature check 仍因 `Ambiguous or changed proven signature: pub fn activate(` 而 REJECTED。完整 required run 本批未在工具重建中重跑；前次拒绝收据保留。前批五个 Owner helper 引理为原快照上的 UNQUALIFIED 历史结果，本批不新增功能证明接受。15 项父义务、全域激活精化、旧／新兼容、初始化／生命周期保持、真实调用组合及并发／机器层均继续 OPEN。

下一步先完成工具资格／封存，再用精确 bundle 对八组实际根重新提取、审查未知依赖并类型检查；初始化、inner 和两个公开入口分层证明，兼容关系另证。有效源码负控必须先成功翻译和类型检查，再在指定定理失败。工具失败不能充当语义反例，未证明软件不能列为新增 TCB。

## 诊断工具后续拒绝边界

后续 system 提交 `91d99560ac14fe194a0ec4d5d3e86f905097b90d` 已推送并回读同一工作分支，仅修改 pilot 和其测试。审查补出两种失效模式：LLBC 的 `has_errors` 缺失／null／0 曾按无错误处理，输出位于 `src` 内曾先建目录再递归复制源树。新增反例先复现 4 项失败，修复后 31 项工具测试全部通过；现在要求明确布尔 false，并在任何目录创建前拒绝生产源树内输出。

独立证据位于 `artifacts/activation-migration/20261017/pilot-llbc-flag/`，保留 before／after 日志和输入哈希及 `commit-binding.json`，未覆盖本批原始收据。新提交逐项核对了既有五组 QEMU 的源码与检查器输入，全部仍相同；它没有修改内核或工具资格绑定的源码输入，也没有通过重复运行原矩阵扩张结论。

## 激活依赖映射增补

system 提交 `5b557a65e0ab628f6c33e526bc73039753e94d41` 已推送并精确回读 `feat/shared-group-stop`，仅修改 group-stop 的 README 和 obligations.json。原 15 项父义务除新增 child 引用外逐字段不变，GS-01–07 与原有边界亦不变；新增六个 OPEN 子依赖，分别连接实际构造、完整激活入口、派发失败处理、分阶段收据关系、serial 生命周期和旧／新兼容。它们不是新增已注册 target 或证明结果。

独立审查核对真实创建／发布链与实际派发调用：失败撤回保留 reserve 已消耗的 Owner generation；complete 清除 ObjectPool activation 和 CPU 引用后，Fixed 的 Dispatch 及未结算 grant 继续保留；pool-wide activation serial 与 per-owner dispatch counter 不要求数值相等。审查还补充同一 pool 在 reap 后重新创建／准入时必须保持 serial，并明确 reset-on-recreate 的负例意图。

机械检查确认 15 个父项与六个子项全 OPEN、双向引用完整、依赖图无环、所有列出的源路径存在、README 六个本地路径有效及空白检查通过；实际符号对应由独立语义审查确认，不从路径检查推出。旧 OW-13 的固定提交及原契约／证明／实现 blob 均有 SHA-256 绑定。此批不改生产源码、冻结 baseline、正式 targets／policy 或工具资格输入，沿用上一源码候选的运行证据，不新增 Rust／QEMU 或形式化验收。

收据位于 `artifacts/activation-migration/20261017/dependency-map/`：`metadata-check.json` SHA-256 为 `7ce9bb725966b249568c13f0dbfd72ff26622cbef87d42105e40332956036c9f`，`independent-review.json` 为 `aa13cc4020b5b51b295d4afb4e5ec8d43532b3313ccd83099b84d4418ae413b3`；同目录保存检查脚本和精确远端 `commit-binding.json`。提交时独立冷工具构建仍运行于原会话，资格与封存尚未完成；本映射没有将任何未证明软件依赖移入 TCB。

## 精确证据

以下相对路径均位于 system `shared-group-stop` 工作树：

- 聚合 `artifacts/activation-migration/20261017/summary.json`；SHA-256 `aa6117c8a6c3c339596ecc3347eeae80b9604e9a05ad017b81bc80e4209edcb9`，绑定 1,495 个输入；提交前全部与暂存 Git blob 一致。
- ELF SHA-256 `605a54868bb9d1e02a32760e065b0e71018c7f0a12b926e849df1f37b0343b3f`。
- 五组 `artifacts/qemu-parallel/` 目录：`20261017T230401.872035Z`、`20261017T230413.958335Z`、`20261017T230426.495679Z`、`20261017T230430.826426Z`、`20261017T230434.310359Z`。
- 同聚合目录保留 `before.json/log`、`after.json/log`、初始失败说明、全部检查日志、栈库存、`concurrency-delta.json` 和 `concurrency-bindings/`。
- `commit-binding.json` 记录实现提交、源码一致性及精确远端回读。

M07/T00、M14/T00 仍由另一工作线并行推进且未完成，最终生态范围不缩减；本批没有 main 合并、硬件操作或 Linear 同步。

后续工具资格、当前八组实际提取及 required 执行见 [工具与源码记录](2026-10-17-qualified-group-stop-tools.md)；本页上述各批原结果和输入身份保留。

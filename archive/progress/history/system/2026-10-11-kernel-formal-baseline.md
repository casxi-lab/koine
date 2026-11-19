# 内核形式化主线与首阶段验收

日期：2026-10-11（America/Los_Angeles；原始收据使用 UTC 2026-10-12）。用户确认将 casxi-system 形式化作为未来构建主要目标。采用 [ADR-0008](../../../../docs/decisions/0008-kernel-formal-verification.md) 与 [形式化契约](../../../../docs/architecture/kernel-formal-verification.md)，新增 [System 计划](../../../plans/archive/system.md) 的 M15–M19，共 27 项任务；当前状态以 [项目页](../../archive/system.md) 为准。本记录覆盖本地规划与证明门，不表示整个内核已经证明。

编排修订：此前本地把“独立编号”误解成一个里程碑；用户澄清后，正式采用形式化专用序列 `system/V00–V04`，五个里程碑分别验收并与功能路线并行，随 System 进展继续扩展后续 V 编号。本记录的旧 M15–M19 仅保留早一轮身份，映射见 [迁移记录](../../../plans/id-migration.md#内核形式化独立里程碑)。27 项任务与证明结果保持，当前状态读项目页。

## 工作树与源码身份

- system：`projects/calculator/worktrees/casxi-system/lean-wait-refinement`，分支 `verify/lean-wait-refinement`，基线 `cd84fa9b4304c9e1e13afef2c754921678ae86eb`。保留等待试点的 Rust/Lean 未提交改动，本轮新增本地门与维护文档。
- build：`projects/calculator/worktrees/casxi-build/kernel-formal-roadmap`，分支 `docs/kernel-formal-roadmap`，基线 `8f1a61d42a5ba10e8eba29dd575efa958aee5b2a`。主 checkout 和其他工作树未切换或合入。
- system 主 checkout 已有较新的 CRT/TLS/装载/执行变更 `23714d02a88f34addc157b4a82b0ad51c917bc68`。与试点基线比较，对象、权限、等待、IPC、SMP、调度、内存和架构的已提交源未变；仍不能把试点全量回归声明为当前 CRT 主线的集成验证。合并候选必须重新验收。最终只读检查还发现主 checkout 正在进行授权堆/执行区域等未提交修改；本轮未触碰这些文件，提交差异核对不代表这些进行中的变化已受试点覆盖。
- Repository 卷挂载正常，UUID 为 `B0E9EBA3-EBA4-4108-B040-4DBD1592F848`。生产源留在外置盘；沿用已核验的 `/private/tmp/casxi-wait-formal` 工具与缓存，通过 `work/formal/staging` 引用。该安排不宣称外置盘先前长延迟的物理原因已经修复。

本轮没有提交、合并、推送、更新 Linear、部署镜像或操作 Pi 5。

## 已实现的本地门

system 的 `verification/targets.json` 将实际 wait core 登记为第一个 required 目标，列出生产源、证明与提取输入、四个实际提取根、生成模块、13 项关键公开义务、工具与公理边界、未证明的集成路径。`scripts/check-formal.py` 提供三个互相区分的入口：

- `check` 检查元数据、相对审查基线的变更和契约迁移，结果仅为 METADATA_ONLY。
- `run` 必须调用实际 runner，重新提取 Rust/LLBC、生成 Lean、重建自有证明并审计定理公理；只有本次新收据完整、所有输入与日志身份匹配才通过。
- `receipt` 显式复核指定已有收据与当前源/工具/产物一致，不冒充新执行或认证证书。

默认与 HEAD 的已提交 registry 比较；分支验收应指定真正审查基线。required 目标删除/降级、输入或义务缩减、声明/TCB/排除项变化均拒绝静默准入，需单独迁移和语义评审。脚本不能自动识别把定理陈述改成平凡命题；独立审查仍是必要边界。当前位置清单包含全部 `src/**/*.rs` 中的测试和 EL0 文件、排除汇编，不能计算特权内核或行/函数证明覆盖率。

系统 README、贡献规则、测试说明及 `docs/formal-verification.md` 已把完整证明门纳入相关变更的验收要求。当前仅支持已经验证的 macOS ARM64 工具布局；新增目标需要明确实现后端。bootstrap、远端 CI 和分支保护没有配置，M15/T02 保持未验收。

## 验证记录

最终完整门 PASS：`artifacts/formal/gates/20261012T015222Z/gate-result.json` 的状态为 REQUIRED_TARGETS_VERIFIED，明确 `whole_kernel_proved=false`。新证明收据 `artifacts/formal/runs/20261012T015229Z-7b273488/receipt.json`，SHA-256 `31085f730a3db1d7d4a8161473bd9cb7094e7e8c700e4f2ac3f00c773a8c7143`，绑定 785 个当前源文件，六个阶段全部 SUCCESS；13 项关键义务完整，36 个定理公理审计通过。

- 23 项门控测试 PASS，覆盖旧/篡改收据、缺证明/阶段/工具、空目标/降级/删除、显式及默认基线下的契约收缩、新增 TCB、提取根/生成模块和真实 Lean 命令身份不一致、子进程退出零却无新证据。隔离 fixtures 是脚本验收，不是 Rust 正确性证明。
- 独立只读审查发现并修复默认 HEAD 契约比较缺失，以及 Lean build/audit 命令 argv/cwd 校验缺失；复核确认两项关闭。修复后重新运行完整证明，未使用早一轮结果冒充当前 PASS。
- 本次实际源码没有新增 Rust/Lean 修改；重查 524 个普通回归输入以及负例涉及的 wait core 与三份证明均与原验收完全一致。沿用下述精确范围的 Rust/QEMU 和语义变异证据，不声称本轮重新运行这些测试。
- 对最终新收据单独复核返回零并通过；旧试点收据返回 1 / REJECTED，原因为源集合或内容已变化。完整原始输出保存在同一 gate 目录的 `current-receipt.log`、`stale-receipt.log` 和 `final-checks.json`。聚合状态 `artifacts/formal/status.json`（SHA-256 `20253efd13bf657df1e691c196cc907bdec9f7e837e1c33c9c09017d70926483`）保留前一试点状态的历史副本。
- 新增 Python 语法、空白和 119 处已改 Markdown 本地链接检查 PASS。build 文档检查通过 120 份 Markdown、687 个链接、20 个里程碑和 88 个任务的全局约束；最后状态写回后再次检查。

M15/T00 和 T01 按其范围 COMPLETE / PASS；M15 整体仍为 IN PROGRESS / QUALIFIED。T03/T04 只有提取探测，M15/T02、T05 以及 M16–M19 的证明和集成门仍开放。

早一轮完整运行 `artifacts/formal/runs/20261012T015036Z-e3c1738b/receipt.json` 已通过实际提取、生成、构建、公理及源稳定性检查；其 SHA-256 为 `4891785a7ab167bd98f0983700c190a093417c77441d0ab1ab7c0139062d8c34`。之后独立审阅要求补齐默认基线与 Lean 命令身份校验，因此这份记录只保留为历史，不代替最终修改后的新收据。

## 沿用的等待试点证据

此前完整证明 `artifacts/formal/runs/20261012T013424Z-88970cb0/receipt.json` 的 SHA-256 为 `88d75442e95fe9cbc36c23a3dd8768314647622e88b3223ec70523d66384802b`。实际私有 `src/objects/wait_state.rs` 被 ObjectPool 生产路径调用，经 Charon/Aeneas 提取后，四个操作对所有输入值状态的结果等式、错误行为、首赢家/一次消费/代次耗尽及有限核心轨迹精化通过。无复活结论带有可达不变量和终态前提，不涵盖外层生命周期的全部动作。

36 个手写定理的依赖只有 `propext`、`Classical.choice`、`Quot.sound`，没有 `sorry` 或新增自定义语义公理。固定工具为 Lean 4.31.0、Aeneas `d119a474f852781f8ae88a85424f2f8ba8407b82`、Charon `798016509139eb51f0d764645f76d068d34ba5f6`、Rust nightly-2026-09-17；精确二进制、归档、后端与依赖摘要留在回执。

实际源码变异的负例：`artifacts/formal/negative/20261012T012901Z-generation-3a6f5f/receipt.json`，SHA-256 `a506bafc549091b5757885de4fef9a0925d03b4923e64e5ccb826d153c361d5f`。仅在隔离副本中反转代次比较；提取、生成、导入及投影均成功，原 `complete_refines` 在预期目标处失败。生产源和证明未为负例修改；没有把缺工具或翻译失败冒充反例。

普通实现回归来自 `artifacts/wait-refinement-validation/resumed-20261012T011352Z/`：848 Rust 测试 PASS、6 项既有固件夹具显式忽略；主机/目标 lint、目标构建与 ELF 检查 PASS。QEMU `artifacts/qemu-waits/20261012T012140.576534Z-virt/summary.json` 三次启动、六轮等待场景 PASS。该镜像 ELF SHA-256 为 `38cdabd08afd8ba8be61a0c6314f2065d908ef84634e7d01ec96fd35172234c9`。这些只属于试点候选；本轮没有重新运行硬件，也不继承其他 CRT 候选的物理验收。

## 下一证明切片的实际提取探测

`artifacts/formal/object-extraction/probe-20261012T014342Z-41b482/receipt.json`（SHA-256 `aea37b773f7bc6dc13d80e1457149ffe42ddb71327ce1244e7a972b2ba466a98`）的状态为 EXTRACTED_GENERATED_COMPILED_NOT_PROVED。真实 `objects/mod.rs` 的私有 `Thread::{new,wait_state,apply_wait_state}` 与 `ObjectPool::{thread_key_index,thread_index}` 可直接提取；真实根匹配、函数体透明，生成了完整 Thread/ObjectPool（含 const-generic 数组），Lean 编译通过。没有新增生产重构，也没有公开权限构造器。

Thread adapter 探测没有 opaque 函数；身份查找使用八项工具 builtin 模型，生成 Lean 无 axiom/opaque/admission。四条 Rust 未使用重导出警告保留，Lean 无警告；源与工具前后哈希稳定。这是 M15/T03/T04 的技术前置探测，尚无初始化、frame、身份拒绝或 wrapper 定理，不关闭任务。

下一轮先证明真实构造初态、snapshot/apply 往返与其他字段保持；错误原子性由实际 wrappers 证明，再扩大到身份/权限、全表计数和生命周期。M15/T02 的干净工具环境与 CI 可并行，但 M15 关闭需要两条链分别完成。M16 顺序组合、M17 架构安全、M18 实际 SMP、M19 二进制对应与发布声明均保持独立验收。

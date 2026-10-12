# 形式化开发批准后的持续推进

日期：2026-10-12。用户批准既有提案，授权必要时合入 main，并要求推进工程门、真实等待调用证明、独立 V06 和提前低层可行性。任务当前状态仅见 [System 项目页](../../projects/system.md)，关闭标准见 [System 计划](../../../plans/system.md)。

## 已批准基线

- casxi-system `cb2a8d7`（`verify/lean-wait-refinement`）：提交此前实际通过的 required、REF-01–07、OW-01–08、功能准入与 Lake 工程。提交前 841 项 source snapshot 与此前最终 required 收据一致；本次提交不是新运行收据。历史证据见 [流程验收](2026-10-11-proof-development.md)。
- casxi-build `2d8a929`（`docs/kernel-formal-roadmap`）：提交流程规范、等待提案、模板、V00–V06 定义及已有验收记录。提交前文档检查 127 Markdown / 758 links / 51 anchors，10 项文档检查器回归及 diff 检查通过。
- REF 与 OW 固定补丁中的单空格行是 unified diff 的空白上下文标记；已核对 patch SHA、解析及新增 payload 无尾随空白，保持原字节，不为格式检查改变受审工具补丁。

以上提交冻结已有成果，不重新编号或重复宣称关闭 V05/V06。规范、提案与联合验收规则继续位于 build；契约、证明、覆盖登记和执行工具继续位于 system。

## 本轮范围与独立规格

1. V00/T02：把本机临时路径绑定的工具转成固定来源/配方、隔离安装与资格回归，再在真实 GitHub Actions 执行。安装成功、工作流文件存在与真实通过分开。
2. V00/T04 和 V00/T05 首个扩展：新增 [SYS-AUTH-001](../../../docs/proposals/object-authority-lifecycle.md)，通用位集、句柄衰减、观察权限、空池初始化、四类资源计数和 activate 元数据；保留 WAIT-R01–08。完整 create/stop/quiesce/finish/reap 与跨表不变量仍须后续证明，不能靠部分切片关闭 T05。
3. V06：复用已交付流程；新增义务必须登记并通过真实证明、负例与准入，不新增重复的工具安装任务。
4. V03/T06 和 V04/T00：在真实原语与最新开发分支的 guard/publication/CPU-local 设计上探测 Aeneas 和固定机器语义工具。外部原子公理、未支持汇编或解码失败不是证明通过。

新提案在新增结果验收前固定契约。初步审查未确认生产实现缺陷；如后续发现，按预期功能修复生产实现，不削弱合同或扩大 TCB。逐项结果在发生后补录。

## 集成与证据边界

本轮只读核实 GitHub 仓库为私有、当前角色 ADMIN、Actions 启用；system main `4d9ac9f535c0465b21d1a9053061c6151aa95475` 尚无保护。形式化分支的原基线在 main 之后含 43 个既有功能提交，不能把形式化 PR 描述成只改证明而静默合入整段祖先。先针对精确候选执行 CI，必要合并另记录实际祖先范围与验收，用户的条件合并授权保持有效。

最新功能开发 checkout `feat/runtime-foundations@c214bb654dacd0c3a4ae962b4b7ebabe31095c71` 已有更新的 SMP 设计/实现；该工作树只读用于探测，不把其成绩或源身份与本证明候选混为一体。新收据必须绑定各自精确源码、工具和制品，历史本机/QEMU/硬件成绩不自动继承。

## 提前低层可行性与设计验收

- 冻结探测收据：system `artifacts/formal/low-level/20261012T081329.841898Z/receipt.json`，SHA-256 `8520be4d9eb766bd7de1d809b4b9ecf53d91ee60ce2d04f3882c8e9d134cff3e`；实际执行 08:13:29–08:14:33 UTC。原执行目录标签误用未来时间，归档改用真实开始时间；收据字节及原命令路径保持，168 项相对制品哈希均核对。
- `FEASIBILITY_SCOPED_WITH_GAPS`，`formal_acceptance=false`；`--require-proof` 实际返回 2，严格保留未关闭结果。16 项源码与 67 项工具输入前后一致。LNSym 固定 `5c05220ff970e3bdd7813ad0c9ef3741522c8b92`，其原始 59 个模块编译成功。
- 实际编译所得连续三条寄存器复制指令形成 7 个 Lean 定理，覆盖 SP/FP/LR 到 x9/x10/x11、其余寄存器/内存/状态 frame 与 PC+12。将实际 Rust asm 的 x29 改成 x28 后，目标对象和 opcode 模块仍生成、类型检查成功，冻结寄存器契约拒绝；未外推 Rust tuple ABI、函数前后序、最终链接或硬件。
- 13 个 DAIF/acquire-release/exclusive 指令实例仍不受固定解码器支持；3 个阳性 opcode 对照成立。实际 IRQ/lease、默认与透明原子提取、最新 transaction/publication 共五项探测分别暴露 inline asm、未知原子声明、intrinsic 和 raw-pointer 边界。Aeneas 退出 0 但留下外部公理仍自动拒绝，未添加可信原子公理以通过。
- 新增 13 项探测器测试通过；实际生产 Rust 未修改。被取样的开发分支从 `c214bb6` 推进至 `820c8ea` 时，所选六份 SMP 源文件仍逐字一致，记录原固定版与实际 HEAD，未声称覆盖随后 IRQ 新范围。
- [低层提案](../../../docs/proposals/low-level-proof-pilot.md) 与 [研究/边界矩阵](../../../docs/research/low-level-proof-feasibility.md) 补充 25 份实际生产来源：Cargo O2/LTO/codegen1/debug2 与独立 O3 probe 的差异、QEMU/Pi 5 链接布局、ExceptionFrame/UserContext/FP-SIMD/启动和向量接口、unsafe/EL0 客户边界以及工具供应。Rust→ISA、ABI 与最终布局的对应保持后续证明或翻译验证义务，不能用临时实验 TCB 关闭。
- 独立复审据完整计划准则关闭 V04/T00 的设计契约与实际方法探测；V03/T06 因仍缺任务指定类别的真实共享或 IRQ 原语对应保持开放。V04/T01–03、整个 SMP、目标二进制和硬件均未由本结果验收。矩阵补充后文档检查为 131 Markdown / 780 links / 52 anchors，diff 检查通过；六份试点文件与收据哈希保持，未给旧收据追溯增加新输入。


## 扩展候选与可移植工具

- system 冻结并推送 `f64f308dc44fe9c86a1af56ba95913fb3df65d88`（`feat(formal): extend authority proofs and cold CI preparation`）；58 个文件变化，生产 Rust 保持不变。本次提交绑定新提案、OW-09–13、工具 bootstrap/资格、功能准入修正和低层探测；提交不是执行验收。
- [SYS-AUTH-001](../../../docs/proposals/object-authority-lifecycle.md) 的六项需求映射到实际通用权限/衰减、观察者查找、空池、四类资源引用和 activate 元数据。ObjectWait 工程包含 132 个手写定理，其中 66 个公开 required 定理；开发阶段全量正例和 14 个实际 Rust 变异通过，公理仅 `propext`、`Quot.sound`、`Classical.choice`。开发变异运行间曾有保持陈述的 tactic 调整，正式候选仍须在冻结输入下重新执行全部正负例；此处不提前验收。
- 对工具与准入作独立复审：修正资格收据跨 checkout 复用时的路径绑定，同时保留当前源文件及固定命令校验；限制真实 wrapper 的高阶 callback 为登记的 `.map_err(wait_error)`，拒绝名称遮蔽、函数值转移及未审局部定义。公开义务逐项绑定所属 required 定理。该调用检查仍是受限词法拒绝策略，不冒充 Rust 语义调用图或完整调用证明。
- 冷构建固定 Charon/Aeneas 提交、Rust nightly、Lean 4.31.0、OCaml/opam 与 118 个 opam 包，以及 GMP/pkgconf/zstd 来源；私有前缀和最小环境避免依赖历史临时安装。执行两个修补后端的九项固定资格用例，负例必须经过预期提取/类型检查后被对应定理拒绝，工具崩溃不能算通过。生成模块不手工修改，未建立工具链自身正确性证明。
- a–e 失败尝试分别保留配置、缓存 SDK、解压工具、pkg-config 命名及运行中输入变化的诊断；只清理已停止且自有的生成树，日志与失败收据保持，释放约 24.672 GiB。f 从全新空前缀启动，不能用已失败尝试或历史工具替代验收。

## 干净 checkout 准备与独立普通检查

- 新 checkout `/private/tmp/casxi-formal-clean-20261012-f64f308` 精确检出上述提交，不共享 Git hardlink；876 个源输入与候选逐字一致，manifest SHA-256 `d92573681a4a4ba6ae6aff73f94bdca7507b6d98e4f57b74e66123ba997a4919`。元数据门识别两个功能、三个 required 目标及 568 个保护输入，结果仅 `METADATA_ONLY`。
- 私有生产 Rust 安装与锁定依赖准备完成，使用仓库指定 stable 实际解析为 rustc 1.99.0 `b940084d7eb6a299eb4bfeb8e34901bc051e7ac4`、LLVM 23.1.1；主机 QEMU 11.1.2。macOS 26.5.2 ARM64、Python 3.14.8 的本地环境与 hosted CI 的 Python 3.14.7 分别记录，不声称字节一致构建。
- 九组工具/准入测试共 188 项通过，明细与日志位于该 checkout 的 `artifacts/formal/ci/local-unit-tests/receipt.json`；这些是拒绝边界和工具测试，不代替实际 Rust/Lean 运行。fmt 与 host clippy 通过。首次 target clippy 在新 checkout 因尚未生成用户程序包失败；按正式构建顺序生成包后重试通过，日志为 `local-bundle-build.log` 和 `local-target-clippy.log`。未修改生产代码或削弱检查。

## 真实 hosted CI 的执行记录

- [GitHub Actions 38226848029](https://github.com/erthoaers/casxi-system/actions/runs/38226848029) 固定候选 `f64f308`。attempt 1 因账户付款或消费限额未启动任何步骤，记录 `NOT_RUN_ACCOUNT_BLOCKED`；这不是证明失败。原始运行、作业、annotation 和收据保存于 system `artifacts/formal/ci/38226848029/`。
- 用户确认账户限制已处理后，重跑 attempt 2；09:11:38 UTC 实际启动 hosted ARM64 runner，主机和审查基线检查成功。最终运行结果在完成后追加，不能由启动日志提前声明通过。
- 用户明确当前继续使用 GitHub hosted runner，自托管 runner 迁移留待后续；本轮不部署自托管执行器。main 未合并，远端分支保护尚未部署；CI 执行、证明验收和强制合入保护是不同交付。

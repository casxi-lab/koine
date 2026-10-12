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


## 冷构建与工具资格完成

- build 的提案、生命周期分段与低层边界提交为 `9b8ffc8557a61f744ac317bf3a996a65c245682f`，已推送 `docs/kernel-formal-roadmap`。提交前文档检查 131 Markdown / 786 links / 52 anchors、diff 检查通过；未合入 main。
- 全新安装前缀 `/private/tmp/casxi-formal-cold-20261012-f` 于 08:46:32–09:20:45 UTC 完成 56 条构建命令，全部 exit 0。原始 Lean 后端 804.7 秒，独立 CoW 缓存复制 6.6 秒，适配后端随后完成；复制与重编译分别记录，不声称两个后端从互不共享的缓存独立重建。
- 九类固定资格用例在两个适配配置执行并通过完整前后身份复核，结果 `QUALIFIED_TOOLS`。封存再次完整验证后为 `QUALIFIED_INSTALLATION`，安装身份 SHA-256 `f9f1420c746694678fcd27e381c1ac48922fc28a216b875e7e3a8dd8dc13bc95`，绑定 5,748 个 source 与 89,399 个 runtime 文件。`formal_acceptance=false`：工具资格不是内核功能证明。
- 证据归档为 system `artifacts/formal/bootstrap/20261012-cold-f/`，298 文件、85,072,123 bytes；逐文件原始路径、归档路径和 SHA-256 见 `archive-manifest.json`，其 SHA-256 为 `1579a985581924e691dcecf00d5b591aaf1812fe4ae971f5017977f605b42a2a`。原/副本哈希全部相等，完整工具树留在私有前缀；证据归档不冒充可搬迁的安装。
- 后端阶段每 15 秒共 60 次进程子树资源采样，最高采样 RSS 2,613.6 MiB、最低可用磁盘 38.97 GiB；这不是严格内存峰值或可推广的性能基准。发行 Aeneas 使用包内固定 GMP，适配 translator 使用私有 native GMP；只读检查未发现 Homebrew GMP 的隐含运行依赖。
- 干净 checkout 已携带上述精确安装身份启动完整 feature 门，输出目录为 `artifacts/formal/features/20261012T092706.008402Z-b0ab7e`，required 输出为 `artifacts/formal/gates/20261012T092706.305183Z-8f76dc19`。启动不代表通过；待最外层进程 exit 0 且最终身份重验完成后另记结果。


## 超时/取消缺陷复现与旧候选停止

- 冻结候选 f64f308 的干净运行完成 wait core 和 REF 开发检查时，测得 REF baseline 193 秒、前两项 negative leaf 164/196 秒、各次父级复核约 70–80 秒。每个 REF/OW case 在执行外，还分别由即时验证、target 验证、aggregate 验证重复全量核对；共 20 个 case。假定 OW 同速，仅 required 估计约 128–148 分钟，未计所有额外开销，超过原 feature 的 120 分钟窗口；其后的 feature 再次复核与 CI 冷构建/资格也使原 180 分钟 job 上限有不足风险。这是根据已测片段的估计，不记录为已经发生的超时。
- 独立只读审查用冻结 `check-feature.run_command(timeout=1)` 实际复现两类缺陷：另开 session 的孙进程在外层超时后继续心跳；同组孙进程忽略 TERM 时，leader 提前退出使旧代码跳过 KILL。测试程序与结果为 `/private/tmp/casxi-timeout-audit/{repro.py,result.json}`，自建进程已全部清理，未干扰真实运行。
- 因此停止旧候选，修复受管进程树取消与有界总预算后重验。干净 checkout 组 9798/9810 已先冻结并记录精确身份，再清理并确认无残留；原工作树执行树 13309/15363/15368 也逐项核对并清理。旁路说明分别为干净 checkout `artifacts/formal/ci/cancelled-for-runner-repair.json`、原工作树 `work/formal/editor-refresh/20261012-f64f308/CANCELLED_FOR_RUNNER_REPAIR.json`；原证明收据不修改为成功，RUNNING/部分验证结果不视为验收。
- 先前为更新新增 Lean 模块而启动的原工作树 required，也在修复前停止，未发布新 editor 模型。原有 receipt/model/后端链接和 staging 入口均保留可恢复副本；用户 IDE 未终止。最终编辑器准备必须基于新候选在原 root 实际完成的 required 收据，不能替换 clean checkout 收据的 root 字段。
- GitHub attempt 2 于 09:52:02 UTC 取消（09:11:38 开始）；冷构建、资格/封存、生产 Rust/QEMU 工具准备实际成功，完整 proof/host/QEMU 步骤未完成。188 工具/准入测试 PASS，资格为九类共 18 个配置结果：11 PROVED、4 预期定理拒绝、2 预期不支持、1 预期命名拒绝。234 个资格文件、61 个命令日志与 build→qualification→installation 绑定逐项核对。
- 远端原始 artifact 为 `11739396374`，SHA-256 `c3543c25541542c6d4306cf22fe6cacca8f843f5deea6b5db12c91376810e675`，与 GitHub digest 一致；归档 `artifacts/formal/ci/38226848029/attempt-2/archive-summary.json` SHA-256 `3396020187ee1204cd90030edd6c581a08eaa64fb7554db7323bb73422d46405`。远端安装 SHA-256 `2ce7800c4a04304f8c136dc56b92340331aa0d689ebcada82af878b56bd398cb`；源/工具来源可核对，但不要求不同 macOS/SDK 构建得到相同 runtime 字节。`formal_acceptance=false`，不得由成功的冷构建推定完整 CI 通过。
- 修复限于进程管理、明确的时间预算及依赖登记；生产 Rust、Lean 陈述、量词、负例和公理边界不变。继续保持每次工具源码/runtime 的真实全量复核，不引入仅凭路径或 mtime 的复用捷径。工具资格目录不变时，已封存工具可以按其正式验证入口复用；新候选的完整功能门仍须重新运行。


## 取消修复候选与资格依赖闭包

- system `a8befcc078cec2f5f70be06b98fb3c616e1a5f26`（`fix(formal): reject interrupted proofs and clean descendants`）已提交、推送，工作树冻结。七个执行入口统一登记自有子会话、在允许执行前完成身份登记，并清理 leader 已退出后的同组残留；重复信号、层间忽略信号与启动窗口均有真实进程回归。该工具是可信子进程协调器，不声明能沙箱化敌意同用户进程、任意 daemon 或处理不可捕获的 SIGKILL。
- 取消状态在本次运行中不可恢复为成功；外层 cleanup 完成后才决定退出值。取消或 cleanup 异常会原子失效已写成功收据；叶证明取消先清除负例与完成声明，再跳过昂贵的最终哈希扫描。正常成功路径保留全部原有源、工具、产物及收据核对。Lean 定理负例要求正常错误退出 1，信号退出或资源错误不能算通过。
- `--timeout` 继续控制普通命令（上限 7200 秒）及既有证明工具的 3600/1800 秒限制；新增 `--required-timeout` 默认 14400 秒、最大 18000 秒，单个 required target 总预算为 10800 秒。hosted job 上限为 360 分钟，容纳冷构建、资格、完整证明和普通集成；未减少任何证明、源码负例或文件复核。
- helper 被纳入叶/上层 proof snapshot、mandatory/expected inputs 和 editor critical inputs；helper 与回归测试共同进入三目标 input inventory 与 semantic review。旧 568 个 protected input 只有工作流预算及测试命令变化，新增 helper 为第 569 个保护输入，未放宽 `production_names` 分类。28 个全域入口与冻结 bump 的准入范围不变；Rust、Lean 命题、提取根、合同和工具编译配方均未改变。
- 首次十组测试共 210 项发现两个资格 second-checkout 失败：资格审计器已通过 wait runner 间接导入 helper，但输入清单没有它。补齐该真实传递依赖，并同时固定工具正常错误码（Aeneas unsupported 为 2，Lean 命名/定理拒绝为 1）；混合中断/资源诊断和错误模块的命名错误拒绝。九类固定样例、模型命题和编译工具未更换，独立复审通过。
- 最终十组工具测试共 215 项 PASS（新增进程/收据/预算 16 项、资格检查 28 项）。system `artifacts/formal/ci/local-process-repair-units-final/receipt.json` SHA-256 `f06432a471cc7eea8719ab5abdd36d6b5568d2ea49bf1432fcd825a895fb0374`；运行中的 878 个源输入稳定。随后只更新受审基线和语义审查记录形成提交，元数据门为 `METADATA_ONLY`，不当作形式化执行收据。首次失败收据保留在同级 `local-process-repair-units/`。
- 旧资格包含原 wait runner 的哈希，不能用于新候选。bootstrap 的七项实际输入逐字不变，因此保留已完成的真实冷构建，但必须重新资格与封存。原资格目录、安装收据和两份 target manifest 共 238 文件移至 `/private/tmp/casxi-formal-requalification-history-f64-20261012T102353.104559Z`，逐文件 SHA 核对；`migration.json` SHA-256 `b904c6859da21f2383c15488a5bcbb1fe7a9dbe137de9c49f02c8ea8c14781a6`。原外盘 298 文件归档不动，build receipt SHA 仍为 `f5bc040e4f9744fc6ee2459784dfc04cdf7788508fdc0c8b078a8d96c15d8dc4`。移动集合不含工具源码/runtime，正式重资格仍须全量重核字节身份。
- 新 [GitHub Actions 38236335601](https://github.com/erthoaers/casxi-system/actions/runs/38236335601) 绑定 `a8befcc`，于 10:26:29 UTC 启动 attempt 1，继续使用 hosted macOS ARM64。另在原工作树执行完整 feature 后准备编辑器；托管 CI 承担独立全新 checkout、冷构建和完整验收。旧干净 checkout 的已取消 proof run 保持诊断范围，不再重复启动第二组本地干净全门。


## 新资格封存与原工作树完整门启动

- 新资格和官方封存分别实际 exit 0；资格收据 SHA-256 `ccc04acf2805866faa952cb1b83c53699ba721bf52d0449059d6927547470d5c`，新的 `installation.json` 身份为 `7776f585269de22b73b1bc785ad45c743007c334a72bd44529ca528e209e41ea`。九类/两个配置/61 条命令完成，helper 已进入资格输入；5,748 项 source 与 89,399 项 runtime 的完整哈希字典与旧封存精确相同，冷构建收据未改变。这是新验证器对既有冷构建工具重新资格，不宣称重新编译了一套工具，也不视为功能证明。
- 新归档位于 system `artifacts/formal/bootstrap/20261012-f-requalified-a8befcc/`，241 个证据文件、84,382,171 bytes，复制前后哈希相等；`archive-manifest.json` SHA-256 `00744ed81c9a31e52e9db204bf2c6d861445db0042af4c7416c920d2580647a0`。不变的原冷构建命令/日志由清单引用此前独立归档，旧资格文件未替换为新结果。
- 原工作树前置用户程序包核对经历外置盘读取等待后 exit 0；正式 feature 于 10:33:20 UTC 开始，目录 `artifacts/formal/features/20261012T103320.855831Z-384dbf`。显式使用新 sealed 身份及既有私有生产 Rust 前缀，源、目标构建、QEMU 和收据均在原工作树；未消费旧干净 checkout 的构建产物。最外层完成前不据局部 receipt 状态关闭任务。

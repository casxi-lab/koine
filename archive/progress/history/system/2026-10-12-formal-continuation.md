# 形式化开发批准后的持续推进

日期：2026-10-12。用户批准既有提案，授权必要时合入 main，并要求推进工程门、真实等待调用证明、独立 V06 和提前低层可行性。任务当前状态仅见 [System 项目页](../../archive/system.md)，关闭标准见 [System 计划](../../../plans/archive/system.md)。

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


## 最终任务边界与 main 集成审查

- 只读核对本地 refs：`origin/main=4d9ac9f535c0465b21d1a9053061c6151aa95475`，候选 `a8befcc` ahead 46 / behind 0，main 是共同祖先。46 个提交由 43 个既有功能/测试祖先（`78952a2` 至 `cd84fa9`）和三个形式化提交（`cb2a8d7`、`f64f308`、`a8befcc`）组成；首个形式化提交包含此前已验收的实际等待提取重构，不能描述为仅增加证明文件。
- 43 个祖先改变 437 个路径，其中 303 个位于当前 protected 清单、222 个为新增。`f548289` 才建立的 `ObjectPool.authorities` 字段已被当前 `PoolInit.lean` 的完整池定理消费；旧 main 缺少该字段。因此仅 cherry-pick 三个形式化提交不能保留当前证明对象，选取依赖回移会形成另一候选。
- V00/T02 的原任务表只展开 bootstrap/CI，而既有 V06/T02 及开发规范同时将远端保护和最终合入候选归于它；本轮将同一关闭条件明确写回任务表，未新建编号或缩小验收范围。主题分支完整 CI、精确合入候选、远端 required 强制拒绝分别记录；前两者不能代替保护配置的实际部署与回读。
- 后续集成在同一 V00/T02 中明确上述历史功能范围及既有功能证据，保留未形式化声明；为实际 main 基线独立审查 workflow、语义审查与遗留登记迁移，不能只刷新哈希或取消 PR 基线拒绝。精确整合候选须重跑全部 required、18 个实际源码负例、功能与 hosted CI，再部署并核对 main 的 required 保护和最终候选身份。本次未创建 PR、合并 main 或更改远端保护；用户的条件合并授权保持有效。
- 同时修正 WORKSPACE 中过期的“未提交”描述，保留 checkout 定位与权威状态链接；工具与证明执行结果仍仅由实际收据确认。


## 冷 CI 暴露的封存后端写入缺陷

- `38236335601` attempt 1 的完整验收步骤于 11:09:47 UTC 实际 exit 1；前置 215 项测试、56 条冷构建命令、九类/两个配置的资格及封存通过。wait core 的 23 个子命令全部 exit 0，Lean 完成 1692 个 jobs 和 36 个自有定理的公理审计，但后验安装检查报 `Qualification backend/sysroot/runtime drift`。最终 feature 和 aggregate 均 REJECTED、wait leaf FAILED；REF、OW、普通 Rust、target 与 QEMU 均未运行，不因局部编译成功给出形式化验收。
- 原始日志确认 224 个 Aeneas/AeneasMeta 后端模块在 wait Lake 构建期间重新生成；wait 工程直接依赖 sealed backend，而该后端的 Lake 配置根据 `CI` 是否存在改变 `precompileModules`。bootstrap/qualification 使用最小环境，wait runner 继承 hosted 的 `CI`，由此暴露配置与缓存写入边界。归档不含后态工具树或完整后态 runtime 清单，不能声称已恢复逐文件漂移差分；明确证据为实际重建日志与后验身份拒绝。
- system `artifacts/formal/ci/38236335601/attempt-1/archive-summary.json` SHA-256 `a6b1a4e30400551869d0f8871e7bb25f5271191d0e4e5c1545392e3764b2efa7`；原始 artifact ZIP digest 与 GitHub 一致，47 项归档文件、384 项证据绑定和 878 项候选 source hashes 已回读核对，wait 前后源码一致。远端 build/qualification/seal SHA 分别为 `26cad4bae3f6d50749a4c659b2878f1d8b3f02fbbfa713d24f6eb23509919f1b`、`685c6b63d4b97e83be5d8b7a5eba3518f074a52db0318dcfb97c75f9d35aa2c3`、`78f0039395fe82237936d636e6575c9337b5f3d5d2bb0676ab872675188df24f`。所有通过与拒绝保持各自范围。
- 原工作树 a8befcc 运行已完成 REF-01–07 正例及 4/4 个有效源码负例，REF runner 于 11:06:27 UTC 完成，用时 1756.78 秒，路径 `artifacts/formal/references/20261012T103710.532265Z-99ed0c19/receipt.json`。因必须修复执行工具，随后停止整个旧候选；局部 REF 结果不提升为本轮完整 feature 验收。修复原则为私有可写后端及显式环境配置，保留 sealed runtime 的完整核对，不能忽略缓存文件哈希或重封装被污染的安装以获得通过。


## 独立可写后端与新的冻结候选

- 原 a8befcc feature 仅对已核实的最外层 PID 36085 发送 TERM，外层实际 exit 1；未手动终止其它进程组，随后独立核对所有该次拥有的 PID/PGID 已退出，用户 IDE 未触碰。取消旁路记录 SHA-256 `fb32e78ab031db2cf501d87829155b5bbdbc26572bbc64d2884017fcfc174bf0`，保留为 feature 目录中的 `CANCELLED_FOR_BACKEND_ISOLATION_REPAIR.json`。wait/REF 已完成的局部证据保持原样，整体 feature/aggregate REJECTED、OW FAILED。
- 取消报告暴露了另一个保守拒绝：旧进程表快照仍显示活组，但进程在读取标签前自然退出。真实 exit/reap fixture 可重复触发 `OwnershipError`，记录 `/private/tmp/casxi-process-toctou-repro.json` SHA-256 `3bc8fe7fa12f4c10728de815735a6f0cf3c2e9d0abafd72e5e7a7b5dff1fbe7a`。修复只在新快照确认无非 zombie 成员时承认结束；仍活但无标签、身份复用继续拒绝，不由重试授权新的 kill。旧运行缺少逐组内部轨迹，不能唯一还原其具体交错。
- wait/REF/OW 三入口现为每次执行复制独立可写后端。完整初始清单包括依赖、Git 与编译缓存；独立副本逐项核对，拒绝硬链接及绝对/外逃/目录符号链接。REF/OW 只允许配置缓存写入，wait 允许私有生成构建缓存；封存源、依赖源码及完整最终执行树继续全量核验。wait 项目、后端与构建缓存均由本次 receipt 身份绑定；负例若最终完整性失败，清除完成义务及预期拒绝资格。
- 真实小型 Lake 实验证明 `lake env` 也会写配置缓存，因此三个入口均需隔离。环境只继承 HOME/TMPDIR 与进程拥有者标签，再指定固定工具；清除 CI 和外部 Lean/Git 重定向。真实 Git 实验进一步发现仅 `GIT_OPTIONAL_LOCKS=0` 仍可能由 diff 刷新 index，因此同时固定 `diff.autoRefreshIndex=false`；未忽略任何 `.git` 字节。
- 两个完整真实 backend 冒烟最终 exit 0：原配置 74.56 秒、修复配置 75.29 秒，均完成复制、Lake 配置、结束审计与独立复核。各 34,040 项 seed 的受保护集合逐项一致，仅增加三个允许的配置锁文件，封存源及 Git 字节不变。`/private/tmp/casxi-backend-smoke-soeisl7i/results.json` SHA-256 `a1955a365617fa9ec346069b8ab756b89140e3bf56c73f126835817cc1e25efd`；代码与实际清单经独立复审。此项只验收隔离，不是 Rust 证明。
- 最终十一组工具/准入回归 245 项 PASS，880 项源输入运行前后稳定。system `artifacts/formal/ci/local-backend-repair-units-final/receipt.json` SHA-256 `d26ab4fd92c5eb09e083cdeeaa87a1a02a5f46561e2ee4bd4c1c09c7a684903b`。受审迁移保留原 569 项 protected 分类，其中只更新 workflow 与进程协调器，新增 backend helper 为第 570 项；28 全域函数体与冻结 bump 不变。生产 Rust、定理、提取根、契约和七项冷构建输入均未改变。metadata 结果仍为 METADATA_ONLY。
- 新 system 提交 `b94bae17172643707c3e04c534775c30647c1adb`（`fix(formal): isolate writable proof backend caches`）已推送，工作树冻结。旧 a8 资格及三项安装文件共 238 文件移至 `/private/tmp/casxi-formal-requalification-history-a8-20261012T112713.350708Z` 并逐文件哈希核对，migration SHA-256 `e4f18d9d6c0f509d86284d96bc507499ce5c3a8fa5e9e6e8c0dea8a3d171ea3c`；现重新执行资格及封存，不能继续用旧 seal。完整运行收据需要私有副本留存；CI 归档清单不宣称是可离线复验的便携证明证书。
- 用户明确暂用 GitHub 托管 runner、自托管迁移留后续。[新 hosted run 38244016967](https://github.com/erthoaers/casxi-system/actions/runs/38244016967) 于 11:39:05 UTC 由 b94bae1 push 触发；本条只记录启动，完整 required、18 项源码负例、feature/普通集成及编辑器刷新结果待实际完成后追加。


## 新资格通过与旧 Git 夹具修正

- b94bae1 的新官方资格与封存均实际 exit 0；九类/两个配置、61 条命令完成。资格 SHA-256 `a246fc90534b9ccdea9fda8f45f7f3bf9162c671fa09d0e748bc5162ff1ef962`，安装身份为 `b01096ad97c0d1eb7c63e355f78b2796e90dc6170e80411a836a39ba271d790f`。5,748 项 source 与 89,399 项 runtime 的完整哈希字典、冷构建收据均与 a8 归档精确一致；本次没有重新编译工具。system `artifacts/formal/bootstrap/20261012-f-requalified-b94bae/` 归档 242 文件、84,383,488 bytes，清单 SHA-256 `ffd4a0df7cc9b85aa7b4ab732ee7ffeeb01a55b151f7c420f3b16325d80be903`；`formal_acceptance=false`。
- hosted b94bae1 的 [38244016967](https://github.com/erthoaers/casxi-system/actions/runs/38244016967) 在工具回归停止：process 20 PASS，backend 12 PASS / 1 FAILED / 1 SKIPPED，其余组及冷构建、资格、证明、普通集成全部 NOT RUN。失败是已复制并逐字核对的 Git 夹具中 `diff --exit-code HEAD` 返回 1，但旧断言没有输出诊断；不能从该日志认定复制损坏。归档摘要 SHA-256 `9b83b3de2c7c57d3018c13f7acc42e9c75b0191e047f4af957105ecfe3ca2e92`，路径 `artifacts/formal/ci/38244016967/attempt-1/archive-summary.json`，12 个归档文件和原 ZIP digest 已核对。
- 只增加失败诊断的 dc33774 触发 [38244451135](https://github.com/erthoaers/casxi-system/actions/runs/38244451135)，相同位置拒绝。确认为 `/usr/bin/git` 2.39.5 / Apple Git-154，diff stdout/stderr 均为空；runner 为 macOS 15.7.9、SDK 15.5、Xcode 16.4。该系统 Git 与 checkout 步骤使用的 Homebrew Git 2.55.0 不同，不混用版本记录。归档摘要 SHA-256 `7db1e9af174d333f062bac1ddb79ddd2a4d146af697fd8e04b87159deef6de42`，其余阶段依然 NOT RUN。
- 在私有临时目录从官方源码编译 Git 2.39.5 后，实际复现同一结果：copy 字节/权限已相等，`diff --exit-code HEAD` 返回 1 且无 patch，index 字节仍未变，完整 finish 通过；`--quiet` 不解决。[固定版本实现](https://github.com/git/git/blob/v2.39.5/builtin/diff.c) 将 `autoRefreshIndex=false` 同时用于关闭纯 stat 差异过滤，因此不能用该退出值要求内容清洁。诊断 Git 从未替换正式工具或被加入证明 PATH。
- 夹具改为测试其实际契约：普通 `git diff HEAD` 正常 exit 0、stdout/stderr 空、index 字节不变，再执行完整树核验。随后真正改动 Dep.lean，要求输出真实 patch、index 不变，并由完整 protected/hash 门拒绝。新旧两版 Git 实测通过；准确当前测试仅定向旧 Git 的执行也为 1 test PASS，本机整个 backend suite 14 PASS。固定 Lake 的旧查询在 revision 已一致时只给 dirty warning，不代替内容哈希；正式 Lean 证明和负例判据完全不变。独立复审通过。诊断归档 `artifacts/formal/diagnostics/git-stat-20261012/manifest.json` SHA-256 `b47e680b13969896897b3abe8e72b2853937b8f268647e0574503175ef3747aa`，结果 SHA-256 `3226e5d901c7bc042ba5a443d2d9ec947e5acd671afa47e04612e821cad2c84e`。
- 最终修正提交为 `dc00047b38f50bd83cac5df281c7954f291564a2`（`test(formal): distinguish Git stat changes from content`）。两个后续提交仅改变测试与语义审查登记，不在资格输入闭包内，现有 b01096ad seal 可按正式入口重新核对使用；未改 helper、工具环境、Rust 或 Lean 陈述。新 [hosted run 38245090816](https://github.com/erthoaers/casxi-system/actions/runs/38245090816) 于 11:49:01 UTC 启动；原 root 的完整 feature 同时使用新 seal 与私有生产 Rust，待最外层完成后另记验收，不能用启动记录关闭任务。


## 开发规范合入 main 与下载失败重试

- 用户已批准提案及必要的 main 合并。build [PR #4](https://github.com/erthoaers/casxi-build/pull/4) 于 2026-10-12 12:08:17 UTC 合入，main 提交 `2543b0601be189963aa0a231cd1c40f87d516fb1` 与受审候选 `5a89f81b76a8b6a1cb3b5943350181a3241b6d31` 的完整 Git tree 一致。规范、提案模板、独立 V 系列及既有 System 历史记录已发布；system 实现未由本次文档 PR 合入。
- 合并前纳入 main 的 CAS F/P 文档。独立审查确认 63 个 CAS 专属文件与原 main、61 个 System 专属文件与合并前分支逐字一致，三处共享治理冲突保留双方要求。System 规划 10/10、CAS 跟踪 16/16 通过；完整检查覆盖 165 个 Markdown、945 个链接、58 个锚点、System 22 里程碑/96 任务和 CAS 48 里程碑/199 任务/31 历史别名。System 微型测试夹具仅在局部 mock 不相关的 CAS 输入；完整入口仍执行两个真实验证器。
- dc00047 的 hosted run `38245090816` attempt 1 完成 245 项工具测试，其中 244 PASS、1 SKIP（冷构建前没有 pinned Lake）。冷构建前 33 条命令成功，第 34 条 `opam-import` 实际 exit 40：12 个固定源码下载返回 HTTP 504；并非编译或证明失败。资格、封存、required、Rust/target/QEMU 均 NOT RUN。原日志、artifact ZIP digest/CRC、34 项命令日志及七项构建输入均已核对，归档 `artifacts/formal/ci/38245090816/attempt-1/archive-summary.json` SHA-256 `43fbfb9cd292fe746f9548386ee19588ada1a4ddbfbabdbf2a55ccc9a0cef70d`；build receipt SHA-256 `8109ae6443639629f78929aa4c21f364367bec3649a34d31b6fb62110348622c`。
- 同 SHA 的 failed-job attempt 2 已启动，继续使用 GitHub-hosted macos-15 ARM64。用户指定以后才迁移自托管，本轮没有更换 runner、工具版本、付款设置或证明判据。最终结果须另据实际完成收据记录。


## 实际 main 事件基线与集成候选

- 集成审查发现固定 workflow 审查基线不能随 main 前进：首次合入后，下个正常 PR 会因真实 base 与常量不同被拒绝；逐次改常量又会改变已冻结的 workflow/baseline。修复在独立 `formal-main-integration` 工作树完成，原 dc00047 的本地及 hosted 验证继续使用冻结输入。
- system `e1d424ca04d120de0c200e0a004929e086613a18` 只接 main PR/main push 的正式事件。PR 校验真实测试合并提交的有序 base/head 双亲；main push 校验非零 before 祖先、after 与 checkout 身份。浅历史、graft、替换对象、旧 base、错误 head/ref/repository、强推和非正式事件均拒绝。移除 topic/dispatch 触发，避免 skipped 的同名 required job 被当作成功。冷构建前执行 METADATA_ONLY 前置检查，最后仍运行完整功能门。
- 独立复审及 24 项事件/真实 Git/工作流测试、35 项原准入测试通过；真实 main `4d9ac9f535c0465b21d1a9053061c6151aa95475` 的正式 CLI 元数据检查实际 exit 0、METADATA_ONLY。连续首次/第二次 PR 与 main push 的夹具验证保持 baseline 原字节不变；过期 review 和 baseline 自刷新仍拒绝。事件收据和本地审查 JSON 均不冒充认证审批或证明。
- 首次 main 尚无旧 baseline，人工审查后将原 570 项 protected 保留，仅改变 workflow 并新增事件 helper 为第 571 项；原 source_commit、迁移历史、28 个全域函数体及冻结 bump 保留。生产 Rust、Lean、三个 required 目标及 18 个源码负例相对 dc00047 不变。未来改变已保护 baseline、生产范围或受检契约字段仍需单独受审迁移；普通边界内证明/工具变更仍须语义审查、适用的新资格和完整执行，不能误称全部工具变更一律硬拒绝。
- 七项冷构建输入不变。工具 README 纠正旧固定基线指导，属于 20 项资格输入中的唯一变更，并影响安装封存；新候选必须重新资格/封存。原 f 安装和正在执行的证明未触碰。CI 新增 QEMU 汇总/串口与实际 ELF 归档，使运行时日志/制品可按真实摘要核对。
- [system PR #1](https://github.com/erthoaers/casxi-system/pull/1) 已创建为 draft，包含 main→cd84 的 43 个既有功能祖先及早先等待核心重构；前者在未被定理覆盖处继续作为遗留未证范围，不因首次纳入 main 得到追溯证明。PR 的精确合入候选必须完成完整 hosted 验收后才合并；创建 PR 时主分支 classic protection 和含继承 ruleset 均未配置，远端 required 部署/拒绝回读仍开放。


## main required 保护部署与信任边界回读

- PR #1 的 hosted run `38249942100` 已启动，API head 为 `e1d424ca04d120de0c200e0a004929e086613a18`，实际 pull-request 测试合并提交为 `55a4b093c4a1c5f70489adc7e04547e6b9c7dae7`，双亲为真实 main `4d9ac9f535c0465b21d1a9053061c6151aa95475` 与该 head。事件校验、工具回归和元数据预检通过后进入冷构建；完整证明仍须最终收据，不能以 job 的 head SHA 冒充 checkout SHA。旧 dc00047 attempt 2 已越过上轮 OPAM 504，完整冷构建成功，进入资格/封存，仍独立记证。
- 2026-10-12 12:45 UTC 已部署并回读 system main classic protection：精确检查 `Required proofs and feature admission`，GitHub Actions `app_id=15368`；`strict`、管理员约束启用，必须走 PR，强推/删除禁用，保留 merge commit。此前无 classic protection 或继承 ruleset。初次同时提交 contexts/checks 被 API 422 拒绝且未生效；改用 checks 的同一约束后成功。
- 回读真实 PR #1 的检查为 `isRequired=true` / `IN_PROGRESS`，合并状态由 UNSTABLE 变为 BLOCKED；main、base 和 head 均未改变。归档 `artifacts/formal/ci/main-protection-20261012T124533Z/`，manifest SHA-256 `80e63b89c8ac989792e0a55387e2b32bc307ea740166f46a8ef022a0d64bb0f7`。这证明配置已生效并观察到运行中阻断状态；没有调用合并接口试探、写失败探针或声称实测失败合并，正式证明与实际合并仍待完成。
- 强制审批数为 0，过期审批丢弃启用；没有新增第二人审批要求，独立语义/策略审查仍是流程义务，不能把它写成远端强制人审。应用身份与检查名不认证工作流/验证器实现，main push CI 也不是事前阻断。仅临时夹具的补充审查确认：不修改 gate 时，刷新 unsigned review 仍拒绝未证明 Rust；故意同时篡改 gate 后的返回值不具有独立认证性。该复现不是固定 e1d424c 验证器的漏洞，也未冒充正式证明或真实 CI 负例；准入策略审查要求已在开发规范中明确。


## 精确 PR 候选首次 CI 失败与原提交重试

- `38249942100` attempt 1 的 269 项工具测试为 268 PASS、1 SKIP（冷构建前未安装 pinned Lake）。实际事件身份与 METADATA_ONLY 预检成功，七个构建输入与候选匹配；冷构建前 33 条命令成功，`opam-import` 因固定 `core.v0.17.2` 源码下载 HTTP 504 返回 40。资格、封存、required、Rust/target/QEMU 均 NOT RUN，没有编译或定理失败。无法由日志确定返回 504 的端点或代理。
- API head `e1d424ca04d120de0c200e0a004929e086613a18`、实际测试合并 `55a4b093c4a1c5f70489adc7e04547e6b9c7dae7`、base 及有序双亲均已交叉验证，测试合并树与 head 树一致；归档 29 个文件及 34 项命令日志绑定，artifact ZIP digest/CRC 通过。`artifacts/formal/ci/38249942100/attempt-1/archive-summary.json` SHA-256 `b845f3ad6f0fb5a61602c4a8a87d5eabd69b1acaf3906fab47519ddd2500e6f8`。
- 失败时再次回读真实 PR：检查 `114813321971` 为 COMPLETED/FAILURE 且 `isRequired=true`，PR 为 BLOCKED。没有调用 merge 接口试探；这是实际失败状态的远端回读，不是完整证明成功，也不是绕过权限的破坏性测试。
- 保存失败证据并确认 main/head/测试合并身份未变后，原运行 failed-job attempt 2 于 12:51 UTC 创建，job `114819216146`；12:52 UTC 已实际通过事件、工具回归与元数据预检并进入冷构建。继续使用 GitHub-hosted macos-15 ARM64，没有更改来源、工具版本、生产 Rust、证明或准入判据。
- 独立语义闭包审查确认 OW-09/10 与既有 OW-01–08 对应 V00/T04 的完整身份/权限/等待要求；待精确候选全门与全部源码负例验收后才关闭。OW-11–13 只增加初始化、计数和 activate 的局部结果，V00/T05 五阶段及软件调用方、硬件排空义务继续开放。


## 后续证明范围迁移的执行前置

- 对 e1d424c 的下一次真实 main 扩展路径进行只读审查：现有 feature 门要求旧 baseline 逐字不变，formal 门拒绝新增 required 义务、提取根或负例；这是当前保守边界，不存在自动登记新证明后即可准入的通道。
- 已在 T05 分段引言补齐受审迁移的明确前置，复用 V06/T01–T02：保留旧义务/未释放字节，精确证明新增遮蔽范围，验证迁移及下一普通 PR 的正向路径与错误范围反例，仍执行完整正式门。未新增编号、放宽规则或修改正在运行的 system 候选；迁移实现与验收保持未来范围，历史 V06 等待试点完成声明不扩大。


## 下一生命周期切片的聚合算术边界

- 只读复核冻结 e1d424c 的 `objects/endpoints.rs` 与 `notifications.rs`：两类 retain 均已在写回前分别检查个体与本表 snapshot 引用总和的 `checked_add(1)`。生产写入闭包为初始化空表、创建零引用、保留/释放、关闭及零引用回收，其他对象路径不修改这些引用字段；现有 lifetime 回归已覆盖个体与聚合上溢的原子性。未发现这条算术界的实际实现缺陷，没有修改生产 Rust。
- T05 计划据此明确两个独立的自然数总和界，不要求端点与通知合并总和不超过机器上界，也不新增外部 quota 前提。后续仍须证明实际快照循环前缀、每个操作保持及由初始化出发的有限轨迹；当前是源码/契约审查，未执行新的 Lean 定理或源码负例，不关闭任何任务。引用的真实拥有者和合法排空仍由另行 ghost ledger/调用协议证明，不能由算术界推出安全回收。已批准且哈希绑定的 SYS-AUTH-001 v1 提案未改写。

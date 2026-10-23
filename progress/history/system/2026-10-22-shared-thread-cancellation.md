# 固定共享线程整组取消实验

日期：2026-10-22（America/Los_Angeles）。独立提案 [SYS-GROUP-CANCEL-EXP-001](../../../docs/proposals/shared-thread-cancellation.md)；当前状态只维护在 [System 项目页](../../projects/system.md)。

## 源码与范围

- system `work/shared-thread-cancel@00d2af3965ff19064018cd0f502dccdec20d2e92` 已推送并精确回读。分支从 `bd5112b4c07d96b0c96c6e49f647caa21eac1d53` 派生；原 `docs/audit-closure` 保留在该冻结点。本批是 M08/T02–T03 的内核实验及 M07 机制前置，不计入 T00 的六十四批审计。
- 新增显式 `--threads-cancel`：2 / 4 CPU，单一共享地址空间四线程。先保持原计数 16384、cohort 15、所有 CPU 迁移以及完整 GPR/TLS/FP/SIMD/栈窗口检查；随后 CPU0 控制取消，其余 1 / 3 核各实际运行一个兄弟线程。
- 远端真实 timer observation 必须先于同一个整组 request；非 timer 停止中断与实际硬件返回必须早于保留截止。生产路径依次 `complete_fixed`、captured-unsettled 保留检查、原 Reservations grant 结算、Manager settlement、exact notice 确认。发布前初次／重复取消以及每个捕获后窗口均拒绝提前退休，2 / 4 CPU 分别有 3 / 5 次实际 Busy 检查。
- 全部终态、active/grants/outstanding 清空后复用原共享退休路径：全部 CPU 确认、故意延迟最后 ack、旧映射每核 10 个实际 fault、完整清零并一次释放 421,888 字节／103 页。保留 sibling 引用阻止清零仍只有既有宿主证据，本批未增加原生 held-reference 场景。
- 独立审阅发现并修正串口检查器的共同 request 缺口，新增各行局部有序但全局取消时间不一致的反例；修正契约中 CPU 义务与 grant/backing 的不同保留阶段、IRQ 单写者观察发布和退休写表前提。新增 source contract 绑定 23 输入，四组条件审阅、八项需求和七项 OPEN 证明义务；它不刷新历史全仓并发审阅。

## 已执行验证

- Rust 库测试 **1,023 PASS、6 ignored**；并行协议 **45 PASS**；宿主 clippy、目标 smp-scheduler clippy `-D warnings`、格式和空白检查通过。目标 build 回执绑定下列 ELF；目标 clippy 的成功来自实际执行控制台（session 96242），汇总如实区分其与保存的原始日志。
- **41 次 QEMU 启动 PASS**：新取消 13 次（先行四核 1 次，加 2 / 4 核 × 两种 TCG × 三轮的 12 次矩阵），共 27 条真实远端停止／结算；正常共享线程 18 次、原私有取消 4 次、IPC 6 次。每次均有独立启动 nonce、精确镜像和串口记录。
- 源码及命令汇总：`artifacts/shared-thread-cancellation/20261023T003937Z/summary.json`，SHA-256 `d3294b9a174becf05a721c14d5683fd6a23edacbc1fac006e782952c00579be5`；绑定 1619 个最终输入，逐项保留执行前后稳定性和后续仅文档变化。初次缺工具失败与恢复后结果分别保留，不覆盖失败记录。
- ELF SHA-256 `9fd553b30bca47a30b00e98509c9bd585157544def4f7b7cc8a343ef76af543d`，build-id `35d1fc944e15b573d09df633f8cf103b3b2ff9a0`；`artifacts/smp-scheduler/build.json` SHA-256 `23c523cb3f6413bf0bfc9f95b7f3361e5e7f79bf2040490e48509418d72e79d8`。

| 运行范围 | 启动数 | 原始汇总 | SHA-256 |
| --- | --- | --- | --- |
| qemu-cancel | 12 | `artifacts/qemu-parallel/20261023T004103.661006Z/summary.json` | `aa2a5dd059c7625aec87496afbedccc90df146e723e722d49e39971c83602c5d` |
| qemu-first | 1 | `artifacts/qemu-parallel/20261023T004045.926715Z/summary.json` | `3c943df3c44b7c9cd48ff602a6ccdd7d8fa519133838353163753ed6c834c096` |
| qemu-ipc | 6 | `artifacts/qemu-parallel/20261023T004138.407584Z/summary.json` | `f957f1e41ee6096a5f66dceaee6b3703b4b075ab57d11b5b7182f7137946f874` |
| qemu-normal | 18 | `artifacts/qemu-parallel/20261023T004118.496634Z/summary.json` | `04602ea8c3a640fa4f27af7c78b34b5112111e89ce04138bf946c1c9b0568fb6` |
| qemu-private-cancel | 4 | `artifacts/qemu-parallel/20261023T004133.847178Z/summary.json` | `86f843171c7fd057a35b28872b7ccc2433b0a168efeafe1d785075fc3276d4ee` |

## 形式化与未验边界

- `check-formal.py check --base bd5112b...` 通过元数据检查，明确列出五个修改的未形式化生产文件；不把它记为证明。
- 首次完整 required 门因 `work/formal/staging` 指向已不存在的 `/private/tmp/casxi-wait-formal` 而失败。只恢复该忽略的缓存链接，使用已有安装 `shared-group-stop/work/formal-20261017/installation.json`，SHA-256 `6422334960eb82e2d92b99a68d47983f56b16995260af8cc129427b9f5e08ff6`；5,748 源文件与 89,399 运行时文件的固定安装校验通过。未改 registry、proof baseline、门控规则或工具源码。恢复后的完整 required 门仍未通过：`Complete proof runner failed: thread-references; see /Volumes/Repository/projects/calculator/repos/casxi-system/artifacts/formal/references/20261023T004640.376102Z-thread-references-launch.log`。wait-core 新收据为 VERIFIED_SCOPED_REFINEMENT；thread-references 的提取根只声明 objects、未带入其 crate::smp 依赖，报 E0432/E0433，object-waits 因提前拒绝没有执行。相关 objects 模块与提取脚本相对 review base 未改，属于既有集成缺口；不降低提取范围或修改生产语义换取通过。
- 功能准入检查为 **REJECTED**：`Ambiguous or changed proven signature: pub fn activate(`。生产源编辑前已观察到同一拒绝；本批保存最终候选的实际拒绝日志。此早期拒绝不能说明后续范围检查已通过。新控制器 SGC-O01–07 仍 OPEN，`formal_acceptance=false`；实验推送不授予正式功能或完整形式化验收。
- 取消量子为 100 ms，原正常模式 10 ms，父／类别／线程总预算不增加。预热完成显式唤醒 CPU0；远端观察后的取消推进依赖既有 CPU0 10 ms 前台扫描。有限完成不推出一般公平性、WCET 或性能。
- 原生 process fault／fault 产生的 sibling_stops、capture-before-cancel、发布后或结算中的重复取消、动态线程／join／原子等待／VM、完整运行时适配、Pi 5 新范围、弱内存和机器对应仍开放。无新的硬件操作或生态原生构建。
- M07/T00、M14/T00 继续 **IN PROGRESS / QUALIFIED**，六十四批审计和七个未完成 Python 根保持原边界；不再把完整生态缺口审阅当作每项内核机制的开工条件。后续以内核功能的直接依赖、实际证明与适用运行门推进。

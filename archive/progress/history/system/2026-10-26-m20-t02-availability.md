# 2026-10-26：system/M20/T02 RP1／SDIO／存储可用性套件改写（T02 第五批）

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：`system/M20/T02`（套件与主机测试替换），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；续 [T02 第四批](2026-10-26-m20-t02-memory.md)。
- 工作状态：IN PROGRESS（`qemu_rp1_availability`、`qemu_sdio_availability`、`simulation/services/storage_availability` 及其协议检查器 `rp1_service_protocol`／`rp1_irq_protocol`／`sdio_service_protocol`／`storage_protocol.check_unavailable` 的职责已由 Rust 承担；`persistent`／`recovery`、SMP、full_ram、kernel_serial 与全部 `tests/test_*.py` 尚未改写）。
- 验证结果：QUALIFIED（宿主检查 PASS；三个套件在 virt 及 storage 在两个物理入口 profile 上与 Python 版本在同一镜像上的收据在全部确定性字段一致；完整 Python 主机测试 3211 项仅含 main 既有的一个 `test_feature_gate` 错误）。
- 此次范围与完成条件：`services/rp1-availability`、`services/sdio-availability`、`services/storage-availability` 三个分层套件（uart-service 工作负载之上依次 `0x1c`／`0x1b`／`0x1a` 的显式 UNAVAILABLE 响应与有界定时器进度，SDIO 层另含新鲜回显）；RP1 组（三个 epoch、相位序列、链路与芯片身份、引脚／锁存／使能恢复、八个电气采样、原生故障、版本 2 的 32 条 IRQ 迁移）与 SDIO 工作负载（两次身份读取、第三个所有者 PIO 读取故障、登记卡绑定）的接收端检查移植为 Rust 并以宿主测试覆盖；`docs/rp1-service.md`→`system.services.rp1-service`、`docs/sd-card-service.md`→`system.services.sd-card-service` 功能文档，`system.services.storage-service` 改列 Rust 套件。
- 仓库/分支/精确提交：casxi-system `work/m20-t02-availability`，从 `main@a5b36c2` 派生，提交 `6cf56a4`，PR #21 按用户授权在检查通过后由代理合入 `main@16838e4`；casxi-build `docs/system-m20-t02-availability`。

## 代理决定（本批）

- 三层共用 `LayeredSuite`（`result_key`／`total_key` 仍为 `uart_service`／`uart_service_cycles`，与 Python 运行器一致），只有输出目录与 scope 文本不同；`rp1_service::irq_progress` 移植 Python 的 128 次有界观察（消息沿用“RP1”措辞，SDIO／存储层同样复用，与 Python 的导入关系一致）。
- RP1／SDIO 的硬件路径（`exercise_with(..., available=true)`、`lease(..., sdio_available=true)`）按 Python 原样移植，但在 QEMU 上永不执行，仅由宿主测试（合成转录与脚本化控制台）覆盖，待 T04 Pi 5 实机验证；`report::Value` 新增 `Big(u128)` 以承载 128 位原始 CID／CSD。
- 字符串比较沿用 Python 的首次出现语义（`raw.index(line)`）以保持失败消息一致；`numbers` 的“Invalid/Oversized RP1 …”消息对所有调用者保持 RP1 措辞。
- `storage_protocol.py` 仅移植 `check_unavailable`，其余（`check`／`check_cut`／`events`）留待 persistent／recovery 批次；`tests/simulation/services/storage_availability.py` 仍列在 `storage-service` 功能文档的 `suites` 中（文档检查要求 `tests/simulation` 下的每个模块被某文档列出，与此前各 services 文档的做法一致），删除 Python 时一并移除。
- 功能归属：`system.services.rp1-service` 的 `modules` 为 `src/drivers/rp1`、`src/root/rp1`（`main.rs`）、`src/root/platform/rp1.rs`、`src/user/services/io`、`src/user/services/io/rp1.rs`；`system.services.sd-card-service` 为 `src/platform/pi5/sdio.rs`、`src/fdt/pi5/sdio`、`src/user/services/io/sdio.rs`、`src/user/services/sdio_report.rs`（`io/mod.rs` 同时标注两者）。`docs/rp1.md`、README 的链接改指；`docs/rp1.md` 本身（寄存器参考）仍为 pending。
- 双跑范围：rp1／sdio 在 virt；storage（最顶层，收据包含 `rp1_service`／`sdio_service` 记录）在 virt、physical-cached、physical-uncached，与此前以顶层套件覆盖物理 profile 的做法一致。

## 实际操作与证据

### 工具 crate（`casxi-tools`）

- 套件 `tools/src/suites/services/{rp1_service,sdio_service,storage_availability}.rs`（`cargo xtask suite services/{rp1,sdio,storage}-availability [--profile ...]`）；`report::Value::Big`。
- 集成测试 `services` 32 项（新增 rp1 7、sdio 6、storage 1），`kernel` 71、`platform` 9、`runtime` 10、单元 24；`cargo clippy -p casxi-tools --all-targets -D warnings` 无告警。

### 功能文档

`docs/rp1-service.md`→`docs/features/services/rp1-service.md`（ex1–ex7）、`docs/sd-card-service.md`→`docs/features/services/sd-card-service.md`（ex1–ex6）、`storage-service.md` 增列 Rust 套件与测试；九处 `//! Feature:`；复核清单刷新 12 个源码摘要、移位 3 个 `reviewed_sites`（device／fdt／safe-consumers 三份清单），unsafe 清单重扫 2 份源文件；校验：22 份清单中 20 份 `BINDINGS_VALID`，serial-policy 与 supervisor 仍为 main 既有漂移；`check-unsafe-inventory.py` 仍为 main 既有的 `src/user/context_switch.rs`／`parallel*` 五项问题。

### 双跑比对

同一镜像（`casxi-qemu.elf` `895b80ed…`；物理 cached `c070c41e…`、uncached `cbc42bca…`），先 Rust 后 Python：

| 套件 | profile | Rust 收据 | Python 收据 | 结果 |
| --- | --- | --- | --- | --- |
| `services/rp1-availability` | virt | `artifacts/qemu-rp1-availability/20261026T145825.551777Z-virt` | `artifacts/qemu-rp1-availability/20261026T145850.486292Z-virt` | 双 PASS（3 次启动 × 2 周期）；确定性差异 0、形状差异 0，10630 个叶子类型一致 |
| `services/sdio-availability` | virt | `artifacts/qemu-sdio-availability/20261026T145905.918296Z-virt` | `artifacts/qemu-sdio-availability/20261026T145925.793283Z-virt` | 双 PASS；确定性差异 0、形状差异 0，10657 个叶子类型一致 |
| `services/storage-availability` | virt | `artifacts/qemu-storage-availability/20261026T145947.637148Z-virt` | `artifacts/qemu-storage-availability/20261026T150005.064377Z-virt` | 双 PASS；0／0，10681 个叶子类型一致 |
| `services/storage-availability` | physical-cached | `artifacts/qemu-storage-availability/20261026T150027.702044Z-physical-cached` | `artifacts/qemu-storage-availability/20261026T150045.576490Z-physical-cached` | 双 PASS；0／0，10591 个叶子类型一致 |
| `services/storage-availability` | physical-uncached | `artifacts/qemu-storage-availability/20261026T150102.986186Z-physical-uncached` | `artifacts/qemu-storage-availability/20261026T150126.004770Z-physical-uncached` | 双 PASS；0／0，10591 个叶子类型一致 |

比对使用 `layered` 形状集；SDIO 层的 `fresh_echo` 为随机挑战串，本批把它加入该形状集按形状比对（与 `echo`／`echoes` 同类），其余 `rp1_service`／`sdio_service`／`storage` 记录（`hardware_status`、`availability` 字段、`irq_before`／`irq_after` 的周期等确定性字段）逐值一致；每次运行约 20 s，顶层 storage 的收据包含下层 rp1／sdio 记录，因此物理 profile 以 storage 覆盖三层。

### 迁移映射与索引

824 行：61 moved（新增两份）、1 rewritten、762 pending；`docs/features/README.md` 重生成（35 份功能文档），`cargo xtask docs check` PASS。

### 验证

- `cargo xtask check --skip-python` PASS（收据 `artifacts/validation/20261026T150240Z/summary.json`，`sha256 e0a55515…`，`head=6cf56a4`，`dirty=false`；十步全部 0）。heavy.sh 槽位仍被 casxi-cas 长任务占用，短检查与双跑按先例直接运行。
- 完整 Python 主机测试（`unittest discover`，提交 `6cf56a4` 的树，471 s）：3211 项，`FAILED (errors=1)`，唯一错误为 main 既有的 `test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted`，与本批无关。
- `cargo xtask docs check` PASS；`git diff --check` 通过；未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- T02 余项：`simulation/services/persistent`／`recovery`（含 `storage_protocol` 其余检查、`virtual_media`／`media_workspace`／`storage_request`）、`channel_baseline`／`channel_experiment`、`qemu_full_ram`、`qemu_smp`／`qemu_kernel_smp`／`qemu_parallel`、`kernel_serial`／`qemu_kernel_serial` 与全部 `tests/test_*.py` 主机测试；每批双跑一致后删除对应 Python 并记 `rewritten`。
- 回退：本批为一个提交；回退后两份旧文档、复核清单与 unsafe 清单随之恢复。

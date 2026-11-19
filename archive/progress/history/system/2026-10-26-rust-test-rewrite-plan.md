# 2026-10-26：casxi-system 测试全部改写为 Rust 的取舍与分阶段方案

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：无编号（规划记录）；用户决定"全部改写为 Rust，暂停按大类迁移"后，本记录给出现状清点、范围界定、架构与依赖取舍、分阶段顺序以及尚待用户决定的事项。本记录没有改动 casxi-system。
- 工作状态：PLANNED。
- 验证结果：NOT RUN。
- 依据：用户询问"迁移之后测试是 Rust 写的吗"，答复为否（迁移只改位置、分类与文档对应，测试仍是标准库 Python；Rust 的只有内核单元测试与 `xtask` 编排）。用户随即选择全部改写为 Rust，暂停 [按大类迁移](2026-10-26-services-documentation-batch.md)。services 第一批已合入 main（`841663a`），其 Python 测试保持可运行，直至被 Rust 替代。

## 现状清点（casxi-system `main@841663a`）

| 类别 | 文件 | 行数 | 依赖的标准库能力 |
| --- | --- | ---: | --- |
| 主机测试（`tests/test_*.py`、`tests/host/**`） | 184 | 36,471 | unittest、tempfile、json、tarfile（31 个文件构造合成归档）、hashlib、struct、subprocess（14）、ast（7）、zipfile（5） |
| QEMU 模拟套件（`tests/qemu_*.py`、`tests/simulation/**`） | 46 | 9,290 | subprocess（`qemu-system-aarch64 -serial stdio`，stdin/stdout 管道）、selectors、secrets、json、re、datetime |
| Pi 5 实机套件（`tests/pi5_*.py`） | 3 | 291 | termios／fcntl 串口独占与 115200-8N1、uuid、json |
| 测试辅助与协议模块（其余 `tests/*.py`） | 36 | 2,383 | re、zlib（CRC32）、struct、uuid、select |
| 夹具与工作者（`tests/runtime/**` 等） | 73 | 10,744 | 在固定 CPython 构建、pip、truststore Linux guest 内执行的 Python 代码；subprocess、ssl、socket |
| 记录校验器（38 个带审阅摘要＋7 个同类） | 45 | 17,736 | tarfile 流式读取（gz／xz／bz2，不解包）、zipfile（wheel）、hashlib、json 规范化摘要、tomllib（12）、ast（11，`python_stdlib_audit.py` 260 处）、email（METADATA） |
| 其他脚本（构建、sysroot、bootbundle、审计、形式化门） | 108 | 26,279 | subprocess（cargo／rustc／clang／lld／make／xz／tar／lake／lean／mkcert／openssl）、tarfile、difflib、tomllib |
| 合计 | 495 | 103,194 | |

Rust 侧现状：内核与服务单元测试 1,070 项（`cargo test --lib`）；`xtask` 无依赖，只做编排、收据与文档校验。固定归档 49 个（`docs/runtime-catalog-lock.json`）：tar.gz 约 950 MB、tar.xz 约 230 MB、tar.bz2 2 个、HTML 3 个，另有 474 个 `.crate`（tar.gz）与 wheel（zip）。当前这些解压由 CPython 捆绑的 zlib／liblzma／libbz2 完成。

## 范围界定

1. **改写为 Rust 的**：主机测试、QEMU 与 Pi 5 套件及其串口／收据库、测试辅助与协议模块、全部记录校验器（含 `--sources` 流式归档重算）、`tests/host/**` 与 `tests/simulation/**` 中已迁移的 Python。
2. **保持 Python 的**（性质所致）：在被测 CPython 解释器内运行的夹具与工作者（`tests/runtime/**` 的 worker、pip 功能测试、truststore guest 内脚本、ctypes 夹具），它们是"被测对象"的一部分而不是测试工具；Rust 侧负责启动、驱动与判定。清单生成器（`work/<record>/build_manifest.py`）是审阅工具，不在测试路径。
3. **另行决定的**：构建与 sysroot 脚本（`scripts/build*.sh`、`bootbundle.py`、`cpp_sysroot/`、`rust_sysroot/`、`sysroot/`）与形式化门工具（`check-formal.py`、`check-feature.py`、`formal_*.py`）不属于测试体系，本方案不改写；`bootbundle.py` 由 `build.rs` 调用，改写与否单独评估。

## 架构方案

- **工具 crate**：workspace 新增开发用库 crate `tools`（名称待定，与 `xtask` 并列，不进入固件），模块：`qemu`（命令构造、进程与 stdio 管道、超时、停止与清理）、`serial`（Pi 5 串口独占与 115200-8N1）、`receipt`（`CASXI_* k=v` 行解析、字段集合与计数校验、报告 JSON）、`archive`（tar 流式成员读取、单根／无链接／大小检查，gzip／xz／bzip2 解码，zip 读取）、`digest`（SHA-256、规范 JSON 摘要）、`toml`（Cargo.toml／pyproject 子集）、`pyscan`（Python 源码的 import／def／class／docstring／调用扫描，覆盖校验器实际使用的 `ast` 子集）、`report`（`artifacts/<suite>/<UTC>/` 收据）。
- **测试布局**：按约定大类建测试 crate 或在 `tools` 下用集成测试：`tests/<area>/main.rs` 声明每个功能一个模块 `tests/<area>/<feature>.rs`，类别为子模块 `examples`（`exN_` 函数）、`properties`、`boundaries`、`resources`、`receipts`、`regressions`；共享辅助在 `tests/support/`。这与 casxi-cas 的 `docs/conventions/testing.md` 同构，并替换 system 现行约定里 `tests/host/<area>/*.py` 的规定。
- **套件**：QEMU 与 Pi 5 套件改为 `cargo xtask suite <area>/<name> [--profile ...]`（或 `#[ignore]` 的集成测试，由 `cargo xtask check --qemu` 运行），每个套件写自己的收据；文档元数据 `suites` 指向 Rust 模块路径。
- **记录校验器**：每个记录一个 Rust 模块 `tools/src/records/<area>/<name>.rs`，提供 `check(root, doc, sources)` 与 `--sources`；审阅摘要常量、`LOCAL` 绑定与收据格式不变，`docs/records/<area>/<name>/README.md` 的 `verifier` 字段改指 Rust 模块或 `cargo xtask record <id>` 入口。重算结果须与 Python 校验器逐字节一致后才能替换（并行运行期内双向核对）。
- **文档约定**：`docs/conventions/testing.md` 改写为 Rust 测试约定（入口、布局、类别、开发依赖表、独立证据、确定性）；`documentation.md` 的 `tests`／`suites`／`verifier` 字段改指 Rust 路径；`xtask docs check` 相应调整（`exN_` 在 Rust 文件中检查）。

## 第三方依赖的取舍（需用户决定）

Rust 标准库没有 gzip／xz／bzip2／zip 解码、TOML 解析、Python 解析与 termios。三种做法：

| 方案 | 内容 | 代价与风险 |
| --- | --- | --- |
| A. 自写 | 在 `tools` 内实现 DEFLATE、LZMA2、bzip2、zip、TOML 子集、Python 子集扫描器、termios FFI 声明 | 约 5–8 千行安全敏感代码，需要自己的测试向量；termios 结构体按平台手写有错误风险 |
| B. 锁定的纯 Rust 开发依赖（推荐） | 精确版本、`cargo vendor` 入库或固定归档，只允许纯 Rust 实现（如 DEFLATE、LZMA、bzip2、TOML、Python 解析器各一个）与 `libc`；记录在测试约定的依赖表 | 改变"无第三方 Rust 依赖"的表述为"固件无依赖，开发工具有锁定且入库的依赖"；需要一次许可与来源审查；离线构建要求 vendored 源码 |
| C. 外部工具 | 解压交给宿主 `xz`／`gzip`／`bzip2`／`tar` | 与"只读取字节、不依赖本地安装工具"的原则冲突，且无法保证流式单根／无链接检查在解压前完成 |

当前 Python 校验器的解压实际依赖 CPython 捆绑的 C 库，B 的信任面不比现状更大；A 的工作量接近校验器本身。

## 分阶段顺序（每阶段一个或多个 PR，完成后记入本仓）

0. **决定与约定**：用户确定依赖方案、是否立编号／ADR、Python 夹具范围；改写 `docs/conventions/testing.md` 与 `documentation.md`，`xtask docs check` 支持 Rust 测试路径与 `exN_`；迁移映射状态增加 `rewritten`（Python 文件在 Rust 替代通过后删除）。
1. **工具 crate 骨架与 QEMU 核心**：`qemu`／`receipt`／`report`／`digest` 模块，用一个套件（建议 `uart_service`，已迁移、依赖链最短）与其主机测试做全流程试点：Rust 套件在同一 ELF 上与 Python 套件各跑一次、收据逐字段一致。
2. **kernel／services／platform 套件与主机测试**：按导入链自底向上替换 `qemu_smoke`→`qemu_userspace`→`qemu_runtime`→`qemu_ipc`…；每批替换后 Python 版本删除并在迁移映射记 `rewritten`。
3. **归档与校验器**：`archive`／`toml`／`pyscan` 模块；校验器按"无归档依赖→gz→xz／bz2→需要 pyscan"的顺序改写，每个校验器用固定归档做一次 Python／Rust 双跑比对（摘要、分类、计数逐项一致）后替换。
4. **Pi 5 与夹具驱动**：`serial` 模块与 `pi5_*` 套件；`tests/runtime/**` 的宿主侧驱动改 Rust，解释器内夹具保留。
5. **归档旧工具**：剩余 Python 测试／驱动以注解标签固定后移出主线，`docs/archived-tools.md` 记标签与清单；`cargo xtask check` 不再调用 Python。

规模参考：需改写约 6.7 万行 Python（主机测试 3.6 万、校验器 1.8 万、套件与辅助 1.2 万），分阶段推进期间 Python 与 Rust 并行运行，`xtask check` 同时执行两者直到对应阶段结束。

## 对已完成工作的影响

- 约定与 `xtask`（PR #6）保留；`tests/host/`、`tests/simulation/` 的 Python 布局变为过渡形态，阶段 0 的约定修订会说明其去向。
- services 第一批（PR #7）的功能文档不受影响；其 `tests`／`suites` 字段在对应 Rust 模块落地时改指新路径。
- 按大类的 Python 迁移停止；未迁移的平铺 Python 文件不再搬动，直接在阶段 2–4 被 Rust 替代。

## 尚待用户决定

1. 依赖方案 A／B／C（推荐 B，附锁定与入库规则）。
2. 是否为此立里程碑编号与 ADR（CAS 先例为 ADR-0011 与 0.5/F11）；此前约定批次按用户决定未立编号。
3. 解释器内 Python 夹具保留的范围是否同意（第 2 条范围界定）。
4. 阶段 2–4 与 M07/T00、M14/T00 生态审计的优先顺序。

## 决定（2026-10-26，用户）

依赖采用方案 B；立里程碑与 ADR（[ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；编号取 system/M20，因 M15–M19 已改为 V00–V04 且不得复用）；解释器内夹具保留 Python 并由 Rust 驱动；改写优先，阶段 2–4 期间生态审计暂停。阶段 0 的 casxi-system 侧改动为 `work/m20-stage0@cc1879724950f0d31760ca95548730fee1d2579d`（PR #8，经用户批准合入 `main@6c248ba`）：`docs/conventions/testing.md` 改写为 Rust 工具约定（工具 crate 模块、`tools/tests/<area>/` 集成测试、`cargo xtask suite`／`record` 入口、依赖表与 vendoring 规则、双跑替换规则），`documentation.md` 的 tests／suites／verifier 字段接受 Rust 路径并保留过渡期 Python 路径，`xtask docs check` 实施新路径规则与 `rewritten` 状态；`cargo xtask check --skip-python` PASS，收据 `artifacts/validation/20261026T074517Z/summary.json`（SHA-256 `6f7c8239b01296da4f098ab60bff026e4cffdc1ad5fc118cc54a7d856d70f03b`）。

## 剩余范围与恢复

本记录不改动 casxi-system；不授予任何测试通过或验收。回退无需操作。

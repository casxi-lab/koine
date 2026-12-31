# krepi/0.1/F01/T07 基线清单确定性生成器

本目录保存 `krepi/0.1/F01/T07` 冻结 POSIX.1-2024、GNU C 库（glibc 2.42 AArch64）、Linux v6.18.55 AArch64 系统调用与 SH-1 GNU 7 包工具基线清单的确定性生成脚本、显式规则表与合成夹具单元测试。脚本仅使用 Python 3 标准库，严格只读读取固定上游输入与 koine 目标全集页面，不执行归档内任何脚本、`configure` 或 `make`。

## 文件结构

| 文件 | 作用 |
| --- | --- |
| [`generate.py`](generate.py) | 确定性主生成器：校验输入 SHA-256、机械解析上游归档与目标全集、断言 ADR-0034 全部 15 项计数及全部产出 `test_ids` 存在性、输出严格 TSV |
| [`inputs.json`](inputs.json) | 固定上游输入（35 项）与 koine 目标全集页（3 项）的大小、SHA-256、版本与来源登记 |
| [`rules/classification.json`](rules/classification.json) | ADR-0034 预期计数、五接口排除表、POSIX 选项与基线缺口、glibc 子目录与符号分类覆盖、`KD-58` 与 `KD-318` 处置规则 |
| [`rules/linux_syscalls.json`](rules/linux_syscalls.json) | Linux v6.18.55 AArch64 325 项系统调用分组、ADR-0034 决策 3 底层服务映射、初始静态分层与逐调用备注 |
| [`rules/test_match_rules.json`](rules/test_match_rules.json) | 上游测试匹配显式规则（LTP 族词干、数字后缀隔离表、glibc 固定测试归属与显式族测试、coreutils 别名、`*_64` 保留说明） |
| [`test_generate.py`](test_generate.py) | 100% 全自编极简合成夹具单元测试（`unittest` + `tempfile`），不依赖外部下载输入 |

## 生成用法

统一使用 `python3 -I` 显式传参运行，避免环境路径污染：

```bash
python3 -I generate.py \
  --inputs <inputs-dir> \
  --koine <koine-checkout-dir> \
  --manifest inputs.json \
  --rules rules \
  --out <output.tsv> \
  --summary-out <summary.json> \
  --af-unix native
```

常用参数：

- `--inputs`：存放按 `inputs.json` 登记的固定上游输入目录（只读）。
- `--koine`：固定提交的 koine 仓库目录，用于机械解析 `plans/krepi-target-v0.{7,8,9}.md` 中的 `scope_entry -> scope_version` 映射（只读）。
- `--manifest`：`inputs.json` 路径。
- `--rules`：`rules/` 目录路径。
- `--out`：输出 TSV 路径。
- `--summary-out`：可选，写出各域计数、匹配统计与输出 SHA-256 摘要 JSON。
- `--af-unix {pending,native,linux}`：控制 `KD-318(a)` 中 `posix_interface:socketpair` 的交付状态（默认 `native` -> `target_native`；`pending` -> `pending_owner_af_unix`；`linux` -> `gap_native_linux_only`）。按 `OD-K211`，原生层 0.7 由管道提供方实现流式与数据报 `AF_UNIX`、`socketpair` 与 `SCM_RIGHTS`，与 0.9 `Linux 兼容` 共用；对端凭据 `SO_PEERCRED` 归 0.9 `Linux 兼容`；`pending`/`linux` 仅作回归兼容开关，只切换 `socketpair` 的交付状态/矩阵分层列，不改写已按 `OD-K211` 冻结的规则备注与服务映射。
- `--skip-hash-check` / `--skip-count-assertions`：仅用于极简合成夹具单测，正式生成不得启用。

### 硬断言与确定性保证

1. 逐项校验 `inputs.json` 中全部上游输入与 koine 目标全集文件的字节大小和 SHA-256，不匹配立即中止；其中 `linux-v6.18.55/syscall_64.tbl`（28 B，指向 `scripts/syscall.tbl`）经 `Makefile.syscalls` 与 `scripts_syscall.tbl` 机械解析，`asm-generic/unistd.h` 与 20 份 `bash53-*` 补丁按哈希锁定。
2. 强制核对 ADR-0034 全部 15 项计数（键集全等）及 122 条 GNU 工具数，并断言 POSIX 缺口表与 glibc `abilist` 互斥，任何偏差触发停止条件并退出。
3. 机械解析 GNU 7 包（含 `grep`、`sed`、`gawk`、`findutils`、`diffutils` 各自 `Makefile.am` / `local.mk` 与 coreutils `gen-lists-of-programs.sh`）共 122 条工具清单。
4. 强制断言每一条产出 `test_ids` 均真实存在于固定上游归档构建的测试全集中，无匹配行逐字标为 `无上游测试，需自写` 且 `test_ids` 为 `-`；`无上游测试，需自写` 仅表示按目录与命名规则未匹配到上游测试，不代表上游套件未测试该接口（编写自写测试前应先按源码调用核实上游已有覆盖）。glibc 测试仅解析 AArch64 `make check` 常规 4 变量（`tests`、`tests-internal`、`tests-container`、`tests-static`，不收 `tests-time64`/`xtests`/`tests-mcheck`，不展开 `tests-special` 宏）；匹配规则按显式钉死、精确/去尾数字（保护数字后缀隔离）、仅按连字符 `-` 切分的已知接口最长前缀、倒置词序与无分隔符精确匹配执行，且凡以 `_chk` 结尾或连字符拆分后剩余后缀段含 `chk`/`fortify` 的 FORTIFY 检查测试一律排除、不映射到非 `_chk` 基础符号。
5. 同输入与规则连跑两次输出逐字节一致。

## 输出 TSV 格式与 15 列定义

输出严格遵守 koine [`docs/governance/metadata.md#数据文件`](../../docs/governance/metadata.md#数据文件) 方言：UTF-8 无 BOM、LF 换行、带尾换行、无空行、每行严格 15 列；空值写 `-`，字面 `-` 转义为 `\-`，反斜杠/制表符/换行/回车分别转义为 `\\`/`\t`/`\n`/`\r`，列表列以 `;` 分隔无空格且项内 `;` 转义为 `\;`。

| # | 列名 | 类型 | 含义 |
| --- | --- | --- | --- |
| 1 | `item_key` | 标量 | 全表唯一键，形如 `<domain>:<interface_name>` |
| 2 | `domain` | 标量 | 所属域：`posix_option`、`posix_interface`、`gnu_extension`、`linux_syscall`、`gnu_utility` |
| 3 | `interface_name` | 标量 | 选项名、接口/符号名、系统调用名或工具名 |
| 4 | `source_spec` | 标量 | 上游规范/版本及符号版本或系统调用号来源 |
| 5 | `symbol_kind` | 标量 | 类别：`option`、`function`、`data`、`macro_or_nonshared`、`syscall`、`utility`、`utility_script`、`utility_symlink` |
| 6 | `interface_family` | 标量 | 接口功能族（如 `file_io`、`threads_sync`、`lx_events_five`、`shell_coreutils`） |
| 7 | `service_mapping` | 列表 | 承接服务或运行库映射（两路均不提供的缺口写 `none-gap`，`gap_native_linux_only` 写 Linux 路径承接服务） |
| 8 | `scope_entry` | 标量 | 对应的 koine 目标全集条目名 |
| 9 | `scope_version` | 标量 | 从目标全集页机械解析得到的交付版本（`0.7`、`0.8` 或 `0.9`） |
| 10 | `delivery_status` | 标量 | 交付状态（7 值，见下表） |
| 11 | `matrix_layer` | 标量 | 矩阵分层（9 值，见下表） |
| 12 | `consumers` | 列表 | 关键上层消费方（如 `cpython`、`go`、`lean`、`bash`、`coreutils`、`kosmo_compat`），无则 `-` |
| 13 | `test_match_status` | 标量 | `matched` 或 `无上游测试，需自写` |
| 14 | `test_ids` | 列表 | 匹配到的上游测试 ID 列表（`ltp:`、`glibc:`、`bash:`、`coreutils:` 前缀），无则 `-` |
| 15 | `notes` | 标量 | 缺口原因、`KD-58`/`KD-318`/`Q-097` 备注或受限语义说明，无则 `-` |

枚举定义：

- **`delivery_status`（7 值）**：`target_native`（原生路径目标交付）、`target_linux`（Linux 兼容路径目标交付）、`pending_owner_af_unix`（冻结态为 0 行，仅作 `--af-unix pending` 兼容值）、`gap_option_unsupported`（ADR-0034 决策 8 缺口选项）、`gap_baseline_version`（基线版本未提供）、`gap_native_linux_only`（原生缺口、Linux 路径承接）、`gap_out_of_scope`（共 266 行，含 Linux 55 + GNU 211；该状态本身即代表 `OD-K213` 初始标记（非最终排除），不论该行 `notes` 是否另写——266 行中 Linux 55 行与 GNU 8 行在 `notes` 显式写明 `OD-K213`，其余 203 行 GNU 备注只记技术原因、同属初始标记；0.8 实例化 `Q-097` 照问 `io_uring`/`bpf`/`perf`/密钥环/内核模块/`ptrace`，`ptrace` 不在 266 行内：`linux_syscall:ptrace` 为 `target_linux`（`linux_base_userspace`），`gnu_extension:ptrace` 为 `gap_native_linux_only`（原生缺口、由 Linux 路径承接））。
- **`matrix_layer`（9 值）**：原生侧 `native_core`（POSIX 核心/标准选项与工具，1,380 行）、`native_extended`（非内部 GNU 扩展与辅助脚本，1,649 行）、`native_abi_internal`（`_` 开头内部 ABI 符号，723 行）、`native_gap`（原生非 `target_native` 缺口，299 行）——按 `OD-K212`，原生兼容通过率分母随清单定为 3,029 行（`native_core` 1,380 + `native_extended` 1,649），`native_abi_internal` 723 与 `native_gap` 299 只跟踪、不计入；Linux 侧 `linux_smoke`（最小启动冒烟）、`linux_ecosystem`（生态运行时依赖）、`linux_base_userspace`（基础用户态）、`linux_desktop`（桌面兼容前部）、`linux_gap`（Linux 初始排除标记，非最终排除）。

## 单元测试

单测全部在临时目录内动态构造极简合成夹具，无需真实上游归档（在禁止写入系统临时目录的环境请显式设置 `TMPDIR` 指向数据盘目录）：

```bash
TMPDIR=<repo-tmp-dir> python3 -I -B test_generate.py -v
```

或使用 `unittest` 发现模式：

```bash
python3 -I -B -m unittest discover -s . -p "test_*.py" -v
```

## OD-K210 公开库边界

本目录全部文件（脚本、规则 JSON、文档与单元测试）严格遵守 OD-K210 公开仓库边界：

- 不包含 POSIX/ISO 标准正文、C 函数原型或规范说明文字；
- 不包含任何上游发布归档、源码或 Makefile 片段摘抄（`test_generate.py` 100% 使用自编最小合成夹具）；
- 不包含本机绝对路径、邮箱、个人账号名、模型名或厂商标识。

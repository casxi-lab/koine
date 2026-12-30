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
  --af-unix pending
```

常用参数：

- `--inputs`：存放按 `inputs.json` 登记的固定上游输入目录（只读）。
- `--koine`：固定提交的 koine 仓库目录，用于机械解析 `plans/krepi-target-v0.{7,8,9}.md` 中的 `scope_entry -> scope_version` 映射（只读）。
- `--manifest`：`inputs.json` 路径。
- `--rules`：`rules/` 目录路径。
- `--out`：输出 TSV 路径。
- `--summary-out`：可选，写出各域计数、匹配统计与输出 SHA-256 摘要 JSON。
- `--af-unix {pending,native,linux}`：控制 `KD-318(a)` 中 `posix_interface:socketpair` 的交付状态（默认 `pending` -> `pending_owner_af_unix`；`native` -> `target_native`；`linux` -> `gap_native_linux_only`）。
- `--skip-hash-check` / `--skip-count-assertions`：仅用于极简合成夹具单测，正式生成不得启用。

### 硬断言与确定性保证

1. 逐项校验 `inputs.json` 中全部上游输入与 koine 目标全集文件的字节大小和 SHA-256，不匹配立即中止。
2. 强制核对 ADR-0034 全部 15 项计数，任何偏差触发停止条件并退出。
3. 机械解析 GNU 7 包（含 `grep`、`sed`、`gawk`、`findutils`、`diffutils` 各自 `Makefile.am` / `local.mk` 与 coreutils `gen-lists-of-programs.sh`）共 122 条工具清单。
4. 强制断言每一条产出 `test_ids` 均真实存在于固定上游归档构建的测试全集中，无匹配行逐字标为 `无上游测试，需自写` 且 `test_ids` 为 `-`。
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
| 7 | `service_mapping` | 列表 | 承接服务或运行库映射（缺口项统一 `none-gap`） |
| 8 | `scope_entry` | 标量 | 对应的 koine 目标全集条目名 |
| 9 | `scope_version` | 标量 | 从目标全集页机械解析得到的交付版本（`0.7`、`0.8` 或 `0.9`） |
| 10 | `delivery_status` | 标量 | 交付状态（`target_native`、`target_linux`、`pending_owner_af_unix`、`gap_option_unsupported`、`gap_baseline_version`、`gap_native_linux_only`、`gap_out_of_scope`） |
| 11 | `matrix_layer` | 标量 | 矩阵分层（`native_core`、`native_extended`、`native_abi_internal`、`native_gap`、`linux_smoke`、`linux_ecosystem`、`linux_base_userspace`、`linux_desktop`、`linux_gap`） |
| 12 | `consumers` | 列表 | 关键上层消费方（如 `cpython`、`go`、`lean`、`bash`、`coreutils`、`kosmo_compat`），无则 `-` |
| 13 | `test_match_status` | 标量 | `matched` 或 `无上游测试，需自写` |
| 14 | `test_ids` | 列表 | 匹配到的上游测试 ID 列表（`ltp:`、`glibc:`、`bash:`、`coreutils:` 前缀），无则 `-` |
| 15 | `notes` | 标量 | 缺口原因、`KD-58`/`KD-318`/`Q-097` 备注或受限语义说明，无则 `-` |

## 单元测试

单测全部在临时目录内动态构造极简合成夹具，无需真实上游归档：

```bash
python3 -I test_generate.py -v
```

或使用 `unittest` 发现模式：

```bash
python3 -I -m unittest discover -s . -p "test_*.py" -v
```

## OD-K210 公开库边界

本目录全部文件（脚本、规则 JSON、文档与单元测试）严格遵守 OD-K210 公开仓库边界：

- 不包含 POSIX/ISO 标准正文、C 函数原型或规范说明文字；
- 不包含任何上游发布归档、源码或 Makefile 片段摘抄（`test_generate.py` 100% 使用自编最小合成夹具）；
- 不包含本机绝对路径、邮箱、个人账号名、模型名或厂商标识。

# 2026-10-09 同输入参考库性能比较

- 任务：`cas/M10/T17`；日期按 America/Los_Angeles，正式测量的 UTC 日期为 2026-10-10。
- 工作 COMPLETE；结果 QUALIFIED。选定输入的数学证书、测量完整性与独立复算 PASS；结论限本机、指定版本和完整请求范围。未建立新的统计采用门，不改写 T16 工程采用或此前 strict 失败。
- Casxi 冻结提交 `7e08e1d7aa4e356e1bf6a4c3e3c1e810e115f365`，分支 `perf/integrated-algebra-kernels`；测量前后工作树干净，197 个受绑定源码文件一致。本轮不修改数学核心，不更新独立功能工作树。
- 结论：96 项完整请求的 p50 等权几何平均比值 Casxi / Sage 为 0.381699，Casxi 在 80 项较快；28 项因式分解 Casxi / 直接 FLINT 为 1.077213，FLINT 在 16 项较快。后续优化优先调查非首一/有理系数分解和较高次数重根计数。

## 输入与语义

复用上一轮 60 项外部/已揭示性能请求（外部 40、已揭示 20），再加入原 56 例中可直接保持语义的 36 项，共 96 请求、88 个不同精确多项式。逐项保存原表达式、宽度、闭区间端点、重数和 Casxi max_work；前 60 项为 1,000,000，旧 36 项为 5,000,000。请求数为 factor 28、roots 24、count 16、refine 16、solve 12；次数分别为 2–12、2–16、2–16、2–6、2–8。所有字面量均为整数/有理数；十进制与科学记数输入不在适配范围。

旧 56 例剩余 20 项逐项登记排除原因：12 项需要保留原有理表达式定义域的求解、4 项连续会话、4 项错误/预算请求。没有约掉分母后当作相同问题。直接 python-flint 本轮只适配 28 项 factor；这不表示 FLINT C 库没有精确根算法。矩阵、复根、多变量等新功能未纳入此次比较。

根结果要求完整、重数正确、严格全局排序与分离，细化满足原请求宽度；有理根输出精确点，计数包括闭区间端点。本次没有重新逐项重复计时全部 2,389 个多项式 / 11,945 个压力请求；已揭示语料属于回归负载，不是新的留出集。

## 环境与后端

同一台 Apple M2 Pro、16 GiB、ARM64 macOS 26.5.2。Casxi 使用 Rust 1.99.0 的原生优化构建；所有参考依赖安装和功能预检均在正式计时前结束。串行执行，参考原生数学库线程数固定为 1。

| 实现 | 实际环境与路径 |
| --- | --- |
| Casxi | 普通 Rust std；T16 原生二进制与真实 work/取消/资源检查保持不变 |
| SymPy Python | SymPy 1.14.0、Python 3.14.8，实际多项式类型 DMP_Python |
| SymPy FLINT | SymPy 1.14.0、Python 3.14.8、python-flint 0.9.0 / FLINT 3.6.0，实际类型 DUP_Flint；根操作仍经 SymPy 算法，不能称为 FLINT 原生根算法 |
| 直接 FLINT | python-flint 0.9.0 / FLINT 3.6.0、Python 3.14.8；精确 AST 解析、有理多项式 factor、首一因子结果编码 |
| SageMath | SageMath 10.9、Python 3.12.15、FLINT 3.3.1、PARI 2.17.3、GMP 6.3.0、MPFR 4.2.2；394 个 conda-forge 安装包身份与预定计划一致 |

Sage 的 QQ[x] 表示使用 FLINT，但本版本默认有理多项式 factor 调到 PARI；闭区间根数 API 调到 PARI polsturm，不能由名称推定现代 PARI 内部仍采用 Sturm 算法。根适配器先完整分解，再调用非线性因子的 AA 精确实根，转换为经认证的有理区间并全局分离；线性因子直接给精确有理点。输出区间从 64 位精度开始，按分离和宽度要求增精，通常比 Casxi 粗隔离请求所需更窄；算法及完成的精度工作不同。

Sage 每个 worker 显式设置并读回 PARI 与实际已加载 FLINT 的线程数为 1；绑定的动态库为 `sage-env/lib/libflint.21.0.dylib`。没有按输入保留计算结果；保留数学库的域对象、降次矩阵等常驻缓存。SymPy 每次请求结束清除 core、CRootOf、factorint 缓存，清理计入 drop；请求内缓存正常启用，缓存清理通常约占完整耗时 1%–2%。没有人为逐请求 gc.collect。不同语言的对象生命周期和内部缓存不能完全等同。

## 计时与验证

固定 5 批，每批每个实现新开进程、每请求 40 次；共 25 进程、82,400 正式观测，每个可比实现—请求组合 200 次。五个实现轮换五个执行位置，请求顺序在奇数批反向、每批再旋转 17 位，直接 FLINT 在旋转后筛选 factor。首样本全部保留，无补跑、替换或删样本。每响应墙钟限时 10 秒；导入启动限时 Sage 180 秒、其余 30 秒。正式串行执行用时 189.20 秒。

共同计时范围为持久 worker 内的原表达式解析、多项式构造、计算、完整精确结果格式化和数学临时对象释放。进程启动、模块导入、IPC、独立数学检查不计入。Casxi 预分配报告缓冲，报告复制耗时由原测量器排除；Python 端传输 JSON 的序列化在计时外。各实现的阶段边界不同，不能直接用 compute_ns 排出纯内核快慢。没有跨库内存、取消延迟或资源契约等价性测量，参考实现不模拟 Casxi work/位数/cell 限额。

正式测量前的 412 个实现—请求结果全部通过数学验证：精确 AST 核对输入系数，完整因式分解由 SymPy Python 与 FLINT 交叉检查，独立 fractions.Fraction 多项式 Sturm 检查器核验根区间唯一性、完整性、重数、闭端点计数、全局次序与目标宽度；没有拿参考根算法检查自身根结果。正式观测全部成功并匹配已验证证书哈希，零超时、资源拒绝或结果漂移，最终源码/输入/脚本/二进制身份 PASS。

分析器有 8 项合成自测，普通及优化 Python 模式均 PASS。另行直接读取 25 份 raw/receipt 重算：82,400 样本完整、全部 412 个 p50 与分析器逐项相同；独立审计还核对总体比值、各操作与分块方向。

## 结果

以下单位为 **微秒**，每格是各请求 p50 的等权几何平均；每个请求先合并五批 200 样本取 p50。不是混合请求总体的中位数，也不是按实际业务频率加权的延迟。

| 操作 | 请求数 | Casxi | SageMath | SymPy Python | SymPy FLINT | 直接 FLINT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 因式分解 | 28 | 53.69 | 66.13 | 1613.53 | 1269.00 | 49.84 |
| 实根隔离 | 24 | 145.22 | 810.68 | 2072.06 | 1590.42 | — |
| 闭区间根计数 | 16 | 35.87 | 39.62 | 1765.18 | 1697.05 | — |
| 根区间细化 | 16 | 229.32 | 964.46 | 1885.21 | 1652.66 | — |
| 多项式等于零求解 | 12 | 91.53 | 517.12 | 1626.69 | 1293.62 | — |

相对表统一为 **Casxi 耗时 / 参考耗时**，小于 1 表示 Casxi 较快。p95 为每请求 200 样本的 nearest-rank（ceil(0.95n)），再对比值取几何平均；五批范围是描述性最小/最大值，不是置信区间或验收门。

| 参考实现 | 可比请求 | p50 比值 | p95 比值 | 五批 p50 比值范围 | Casxi 较快项 |
| --- | ---: | ---: | ---: | --- | ---: |
| SageMath | 96 | 0.381699 | 0.286442 | 0.367282–0.395026 | 80/96 |
| SymPy Python | 96 | 0.048937 | 0.049709 | 0.048215–0.050869 | 96/96 |
| SymPy FLINT | 96 | 0.059374 | 0.057805 | 0.059040–0.061903 | 96/96 |
| 直接 FLINT | 28 | 1.077213 | 0.891826 | 1.021069–1.100227 | 12/28 |

Casxi 对 Sage 的总体比值对应本组约 2.62 倍速度、61.83% 较少时间；对两种 SymPy 分别约 20.44 倍和 16.84 倍。直接 FLINT 的 factor 完整请求几何平均为 49.84 us，Casxi 为 53.69 us，即 Casxi 多用约 7.72% 时间。它们的 p95 汇总方向与 p50 不同，应分别报告。

分开输入组后结论如下；直接 FLINT 对外部组只比较 12 项 factor，旧组只比较 16 项。

| 输入组 | 请求数 | Casxi / Sage | Casxi / SymPy Python | Casxi / SymPy FLINT | Casxi / 直接 FLINT（仅 factor） |
| --- | ---: | ---: | ---: | ---: | ---: |
| 外部与已揭示语料 | 60 | 0.3373 | 0.0546 | 0.0663 | 1.0055 |
| 旧负载兼容子集 | 36 | 0.4691 | 0.0407 | 0.0494 | 1.1343 |

Sage 对比中 Casxi 各操作胜项为 factor 18/28、roots 24/24、count 11/16、refine 16/16、solve 11/12。所有分操作汇总的五批快慢方向一致；但 Sage 有 6 个单项、直接 FLINT 有 3 个单项跨批换向，不能宣称每项都稳定。

## 差距与下一轮方向

| 请求 | Casxi p50（us） | 参考 p50（us） | 参考较快倍数 | 优先调查 |
| --- | ---: | ---: | ---: | --- |
| `legacy:factor_nonmonic_8:factor` | 358.417 | FLINT 82.938 | 4.32 | 非首一分解；同例 Sage 143.020 us，也快 2.51 倍 |
| `legacy:factor_nonmonic_6:factor` | 257.875 | FLINT 76.084 | 3.39 | 相邻规模是否具有共同原因；同例 Sage 113.771 us |
| `external:formula-a6b7b59d413164f5:factor` | 274.562 | FLINT 83.208 | 3.30 | 有理系数规范化、模素数选择、重构与候选试除；同例 Sage 87.459 us |
| `external:seeded-41503169143aba3c:factor` | 182.437 | Sage 54.375 | 3.36 | 一般非首一输入；同例 FLINT 65.978 us |
| `legacy:roots_count_8:count` | 268.146 | Sage 72.583 | 3.69 | 重根/较高次数计数的预处理、序列构造与符号求值 |
| `revealed:acceptance-86d83978d86f17c1:count` | 84.916 | Sage 36.355 | 2.34 | 另一结构的计数差距，避免只追合成重根例 |

首例为 `(2*x+1)*(3*x-2)*(x^8+2*x+2)`；旧计数例为 `((x-1)*...*(x-8))^2`。两例均在五批保持 Casxi 较慢，足以作为下一轮画像与受控实验的目标。上表调查项是候选解释，尚未证明因果热点。

直接 FLINT factor 的阶段占比跨请求中位数约为 parse 35.6%、compute 29.4%、format 37.5%，Casxi compute 约 96.8%；各阶段中位数不必相加为 100%。因此完整请求接近不能证明 Casxi 的原生分解内核已接近 FLINT。下一轮应保留完整请求视角，同时另设相同精确系数对象入口；根算法比较还需统一目标精度。Sage 根默认更细，现有结果不支持仅凭倍率就整体重写求根算法。

## 预检失败与保留范围

- 初版 SymPy 适配器把线性有理根保留成非点隔离区间，独立数学证书检查拒绝；修正为在计时内求精确 `-TC/LC` 后重新预检通过。原 316 项捕获、旧适配器和 `certificate-failure.json` 保存在 `preflight-linear-interval/`，不混入正式性能。
- 首次 Sage smoke 对十进制字符串的预期不符合 QQ[x] 原生解析能力；保留 `sage-smoke-preflight-failed.json`，明确拒绝该语法。冻结 96 请求的原输入、端点及宽度均无此语法；最终 17 项 smoke（Sage 13、两种 SymPy 各 2）PASS。
- 安装期间并行冷导入曾超过一次 30 秒 smoke 限时，停止后在安装完成环境中验证；不是正式算法超时。正式 25 个进程全部成功。
- 本轮不覆盖跨库内存、极高次数/大系数极限、全部压力语料、完整 CAS 功能、Casxi 系统或 Raspberry Pi。结果不构成所有 CAS 的普遍排名，也不更改先前工程采用状态。

## 证据与复现

协调入口为 [CAS 当前状态](../../archive/cas.md) 和 [CAS 计划](../../../plans/archive/cas.md)。实现工作树：`/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/performance-integration`。以下路径均相对该工作树的 `artifacts/reference-comparison/20261010/`，原始输出、脚本和隔离依赖仍按组件生成物规则保留，不是版本化备份。

| 本地证据（相对本轮目录） | SHA-256 |
| --- | --- |
| `inputs.json` | `7c47cbf8b9f06a0d604fefe10aa4a08d2f1a8ac1586e044bd5e3a5611514e89f` |
| `input_manifest.json` | `6e3d40334c50680dffbadb49043c7cb101a62e32922f303fdce072a56523f6be` |
| `environment.json` | `68e079e0883e137c59a2a0f2d80166eccf5eb5f0fab6890cbe8d92db35fd60b4` |
| `sage-install-plan.json` | `1930d43f3ba0750f59f79dee2c08ca1737ca185d682c51c04afd7001f3bf0504` |
| `sage_environment.json` | `fee0f6a632d77db238d55cf2dfb20d1e40c2aba699469c2b2ec74c151986d192` |
| `smoke.json` | `10cd16f4150e69b5d43cc8967a7ae63568549a5cccf4a75be32ef1f0decaa936` |
| `verification.json` | `9e8f034ffd01888ac8da700a70dd00ee3a943c0991d20e8aab20bc9cdff3d652` |
| `measure/plan.json` | `c051e0e285f134e2436ca5cf9ecff2418d9400fe72ca68f5ff68f84f8f4f7c6e` |
| `measure/summary.json` | `b0c2ec7439a4b34f4a0715e8a38556276519efdabb936f3d83b2d618a2fc52d4` |
| `analysis.json` | `c90e00cdb3ed62ab4b1a59c78e9fcdb30f9cbf384bfa002150a761c5de12508e` |
| `independent-audit.json` | `1152e100117f2fe6dff2576f9a7b30178651ae85d227f541700b789ef8e6b770` |

`measure/plan.json` 逐项绑定所有 9 个 Python 入口/适配器的 SHA-256、输入、环境、原生二进制与执行排列；`measure/summary.json` 与 25 个 `.receipt.json` 绑定每份 `.jsonl`、`.stdin.txt`、`.stderr.log`。`analysis.json` 保留 96 项逐实现 p50/p95、各批统计、57 组汇总、差距表和 320 个源证据哈希。环境收据核对实际包版本和关键动态库/核心文件，不宣称对全部安装文件重哈希。

原生构建收据 `artifacts/integration/external-build/summary.json` SHA-256 为 `771ca406cafc1e0850da1042a6514031e78ba063c7de4273f2cc1cd672d1befe`；其中源码清单身份为 `a922947580d7eec1cef6a14ce0bdd1031a50f77daad15c4ff311aa9aed7ff4fd`，原生二进制为 `91030b2386c77f65e29e2727f04b4117d48cffada1f306967e1b923b4f26322c`。

只读复算可使用本轮 `venv/bin/python` 导入 `analyze_comparison` 并调用 `analyze(Path(...))`，与现存 JSON 对象比较；不要覆盖现存分析或再次调用会写 `verification.json` 的检查入口。重新计时时建立并登记新的同层实验目录，复制冻结脚本/输入与经验证的环境引用，依次运行 `run_comparison.py check`、`run_comparison.py check-sage`、`verify_comparison.py`、`run_comparison.py measure`、`analyze_comparison.py`，生成新的环境和源码身份；运行器拒绝复用已有输出目录。已存在的本轮测量只能读取，不能靠改名/删样本追加至所需结论。

新 Python 环境、Sage 及包缓存均在本轮 artifacts 下，原 CAS `.venv` 未改；无全局 PATH/shell 初始化改动。此次只提交协调计划/状态/报告；无推送、PR、Linear 更新、发布或设备验收。

后端核对参考：[Sage QQ 多项式表示](https://doc.sagemath.org/html/en/reference/polynomial_rings/sage/rings/polynomial/polynomial_rational_flint.html)、[Sage 10.9 有理域分解源码](https://github.com/sagemath/sage/blob/10.9/src/sage/rings/rational_field.py)、[Sage 多项式根计数接口](https://doc.sagemath.org/html/en/reference/polynomial_rings/sage/rings/polynomial/polynomial_element.html)、[python-flint 多项式接口](https://python-flint.readthedocs.io/en/latest/fmpq_poly.html)、[SymPy 多项式接口](https://docs.sympy.org/latest/modules/polys/reference.html)。本机实际安装版本、线程读回及适配器语义以绑定收据为准。

# 2026-10-26：system/M20/T03 LLVM、native provider 与 glibc-native 校验器采用公共机制并改写测试（T03 第二十一批）

- 日期/时区：2026-10-29（America/Los_Angeles）。
- Task / Milestone：`system/M20/T03`（归档与校验器），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；前批见 [T03 第二十批](2026-10-26-m20-t03-lean-partition-mechanics.md)，设计与分批计划见 [T03 第十二批](2026-10-26-m20-t03-layout.md)。
- 工作状态：IN PROGRESS（PR E 第五组，也是最后一组校验器；其后为最终清理）。
- 验证结果：QUALIFIED（宿主检查 PASS，收据 `artifacts/validation/20261029T191426Z/summary.json`，head `fec0904cdda82b9a3ee4008d5fc7d67904ca6f27`，dirty false，10 步退出码 0；完整 Python 主机测试 2,299 项仅余既有 `test_feature_gate` 一项错误）。
- 此次范围与完成条件：
  - 校验器提交：LLVM 运行时配置、native runtime providers 与 glibc native 配置三个校验器导出 `RECORD`，`run` 接收它，用共享的 `invocation`、`read_json` 与加载代码封印；provider 的封印同时覆盖它共用成员读取器的 LLVM 校验器，platform-data 子模块以自己的 `SEALED` 取代 `loaded_digest`，glibc 校验器按原顺序检查两组封印。记录文件改为具名常量，本地 `field`、`NULL`、`is_schema_one` 改用共享版本；失败回执、消息与检查顺序不变。至此每个记录都直接注册自己的条目，过渡用的 `adapted!` 宏与不再有调用者的 `sources_flag` 一并删除。
  - 测试提交：三份测试改写到测试支持层（`Subject` 常量与夹具、按 id 选行的类型化 JSON 路径、`Tar` 合成归档，`receipts`/`boundaries`/`properties` 模块）；每个表格改为 `rejections!` 组，每个拒绝断言目标规则的消息，旧测试名全部保留。测试数由 47 项变为 35 项加 129 个生成用例。provider 的查找属性按规则的两半拆分（只缺 personality 的查找、不再列出 personality 的必需集合，另加一个通过该规则的对照），不再沿用旧用例那种同时缺四个导出、无法区分的输入。
  - 绑定：hub（`local_inputs` 25、26、33、34、39、41、42、134）、GNU 审计的 provider 输入与 CPython provider 审计的 platform-data 输入重绑被编辑文件；glibc-native 清单把 GNU 审计清单作为支持契约绑定，因此该行随之更新，glibc-native 的 `REVIEWED` 每个提交各重封一次，与设计预计一致；不动投影，投影守卫对两个提交均报告 0 违规。
- 仓库/分支/精确提交：casxi-system `work/m20-t03-native-mechanics`，从 `main@38ce539` 派生，提交 `d3ed630`（校验器）＋ `fec0904`（测试），PR #51 按授权在检查通过后由代理合入 `main@f61d0872fbbd955bd773812de1be2ed48728c27f`；casxi-build `docs/system-m20-t03-native-mechanics`。

## 代理决定（本批）

- 测试由工作流起草，每个文件一名起草者、一名独立评审者；合入前另跑一轮独立评审工作流（校验器等价、三个测试文件、绑定与封印各一名评审，每项发现再由一名反驳者核查）。评审提出两项。其一，`sources_flag` 已无调用者，反驳者确认属实，并入校验器提交删除，无需重绑。其二，provider 查找属性的旧输入不能单独检验 personality；反驳者认为这是旧测试遗留、并非本次引入，但承认其机制属实，按用户“不必一比一、纠正非最佳实践”的要求拆分。为确认新测试有效，依次从校验器中删去规则的两半，每次只有对应的那个测试失败，随后恢复校验器文件。没有其他发现。
- 起草者提出的开放问题按保守方式处理：LLVM、provider 的合成归档保持旧的无根形式，glibc 沿用 stub 测试的 `Tar::under`；provider 收据测试仍对仓库本身运行；glibc 合成夹具的成员计数仍用校验器导出的 `member_counted`。若干弱化用例只由 `REVIEWED` 封印拒绝而无结构规则，这是现有校验器设计，本批不增加规则。
- 第五个本地 `append` 测试助手与设计 3.3 节列出的 `Scratch::append` 留到最终清理统一处理（改动已绑定的测试，需随清理重绑）。
- 第一次运行相关 Python 测试时用了 `unittest tests.<模块>` 形式，因测试模块导入同目录模块而报 29 个导入错误；改用 `unittest discover -s tests -p <文件>` 后全部通过，属于调用方式问题，与改动无关。

## 验证

- 校验器提交后，用未改动的旧测试作为参照：全部测试通过。LLVM、provider、glibc native（默认与 `--sources`）、GNU 审计、stub dispositions 与 hub 的回执，与同一批记录在 `main` 上的运行相比所有结果字段一致，仅被编辑文件与重绑清单的摘要不同；非法参数的用法输出逐字节相同；CPython provider 与 ctypes 的 Python 测试通过。
- 测试提交后：runtime 测试由 1,309 项增至 1,426 项；回执仅测试文件、重封行与重绑清单的摘要不同；相关 Python 测试 231 项通过。
- `cargo xtask check --skip-python` PASS：收据见上；完整 Python 主机测试日志 `projects/calculator/artifacts/casxi-cas/scratch/l23-design/gates/prE5-unittest.log`（相对 Repository 根）。
- 未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- 后续：最终清理（测试支持层 `Scratch::append` 与各处本地副本、testing.md 中测试支持层的说明、残留的被取代助手），以及设计 §7.4 的最终检查。
- 回退：两个提交，回退恢复本地助手、过渡注册宏与原测试。

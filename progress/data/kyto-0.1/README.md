# kyto 0.1 的数据文件

本目录放 [kyto 0.1 计划](../../../plans/kyto-0.1.md) 中各开工记录冻结的长清单。它是数据文件目录，不是历史记录：文件不受 TS-19 的 8 KB 限制，随所属记录 PR 合入，按 TS-03 不计入任务预算；开工记录与批次记录以“文件 @ 提交，共 N 项”引用它们。写法同 [kalyx 0.2 的数据文件](../kalyx-0.2/README.md)：UTF-8 的 TSV，制表符分列，第 1 行是表头，没有注释行与空行，空值写 `-`。目录位置由 `kyto/0.1/H00/T00` 的 [开工记录](../../history/kyto/2026-11-12-h00-t00-start.md) 写定。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [h00-t00-layout.tsv](h00-t00-layout.tsv) | `kyto/0.1/H00/T00` D1 的工作区与 crate 布局：路径、所属 crate、职责、验证等级与所在批次 | `path`、`kind`、`crate`、`role`、`level`、`pr` | 开工记录冻结，此后只减不增 |
| [h00-t00-dependencies.tsv](h00-t00-dependencies.tsv) | 同一任务的外部依赖：精确版本、特性、使用者、首次引入的批次、发布日、最低 Rust 版本与许可证（2026-11-12 查 crates.io） | `crate`、`version`、`features`、`used_by`、`first_pr`、`published`、`msrv`、`license` | 开工记录冻结，此后只减不增 |
| [h00-t00-sources.tsv](h00-t00-sources.tsv) | D3 的出处：官方资料（kyto 只引用这些）的版本与 SHA-256，实机观察与本仓库记录（只在本清单） | `id`、`kind`、`source`、`revision`、`sha256`、`supports` | 开工记录冻结，此后只减不增 |
| [h00-t00-bounds.tsv](h00-t00-bounds.tsv) | D3 按板给出最低引导程序版本的各个下限与依据 | `id`、`field`、`values`、`at_least`、`source`、`note` | 开工记录冻结，此后只减不增 |
| [h00-t00-readings.tsv](h00-t00-readings.tsv) | D1–D6 的细化与读法 | `id`、`criterion`、`reading`、`basis` | 开工记录冻结，此后只减不增 |
| [h00-t00-tests.tsv](h00-t00-tests.tsv) | 判据中写定个数的负例与例对应的测试及所在批次 | `id`、`criterion`、`kind`、`test`、`place`、`pr` | 开工记录冻结，此后只减不增 |
| [h00-t00-doc-locations.tsv](h00-t00-doc-locations.tsv) | D6 要改写的 kyto 文档位置（kyto@`e372a4f` 的行号）与所在批次 | `file`、`lines`、`passage`、`pr` | 开工记录冻结，此后只减不增 |
| [h00-t01-requirements.tsv](h00-t01-requirements.tsv) | `kyto/0.1/H00/T01` D1 的需求清单：编号、所属的组、行为、对应的判据、代码与测试 | `id`、`group`、`behaviour`、`criterion`、`code`、`tests`、`gap` | 开工记录冻结，此后只减不增；`tests` 列随批次补上新加的测试 |
| [h00-t01-tests.tsv](h00-t01-tests.tsv) | 同一任务各判据写定个数的负例与例对应的测试及所在批次 | `id`、`criterion`、`kind`、`test`、`place`、`batch` | 开工记录冻结，此后只减不增 |
| [h00-t01-sources.tsv](h00-t01-sources.tsv) | D3 录制转录的来源、截取范围与替换值（不写原值），与派生方法 | `id`、`source`、`sha256`、`range`、`use`、`replacements` | 开工记录冻结，此后只减不增 |
| [h00-t01-readings.tsv](h00-t01-readings.tsv) | 同一任务 D1–D6 的细化与读法，及发现的处置 | `id`、`criterion`、`reading`、`basis` | 开工记录冻结，此后只减不增 |
| [h00-t02-layout.tsv](h00-t02-layout.tsv) | `kyto/0.1/H00/T02` 的新增与改动模块：路径、所属 crate、职责、验证等级与所在 PR（照抄 krepi 的文件另标） | `path`、`kind`、`crate`、`role`、`level`、`pr` | 开工记录冻结，此后只减不增 |
| [h00-t02-dependencies.tsv](h00-t02-dependencies.tsv) | 同一任务新增的外部依赖与锁定的传递依赖：精确版本、特性、使用者、首次引入的 PR、发布日、最低 Rust 版本与许可证（2026-11-13 查 crates.io） | `crate`、`version`、`features`、`used_by`、`first_pr`、`published`、`msrv`、`license` | 开工记录冻结，此后只减不增 |
| [h00-t02-sources.tsv](h00-t02-sources.tsv) | 同一任务的出处：设备型号与数据手册、包与照抄的 krepi 文件（提交与 blob）带版本与 SHA-256，本仓库记录与负责人决定只带提交或日期 | `id`、`kind`、`source`、`revision`、`sha256`、`supports` | 开工记录冻结，此后只减不增 |
| [h00-t02-tests.tsv](h00-t02-tests.tsv) | 同一任务各判据对应的测试与记录及所在批次 | `id`、`criterion`、`kind`、`test`、`place`、`batch` | 开工记录冻结，此后只减不增 |
| [h00-t02-readings.tsv](h00-t02-readings.tsv) | 同一任务 D1–D6 的细化与读法，及发现的处置 | `id`、`criterion`、`reading`、`basis` | 开工记录冻结，此后只减不增 |
| [h00-t02-doc-locations.tsv](h00-t02-doc-locations.tsv) | D6 与格式改动要改写的 kyto 文档位置（kyto@`227816c` 的行号）与所在 PR | `file`、`lines`、`passage`、`pr` | 开工记录冻结，此后只减不增 |
| [e00-t00-readings.tsv](e00-t00-readings.tsv) | `kyto/0.1/E00/T00` D1–D6 的细化与读法，及发现与评审意见的处置 | `id`、`criterion`、`reading`、`basis` | 开工记录冻结，此后只减不增 |
| [e00-t00-parameters.tsv](e00-t00-parameters.tsv) | 同一任务提案中每个候选逐项写的参数（D1–D3 比较表的各行）与出处规则 | `id`、`criterion`、`parameter`、`source_rule`、`basis` | 开工记录冻结，此后只减不增 |
| [e00-t00-sources.tsv](e00-t00-sources.tsv) | 同一任务提案须引用的平台出处：官方 PDF 带版本与 SHA-256（2026-11-14 下载，其中 5 份与研究所记的 SHA-256 相同），官方文档仓库带提交，内核源码为参考、带提交与文件的 SHA-256，项目组工件带日期与 SHA-256，本仓库记录只带提交；批 1 候选的数据手册写在提案中 | `id`、`kind`、`source`、`revision`、`sha256`、`supports` | 开工记录冻结，此后只减不增；批 2 第一份补充所引的器件资料与渠道页面 16 项由 2026-11-22 横握重做的 [计划变更](../../history/kyto/2026-11-23-landscape-redo-plan-change.md) 准许、随 [批 2 的记录](../../history/kyto/2026-11-22-e00-t00-batch2.md) 加入（TS-06 准许的扩大，22 项增为 38 项；补充另引的 4 份目录页不属这一类，只在提案的出处表中）；批 3 第二份补充所引的器件资料与渠道页面 31 项由 [ADR-0061 的计划变更](../../history/kyto/2026-11-22-landscape-7in-plan-change.md) 会话推出 4 准许、随 [批 3 的停止记录](../../history/kyto/2026-12-02-e00-t00-stop.md) 加入（38 项增为 69 项；经销商托管的 `midas-070` 与目录页不属这一类） |
| [e00-t00-doc-locations.tsv](e00-t00-doc-locations.tsv) | D5 的 ADR 提交要改的 krepi 目标全集位置（casxi-build@`945926e` 的行号）与 D6 要改写的 kyto 文档位置（kyto@`f447c36` 的行号）及所在 PR | `file`、`lines`、`passage`、`pr` | 开工记录冻结，此后只减不增；行号在该 PR 时重写，处数不变 |
| [e00-t01-readings.tsv](e00-t01-readings.tsv) | `kyto/0.1/E00/T01` D1–D6 的细化与读法，及发现与评审意见的处置 | `id`、`criterion`、`reading`、`basis` | 开工记录冻结，此后只减不增 |
| [e00-t01-parameters.tsv](e00-t01-parameters.tsv) | 同一任务提案中每个候选逐项写的参数（D1–D3 比较表的各行，及按 ADR-0046 写在代价中的一项）与出处规则 | `id`、`criterion`、`parameter`、`source_rule`、`basis` | 开工记录冻结，此后只减不增 |
| [e00-t01-sources.tsv](e00-t01-sources.tsv) | 同一任务提案须引用的平台与标准出处：官方 PDF 与内核设备树（参考，带提交）沿用 E00/T00 的副本（2026-11-14 复核 SHA-256 相同），USB-IF 的 HID 1.11 与 HID Usage Tables 1.6 带版本与 SHA-256（2026-11-14 下载），项目组工件带日期与 SHA-256，本仓库记录只带提交；批 1 候选的数据手册与设计文件写在提案中 | `id`、`kind`、`source`、`revision`、`sha256`、`supports` | 开工记录冻结，此后只减不增；批 2 补充（穹顶片键盘）所引的器件资料与渠道页面 14 项由 2026-11-23 横握重做的 [计划变更](../../history/kyto/2026-11-23-landscape-redo-plan-change.md) 会话推出 5 准许、随 [批 2 的停止记录](../../history/kyto/2026-12-10-e00-t01-stop.md) 加入（TS-06 准许的扩大，23 项增为 37 项；只用于所查的范围的页面与 Nicomatic 的资料不属这一类，只在提案的出处表中） |
| [e00-t01-doc-locations.tsv](e00-t01-doc-locations.tsv) | D5 的 ADR 提交要改的 krepi 目标全集位置（casxi-build@`21ed0ca` 的行号）与 D6 要改写的 kyto 文档位置（kyto@`f447c36` 的行号）及所在 PR | `file`、`lines`、`passage`、`pr` | 开工记录冻结，此后只减不增；行号在该 PR 时重写，处数不变 |
| [m00-t00-readings.tsv](m00-t00-readings.tsv) | `kyto/0.1/M00/T00` D1–D6 的细化与读法，及发现与评审意见的处置 | `id`、`criterion`、`reading`、`basis` | 开工记录冻结，此后只减不增 |
| [m00-t00-parameters.tsv](m00-t00-parameters.tsv) | 同一任务提案中逐项写的参数（D1、D3 按工具写，D2 与 CP-T2 按组合写，P16 按工具）与出处规则 | `id`、`criterion`、`parameter`、`source_rule`、`basis` | 开工记录冻结，此后只减不增 |
| [m00-t00-sources.tsv](m00-t00-sources.tsv) | 同一任务提案须引用的平台出处：CM5 数据手册沿用 E00/T00 的副本（2026-11-15 重新下载，SHA-256 相同），GitHub 托管 `ubuntu-24.04-arm` 镜像说明带提交、镜像版本与 SHA-256（2026-11-15 下载），`ubuntu-24.04` 镜像说明同（批 2 按 ADR-0047 的计划变更加入），kyto 文档带提交，项目组工件带日期与 SHA-256，本仓库记录只带提交；工具与 GitHub 大文件存储文档的出处写在提案中 | `id`、`kind`、`source`、`revision`、`sha256`、`supports` | 开工记录冻结，此后只减不增；2026-11-15 的计划变更（ADR-0047，会话推出第 4 条）准许加 `gh-x64-image` 1 项（20 → 21） |
| [m00-t00-doc-locations.tsv](m00-t00-doc-locations.tsv) | D5 的 ADR 提交要改的接口清单位置（casxi-build@`780ff63` 的行号）与 D6 要改写的 kyto 文档位置（kyto@`f447c36` 的行号）及所在 PR | `file`、`lines`、`passage`、`pr` | 开工记录冻结，此后只减不增；行号在该 PR 时重写，处数不变 |
| [e00-t02-readings.tsv](e00-t02-readings.tsv) | `kyto/0.1/E00/T02` D1–D6 的细化与读法，及发现与评审意见的处置 | `id`、`criterion`、`reading`、`basis` | 开工记录冻结，此后只减不增 |
| [e00-t02-parameters.tsv](e00-t02-parameters.tsv) | 同一任务提案中每个候选逐项写的参数（D1–D3 比较表的各行）与出处规则 | `id`、`criterion`、`parameter`、`source_rule`、`basis` | 开工记录冻结，此后只减不增 |
| [e00-t02-sources.tsv](e00-t02-sources.tsv) | 同一任务提案须引用的平台、监管与参考出处：CM5 与 CM5IO 的官方 PDF 沿用 E00/T00 的副本（2026-11-15 重新下载逐字节相同），CM5IO 设计文件、产品简介、Pi 5 电源说明、CM5IO 限流开关的制造商数据手册、内核设备树（参考，带提交）与美国 49 CFR 173.185、175.10（eCFR 时点）于 2026-11-15 取得，带版本与 SHA-256，官方文档仓库只带提交，项目组工件带日期与 SHA-256，本仓库记录只带提交；批 1 候选的数据手册写在提案中 | `id`、`kind`、`source`、`revision`、`sha256`、`supports` | 开工记录冻结，此后只减不增；批 2 软包补充所引的电芯资料与渠道页面 91 项由 2026-11-19 的 [计划变更](../../history/kyto/2026-11-19-e00-t02-pouch-plan-change.md) 准许、随 [批 2 的停止记录](../../history/kyto/2026-11-22-e00-t02-stop.md) 加入（TS-06 准许的扩大，25 项增为 116 项） |
| [e00-t02-doc-locations.tsv](e00-t02-doc-locations.tsv) | D5 的 ADR 提交要改的 krepi 目标全集位置（casxi-build@`a50c524` 的行号）与 D6 要改写的 kyto 文档位置（kyto@`2736a16` 的行号）及所在 PR | `file`、`lines`、`passage`、`pr` | 开工记录冻结，此后只减不增；行号在该 PR 时重写，处数不变；L9 由 2026-11-16 的 [计划变更](../../history/kyto/2026-11-16-scope-plan-change.md) 加入（TS-06 准许的扩大，8 项增为 9 项） |
| [e00-t03-readings.tsv](e00-t03-readings.tsv) | `kyto/0.1/E00/T03` D1–D6 的细化与读法，及发现与评审意见的处置；与 E00/T00 相同的规则引 `e00-t00-readings.tsv` 的条号 | `id`、`criterion`、`reading`、`basis` | 开工记录冻结，此后只减不增 |
| [e00-t03-parameters.tsv](e00-t03-parameters.tsv) | 同一任务提案中每个候选逐项写的参数（D1–D3 比较表的各行，含翻盖的穿铰链与视角）与出处规则 | `id`、`criterion`、`parameter`、`source_rule`、`basis` | 开工记录冻结，此后只减不增 |
| [e00-t03-sources.tsv](e00-t03-sources.tsv) | 同一任务提案须引用的平台出处：官方 PDF 与内核源码（参考，带提交）沿用 E00/T00 的副本（2026-11-18 复核 SHA-256 相同），本仓库记录只带提交，项目组工件带日期与 SHA-256；候选的数据手册写在提案中 | `id`、`kind`、`source`、`revision`、`sha256`、`supports` | 开工记录冻结，此后只减不增 |
| [e00-t03-doc-locations.tsv](e00-t03-doc-locations.tsv) | D5 的 ADR 提交要改的 krepi 目标全集位置（koine@`240190ac` 的行号）与 D6 要改写的 kyto 文档位置（kyto@`2ae223e` 的行号）及所在 PR | `file`、`lines`、`passage`、`pr` | 开工记录冻结，此后只减不增；行号在该 PR 时重写，处数不变 |
| [e00-t04-readings.tsv](e00-t04-readings.tsv) | `kyto/0.1/E00/T04` D1–D6 的细化与读法，及发现与评审意见的处置；与 E00/T01 相同的规则引 `e00-t01-readings.tsv` 的条号 | `id`、`criterion`、`reading`、`basis` | 开工记录冻结，此后只减不增 |
| [e00-t04-parameters.tsv](e00-t04-parameters.tsv) | 同一任务提案中每个候选逐项写的参数（D1–D3 比较表的各行，含 Fn 层、合盖压键与穿铰链的信号）与出处规则 | `id`、`criterion`、`parameter`、`source_rule`、`basis` | 开工记录冻结，此后只减不增 |
| [e00-t04-sources.tsv](e00-t04-sources.tsv) | 同一任务提案须引用的平台与标准出处：官方 PDF 与内核设备树（参考）沿用 E00/T00 的副本，HID 1.11 与 HUT 1.6 沿用 E00/T01 的副本（2026-11-18 复核 SHA-256 相同），本仓库记录只带提交，项目组工件带日期与 SHA-256；候选的数据手册写在提案中 | `id`、`kind`、`source`、`revision`、`sha256`、`supports` | 开工记录冻结，此后只减不增 |
| [e00-t04-doc-locations.tsv](e00-t04-doc-locations.tsv) | D5 的 ADR 提交要改的 krepi 目标全集位置（koine@`240190ac` 的行号）与 D6 要改写的 kyto 文档位置（kyto@`2ae223e` 的行号）及所在 PR | `file`、`lines`、`passage`、`pr` | 开工记录冻结，此后只减不增；行号在该 PR 时重写，处数不变；L8、L9 由 2026-11-18 的 [计划变更](../../history/kyto/2026-11-18-e00-t04-md25-plan-change.md) 加入 |
| [m00-t01-readings.tsv](m00-t01-readings.tsv) | `kyto/0.1/M00/T01` D1–D5 的细化与读法：候选与部件配对、尺寸来源、发现与评审意见的处置 | `id`、`criterion`、`reading`、`basis` | 开工记录冻结，此后只减不增 |
| [m00-t01-parameters.tsv](m00-t01-parameters.tsv) | 同一任务提案中每个形态候选逐项写的参数（布局、尺寸表、布局图、交期与到位条件、纸模记录各项）与出处规则 | `id`、`criterion`、`parameter`、`source_rule`、`basis` | 开工记录冻结，此后只减不增 |
| [m00-t01-sources.tsv](m00-t01-sources.tsv) | 同一任务提案须引用的出处：CM5 数据手册沿用 E00/T00 的副本，三份横握提案、ADR、硬件平台契约与研究文档带本仓库提交，项目组工件带日期与 SHA-256；人体测量资料写在提案中 | `id`、`kind`、`source`、`revision`、`sha256`、`supports` | 开工记录冻结，此后只减不增 |
| [m00-t01-doc-locations.tsv](m00-t01-doc-locations.tsv) | D4 的 ADR 提交要改的位置（koine@`79756225` 的行号）与 D5 要改写的 kyto 文档位置（kyto@`2ae223e` 的行号）及所在 PR | `file`、`lines`、`passage`、`pr` | 开工记录冻结，此后只减不增；行号在该 PR 时重写，处数不变 |
| [h00-t03-readings.tsv](h00-t03-readings.tsv) | `kyto/0.1/H00/T03` D1–D6 的细化与读法、负责人第 90 批的回答及发现的处置 | `id`、`criterion`、`reading`、`basis` | 开工记录冻结，此后只减不增 |
| [h00-t03-sources.tsv](h00-t03-sources.tsv) | 同一任务的出处：自检载荷的上游文件与许可（带提交与 SHA-256）、定时序的 ktema 收据（带提交与 SHA-256）、旧原型的实机观察与 kyto 的录制转录（带 SHA-256）；官方文档与源码只带提交，本仓库与负责人决定只带提交或日期 | `id`、`kind`、`source`、`revision`、`sha256`、`supports` | 开工记录冻结，此后只减不增；`kyto-self-test` 一行的提交与 SHA-256 由批 1 记录填写 |
| [h00-t03-layout.tsv](h00-t03-layout.tsv) | 同一任务在 kyto 与 ktema 新增与改动的文件：路径、所属 crate、职责、验证等级与所在 PR | `path`、`kind`、`crate`、`role`、`level`、`pr` | 开工记录冻结，此后只减不增 |
| [h00-t03-tests.tsv](h00-t03-tests.tsv) | 同一任务各判据对应的测试、回读与实机运行及所在批次 | `id`、`criterion`、`kind`、`test`、`place`、`batch` | 开工记录冻结，此后只减不增 |
| [h00-t03-doc-locations.tsv](h00-t03-doc-locations.tsv) | D6 与批 1 使之不实的 kyto 文档位置（kyto@`851950c` 的行号）与所在 PR | `file`、`lines`、`passage`、`pr` | 开工记录冻结，此后只减不增；只在批 1 有相应改动时才改的各行，不需要时移出 |

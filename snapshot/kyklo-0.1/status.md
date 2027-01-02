# kyklo 0.1 阶段：当前状态（由台账生成，非权威）

- 由台账生成，非权威：由台账代理从台账的事件渲染，与状态页同格式（koine/0.3/A05/T02）；项目切换之前与回退之后以 git 上的状态页为准，链接指向 koine 的 main。
- 里程碑与任务由台账推出：里程碑表照 T08 由任务的状态推出，任务表由宣称与事件推出，说明一格写判据勾选、批次与批内阶段和最新合并的记录（koine/0.3/A05/T06）。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kyklo/0.1/B00 | COMPLETE | PASS | 仓库与规则；2 个任务；T00、T01 COMPLETE |
| kyklo/0.1/B01 | PLANNED | NOT RUN | 语料与证据；1 个任务 |
| kyklo/0.1/C00 | COMPLETE | PASS | 给别的项目的文字；4 个任务；T00–T03 COMPLETE |
| kyklo/0.1/C01 | IN PROGRESS | NOT RUN | 记录格式；1 个任务；T00 IN PROGRESS |
| kyklo/0.1/M00 | IN PROGRESS | NOT RUN | 构造模型；4 个任务；T00–T02 COMPLETE；T03 IN PROGRESS |
| kyklo/0.1/M01 | IN PROGRESS | NOT RUN | 几何端口；3 个任务；T00 IN PROGRESS |
| kyklo/0.1/P00 | PLANNED | NOT RUN | 命令与行模式；3 个任务 |
| kyklo/0.1/P01 | PLANNED | NOT RUN | 触摸里不等别人的部分（浮动）；1 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kyklo/0.1/B00/T00 | COMPLETE | PASS | D1–D5 勾选；批 2；[2026-12-31-b00-t00-close](../../progress/history/kyklo/2026-12-31-b00-t00-close.md) |
| kyklo/0.1/B00/T01 | COMPLETE | PASS | D1–D6 勾选；批 2；[2027-01-01-b00-t01-close](../../progress/history/kyklo/2027-01-01-b00-t01-close.md) |
| kyklo/0.1/B01/T00 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/C00/T00 | COMPLETE | PASS | D1–D6 勾选；批 1；[2026-12-31-c00-t00-close](../../progress/history/kyklo/2026-12-31-c00-t00-close.md) |
| kyklo/0.1/C00/T01 | COMPLETE | PASS | D1–D5 勾选；批 2；[2026-12-31-c00-t01-close](../../progress/history/kyklo/2026-12-31-c00-t01-close.md) |
| kyklo/0.1/C00/T02 | COMPLETE | PASS | D1–D5 勾选；批 2；[2026-12-31-c00-t02-close](../../progress/history/kyklo/2026-12-31-c00-t02-close.md) |
| kyklo/0.1/C00/T03 | COMPLETE | PASS | D1–D5 勾选；批 2；[2027-01-01-c00-t03-close](../../progress/history/kyklo/2027-01-01-c00-t03-close.md) |
| kyklo/0.1/C01/T00 | IN PROGRESS | NOT RUN | 批 1（opened）；[2027-01-02-c01-t00-start](../../progress/history/kyklo/2027-01-02-c01-t00-start.md) |
| kyklo/0.1/M00/T00 | COMPLETE | PASS | D1–D5 勾选；批 3；[2027-01-01-m00-t00-close](../../progress/history/kyklo/2027-01-01-m00-t00-close.md) |
| kyklo/0.1/M00/T01 | COMPLETE | PASS | D1–D5 勾选；批 3；[2027-01-01-m00-t01-close](../../progress/history/kyklo/2027-01-01-m00-t01-close.md) |
| kyklo/0.1/M00/T02 | COMPLETE | PASS | D1–D5 勾选；批 2；[2027-01-01-m00-t02-close](../../progress/history/kyklo/2027-01-01-m00-t02-close.md) |
| kyklo/0.1/M00/T03 | IN PROGRESS | NOT RUN | D1–D3 勾选；批 1（recording）；[2027-01-02-m00-t03-batch1](../../progress/history/kyklo/2027-01-02-m00-t03-batch1.md) |
| kyklo/0.1/M01/T00 | IN PROGRESS | NOT RUN | D3 勾选；批 2（opened）；[2027-01-02-m01-t00-batch1](../../progress/history/kyklo/2027-01-02-m01-t00-batch1.md) |
| kyklo/0.1/M01/T01 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/M01/T02 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/P00/T00 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/P00/T01 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/P00/T02 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/P01/T00 | PLANNED | NOT RUN | 未开工 |

## 活动位数

| 活动位数 | 决定 | 日期 |
| --- | --- | --- |
| 3 | OD-Y03 | 2026-12-23 |

## 待负责人决定

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-Y01 | 2026-12-25 | 写完请求文字就立项；没有真实几何的版本可以打标签，写明没有几何能力；1.0 加外部文件与触摸，文件格式是 GeoGebra 读写再加 i2g；可以组合 kalyx 的步骤，近似坐标也向它要；几何值归 kalyx，构造记录归 kyklo，页面数据归 kyklo、kosmo 会签；拖动途中少量保存，整次算一步撤销；交点固定编号，并检查整段移动；圆锥现在提请求，排在 0.5；触摸只求留位；四份请求过目后全发。Q3 与它的两次追问、请求发不发没有照推荐项；Q9 当次跳过，后来在 OD-Y02 答 | [ADR-0126](../../docs/decisions/0126-kyklo-project.md) |
| OD-Y02 | 2026-12-25 | 批准，起草并开立项 PR，合并前再请他批准；同方向再按一次就继续；交点走回来不停，在状态区列出；不做的单子照定；触摸在 1.0 里是浮动内容；几何值由谁定义在立项 ADR 里写定；仓库在 0.6 首次进设备镜像之前转公开 | [ADR-0126](../../docs/decisions/0126-kyklo-project.md) |
| OD-Y03 | 2026-12-25 | 主线 C、M、P、B；0.1 照现在的切法，即必做 18 个任务、56 个 PR，触摸另有 1 个任务、5 个 PR，不挡过门，必做的超过 84 个 PR 就停下请他定；同时 3 个任务。前缀当时答 GD 与 OD-G，与别的编号相撞，由 OD-Y04 改定 | [ADR-0126](../../docs/decisions/0126-kyklo-project.md) |
| OD-Y04 | 2026-12-25 | 前缀 YD 与 OD-Y；合并与评审照 krino 与 kamp；由研究会话接着作项目会话；每版收尾准在 x86_64 的托管机上手动跑一次，结果只作记录 | [ADR-0126](../../docs/decisions/0126-kyklo-project.md) |
| OD-Y05 | 2026-12-25 | 意见现在发；以后的意见与补充由另一个代理核过就发、事后告诉他，范围、版本、归属这类要他决定的仍先问；`kyklo/0.1/C00/T00` 的 koine PR 由 kyklo 的会话合并。第一题的题面把 8 项同意、18 项请改误写成 9 与 17 | [ADR-0126](../../docs/decisions/0126-kyklo-project.md) |
| OD-Y06 | 2026-12-25 | 批准，等自检通过再合并。只开 0.1，不包括转公开、打标签与开 0.2；头一批任务先不开，等他说可以开新任务 | [2026-12-31-owner-decisions-plan-change](../../progress/history/kyklo/2026-12-31-owner-decisions-plan-change.md) |
| OD-Y07 | 2026-12-26 | 跟 kamp 一样改：每件登一条延后的发现，写明谁跟、等什么、最晚何时；到期没有自动提醒，由 kyklo 的项目会话盯着。改动随 kyklo 的下一次计划变更做 | [2026-12-31-owner-decisions-plan-change](../../progress/history/kyklo/2026-12-31-owner-decisions-plan-change.md) |
| OD-Y08 | 2026-12-26 | 任务会话自行决定（负责人自己写的，不是选项） | [2026-12-31-owner-decisions-plan-change](../../progress/history/kyklo/2026-12-31-owner-decisions-plan-change.md) |
| OD-Y09 | 2027-01-02 | 第 1 种，紧凑的二进制写法（与推荐相同） | [2027-01-02-c01-t00-start](../../progress/history/kyklo/2027-01-02-c01-t00-start.md) |

## 发现登记

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| YD-01 | 2026-12-25 | OPEN | [立项记录](../../progress/history/kyklo/2026-12-25-founding.md) | （中）krepi 的计划文字还照 kyklo 没有计划、没有立项写：`plans/krepi-target-scope.md` 的 791、816、817、828 行，例如 `koine@586311fc2:plans/krepi-target-scope.md:791`「kyklo 还没有立项」；`plans/krepi-target-v0.2.md` 的第 32 题写 `koine@586311fc2:plans/krepi-target-v0.2.md:116`「还没有写进 ADR」 | krepi 的项目会话改自己的页：立项写成 ADR-0126，第 32 题引它的决策 11；第 119 行讲转公开，时间已定（决策 22）。kyklo 的项目会话告知并跟到改完 | — |
| YD-04 | 2026-12-25 | OPEN | [立项记录](../../progress/history/kyklo/2026-12-25-founding.md) | （中）kosmo 与 kyklo 锁的 kalyx 不是同一版：kosmo `v0.2.0` 锁 kalyx 0.1.0，kyklo 0.1 锁 `v0.2.0`。0.2 取用 kosmo 以后，一个程序里不许有两个 kalyx | 0.2 实例化时照 kosmo 锁的一版走，写进取用 kosmo 的任务；`kyklo-model` 里取数的一个文件可能要改 | — |
| YD-05 | 2026-12-25 | OPEN | [立项记录](../../progress/history/kyklo/2026-12-25-founding.md) | （中）在 kosmo `v0.2.0` 的主机窗口里，上、下、上一页、下一页四个键没有键义；应用久不取事件时，松键会丢。两点 kosmo 都已登记（UD-156、UD-145），还没有随标签发布 | 0.2 实例化时看所锁的标签有没有这两处改动：没有的，自己补四个键义，松键丢失时照多来的一次 `FocusIn` 处理；真键盘与真窗口上的试验要另请负责人准许；补记（2026-12-31，progress/history/kosmo/2026-12-31-checkpoint-v0.3.0-dev.1.md）：两处改动都已随 kosmo `v0.3.0-dev.1` 发布：主机窗口改用显示协议第 2 版，四个键有了键义（UD-156，`kosmo@1717e921`）；键盘溢出后焦点算离开（UD-145，`kosmo@31d29226`）。0.2 锁这个标签或更新的，就不用自己补键义；溢出后仍不补发松键，照“收到焦点离开就当作全部键松开”做 | — |
| YD-06 | 2026-12-31 | OPEN | `kyklo/0.1/B00/T00` 批 1 的审查（kyklo#3） | （中）布局表把测试用的参考实现 `crates/kyklo-reference/` 放在最高的 Z 层、只作开发依赖，并且不许依赖真实内核的适配（`koine@588b6084b:docs/research/kyklo-target/z-engineering-coordination.md:105`）；层序检查又把开发依赖算进去（同页，`koine@588b6084b:docs/research/kyklo-target/z-engineering-coordination.md:132`）。所以 S 至 N 层的 crate 都不能在开发依赖里用它，它自己也不能依赖真实内核：0.4 的“真实内核与独立参考”对照（`koine@588b6084b:plans/kyklo-target-scope.md:1353`）没有一个 crate 可以放 | 0.4 实例化 Z04 时，在建 `kyklo-reference` 之前二选一，并同时改 `layout.toml` 与 `layout` 检查：在 Z 层另设一个只作开发依赖的对照测试 crate，准许它同时依赖真实内核的适配与参考实现；或写明哪几个 crate 可以在开发依赖里用参考实现，并保证它不进发布构件的依赖图 | — |
| YD-07 | 2026-12-31 | OPEN | `kyklo/0.1/B00/T00` 批 1 的审查（kyklo#3） | （中）布局表把几何的工作进程 `crates/kyklo-geometry-worker/` 放在 I 层（`koine@588b6084b:docs/research/kyklo-target/z-engineering-coordination.md:94`），照层序，E、J、Y、H 四层的 crate 都可以依赖它；同页的工程要点却写“工作进程由 N 启动，不被别的 crate 引用”（`koine@588b6084b:docs/research/kyklo-target/z-engineering-coordination.md:162`）。`layout` 检查照布局表实现，拦不住这种依赖 | 0.2 实例化 I10 时（`koine@588b6084b:plans/kyklo-target-scope.md:1282`），在建 `kyklo-geometry-worker` 之前收窄谁可以依赖它：给 `layout.toml` 加一项“只许哪些 crate 依赖”，或在别的 crate 的禁止依赖名单里逐个写上它 | — |
| YD-08 | 2026-12-31 | OPEN | `kyklo/0.1/B00/T00` 批 1 的审查（kyklo#3） | （中）`numbers` 检查对只许屏幕坐标的 crate 只扫描源码记号，不推导类型，只拦列出的直接写法。拦不住的有：包装屏幕或精确类型的结构体、宏展开出来的代码、`&mut` 输出参数、函数指针与闭包、间接的关联类型（含输入一侧的 `Self::In` 与定义在另一个 `impl` 里的）、只写在 `impl` 一级的泛型约束、同时含两类类型的自身类型，以及公开的浮点字段与返回浮点的函数。多数已写进检查的说明，其余由批 2 补写；在 0.1 靠评审把关，主要防线（私有字段、没有转换函数、编译失败测试）不受影响 | 0.2 实例化 I01、建屏幕数值清单时（`koine@588b6084b:plans/kyklo-target-scope.md:1274`）一并决定：要不要改用带类型信息的检查，或核对公开接口的清单，把包装结构体与公开浮点这几类也拦住 | — |
| YD-09 | 2026-12-31 | OPEN | `kyklo/0.1/B00/T00` 批 2 的审查（kyklo#4） | （中）`deps` 检查以离线方式读取两个工作区的依赖信息（`cargo metadata --locked --offline --all-features`），需要解析图里每个包都已下载；而前面的 `clippy` 与 `test` 只下载本机平台与默认特性要用的包，工作流里也没有单独的下载步骤。以后加入只在别的平台用的依赖，或不默认启用的可选依赖时，全新的 CI 机器会在 `deps` 报离线错误，缓存齐全的开发机却能通过；读取失败时直接返回，清单与锁文件的检查结果也看不到。它是误报，不会放过不合规的依赖；现有 35 个包不受影响 | 0.2 实例化时写进取用 kosmo 的任务，或在第一次加入这类依赖之前做：在 `deps` 之前对两个工作区各运行一次 `cargo fetch --locked`（放在 `xtask` 里，不改必过检查的工作流），并在读取失败时仍输出其余检查的结果 | — |
| YD-11 | 2026-12-31 | OPEN | `kyklo/0.1/C00/T02` 批 1（写登记表与几何区域格式稿时查出） | （中）研究页有三处写法，会让作答的人推出锁定隐藏的对象是什么，或者知道有这样的对象。一、`koine@389ac4736:docs/research/kyklo-target/y-view-rendering-selection.md:1575`的例句“圆 c 与一个隐藏的对象的交点（左）”：左、右两个标号只用于两圆相交，等于说出隐藏的是圆，与 N14 出口表“不说种类”不合。二、`koine@389ac4736:docs/research/kyklo-target/n-documents-platform.md:69`与同页 1499 行：只在图里有锁定隐藏的对象时才不写数目，所以不写数目就等于说“有”。三、`koine@389ac4736:docs/research/kyklo-target/y-view-rendering-selection.md:979`的“没有检查：三点共线、平角”：事件的种类可能只来自隐藏的步骤 | 直接父对象是锁定隐藏的，说明里不写作法、标号与角色；到上限的说明在任何图里都用同一种写法；没有检查的事件种类只列看得见的步骤带来的。由目标全集 0.2 的 Y15、0.3 的 N08、0.6 的 N14 处置，实例化时承接 | — |
| YD-12 | 2026-12-31 | OPEN | `kyklo/0.1/C00/T02` 批 1（写登记表与几何区域格式稿时查出） | （中）N14 的出口表（`koine@389ac4736:docs/research/kyklo-target/n-documents-platform.md:1484`起，二十行）缺三行：导出值申报的读取集合；锁定隐藏的对象自己的导出值；变换像的自动名字，例如锁定隐藏了 A，看得见的像却叫 A′，等于说出有一个 A | 出口表补这三行，同页“逐行走遍二十行”的检查一起改。由目标全集 0.3 的 N05、0.6 的 N14 处置，实例化时承接 | — |
| YD-13 | 2026-12-31 | OPEN | `kyklo/0.1/C00/T02` 批 1（写登记表与几何区域格式稿时查出） | （中）没有值的对象，错误条放在哪里，两页的规则相反：`koine@389ac4736:docs/research/kyklo-target/n-documents-platform.md:828`放在它最后的位置，`koine@389ac4736:docs/research/kyklo-target/y-view-rendering-selection.md:1045`放在仍有值的父对象旁边，没有这样的父对象就只写在状态行里 | 取后一种；那个父对象是锁定隐藏的时，不放在它旁边。由目标全集 0.3 的 N08 处置，实例化时承接 | — |
| YD-14 | 2026-12-31 | OPEN | `kyklo/0.1/C00/T02` 批 1（写登记表与几何区域格式稿时查出） | （低）研究页 N03 有两处与现在的文字或数不合。`koine@389ac4736:docs/research/kyklo-target/n-documents-platform.md:404`说构造记录“登记表里没有这一项”，而 `koine@389ac4736:plans/kyklo-0.1.md:114`要登记表写明构造记录归 kyklo；同一节示例表里次数 16 的两个坐标写约 1.8 KB，照 kalyx 公布的编码重算约 1.7 KB | 下次改 N03 时一起改：前一处改成“登记表里写明它不是共享值”，后一处换成重算的数并写明算法 | — |
| YD-18 | 2026-12-31 | OPEN | `kyklo/0.1/C00/T00` 批 1（写条目页与请求登记时查出） | （中）整段检查的预算用完怎样答，研究页与 kalyx 的答复不合。`koine@389ac4736:docs/research/kyklo-target/s-construction-model.md:1101` 写“预算用完是‘未认证’，不是错误”；kalyx 会签时答照用 `ResourceLimit`，是错误，不带查到的位置（`koine@389ac4736:progress/data/kamp-0.1/c00-t01-dispositions.tsv:58`）。条目页与需求页已照答复写：只送一段时，kyklo 把这一段记成没有查完 | 由目标全集 0.4 的 S10 处置，实例化时照答复写，并定下几段一起送时怎样记；研究页加一句注记 | — |
| YD-19 | 2026-12-31 | OPEN | `kyklo/0.1/C00/T00` 批 1（写条目页与请求登记时查出） | （中）目标全集 0.5 的门点名公切线与语料 K29 各有一个检查（`koine@389ac4736:plans/kyklo-target-scope.md:490`），入口要靠请求 R20，kalyx 没有答收不收。研究页的退路是标“未实现”（`koine@389ac4736:docs/research/kyklo-target/e-objects-constructions.md:1107`），而 0.5 的退路表与“不挡门的”几条都没有点到公切线，没有写那时怎样过门 | 0.5 实例化时在退路表补一行，或把公切线移出门；由负责人定 | — |
| YD-23 | 2027-01-01 | OPEN | `kyklo/0.1/B00/T01` 关闭记录的审查（koine#2308） | （低）kyklo 仓库的历史里还有一处不合写法规则的链接：`README.md` 曾写 kamp 的 `casxi-lab/` 仓库路径，而交付计划“公开仓库的写法”一条规定，对方转公开之前不写它的链接与路径。`kyklo@978958115` 起当前页已经改掉；到 `kyklo@c17bf9e63cde8bdefe6dcd1eca62c21c306fdac4` 为止可达的 90 个提交里，84 个的 `README.md` 仍带这条路径，别的文件与提交说明都没有。kyklo 现在私有，kamp 也不在禁写名称的仓库之列，所以不是泄露，也不触发停止条件 | 转公开之前的暴露复核（目标全集 Z11，0.6 首次进入设备镜像之前）把它列进清单：那时 kamp 已经公开，写明后不用处置；仍私有的，照 Z11 负例二列给负责人，由负责人决定重写历史、新建干净的根提交或照原样留着。在那之前不改写历史 | — |
| YD-27 | 2027-01-01 | OPEN | `kyklo/0.1/M00/T02` 批 2 的第 2 次改后核对（kyklo#20，附注 2） | （中）两处 4,096 位的检查没有测试单独守住：`kyklo@8acc2ffb7411d50c03158c2b836d4062736ac460:crates/kyklo-model/src/branch_rules.rs:912`（`recast_circle_turn` 的保向分支）与同一文件第 803 行（`recast_rotate_angle` 的 `RationalTurn` 一支）。现有的超限断言只用反向的变换，那时 `negate_turn` 自己也查位数，所以单独删去这两处检查，测试照样通过。代码本身是对的 | 下一个改到 `branch_rules.rs` 的任务顺带各加一条断言：保向的变换遇到超过 4,096 位的参数，答位数超限的错误 | `kyklo/0.1/M01/T02` |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| YD-02 | 2026-12-25 | RESOLVED | [立项记录](../../progress/history/kyklo/2026-12-25-founding.md) | （中）kosmo 的计划还照 kyklo 没有立项写：`plans/kosmo-target-scope.md` 的 960、977、1107 行，例如 `koine@9884a2e87:plans/kosmo-target-scope.md:1107`「kyklo 仍没有 Project」。ADR-0033 另写着 kamp、kyklo、krino 之一在首次发布之前立项时要复核发布次序。它的需求文档写几何对象由提供对象的应用定义，对几何值与 ADR-0126 决策 11 不同 | kosmo 的项目会话改自己的页；kyklo 用 submodule，不请它提前发布；IF-12 的补登推后到 `kyklo/0.1/C00/T02` D2。kyklo 的项目会话告知并跟到改完 | — |
| YD-03 | 2026-12-25 | RESOLVED | [立项记录](../../progress/history/kyklo/2026-12-25-founding.md) | （中）kamp 的计划写 kyklo 没有立项，会签由负责人代看：`koine@586311fc2:plans/kamp.md:150`「还没有立项，分界 ADR 中几何一侧暂由负责人代看」，同样的话还在 `plans/kamp-target-scope.md` 的 172、390、771 行与 `plans/kamp-0.1.md` 的“负责人审批”一条。ADR-0116 的两条复核条件随立项成立 | kamp 的项目会话改自己的页，并复核它的决策 19（触摸在 kyklo 是浮动内容）；分界稿 kyklo 一份 2026-12-24 已由负责人代签，以后的会签由 kyklo 的项目会话做。kyklo 的项目会话告知并跟到改完 | — |
| YD-10 | 2026-12-31 | ABSORBED | `kyklo/0.1/C00/T01` 批 1 的审查（kyklo#5） | （中）构造描述的试验格式规定旋转用的量角倍数和至多 64 项，这是批 1 定的临时值；目标全集 S15 的上限表没有这一项，而 S15 写明各项上限只在那里写数 | 由承接 S15 的 `kyklo/0.1/M00/T01` 在上限表里补这一项，或另定一个数，再与格式页、程序里的常量对齐 | `kyklo/0.1/M00/T01` |
| YD-15 | 2026-12-31 | RESOLVED | `kyklo/0.1/C00/T01` 批 2 的核对（kyklo#6）与关闭记录的审查（koine#2261） | （低）kyklo 仓库两页立场文档有三处措辞漂移，不改技术含义，文件都在 `kyklo@a20833d43`。一、`docs/design/operation-classes.md` 页首写 krepi “defines and owns” 操作类别表，下文对齐一节写 “will define and own”，时态不一。二、同页信任边界一节写 “two-tier”，下面列了三条。三、`docs/design/exported-values.md` 退路一节写每个跨区域的真环都查得出，没有就地说明跨构造的环要由文档服务判断，同页前面的前提已写明 | 下次改这两页的 PR 顺手统一三处措辞；到低级发现集中处置时还没有这样的 PR，就由项目会话处置 | `kyklo/0.1/C00/T02` |
| YD-16 | 2026-12-31 | RESOLVED | `kyklo/0.1/C00/T00` 批 1（写条目页与请求登记时查出） | （低）目标全集里对方的答复有几处停在旧的状态，请求登记表已照新的写。一、`koine@389ac4736:plans/kyklo-target-scope.md:1531` 的 KO-09 写同一个进程的几个画面“合起来也不超过 4,096”；签过的分界稿 `koine@389ac4736:docs/proposals/kamp-boundary.md:420` 写给了 `App::surface_view` 的各算各的。二、同页 335 行与 1533 行的 KO-11 写局部重画“还没有实现”，305 行与 1649 行的补充第 15 条写“拟随 `v0.3.0-dev.1` 发布”；这个标签已于 2026-12-31 推送，两件都在里面 | 下次改目标全集时照 `progress/data/kyklo-0.1/` 的请求表与补充清单改，或改成指向这两个表；补记（2026-12-31，koine#2262）：研究页 Z08 的记法也要改：`koine@389ac4736:docs/research/kyklo-target/z-engineering-coordination.md:889` 写“对方写‘已写进题面’的记成收”，而 krepi 的登记写明这几件是“要负责人定的三处”（`koine@389ac4736:plans/krepi-target-scope.md:817`）。请求登记表已写“由负责人定”，下次改 Z08 时改掉这一句；补记（2026-12-31，koine#2273）：另有三处旧文还写几何区域数据的草案没有写成，实际已由 `kyklo/0.1/C00/T02` 写成（kyklo#9），2026-12-31 送 kosmo，登记为 UD-237，等会签：`koine@eca94477b:plans/kyklo-target-scope.md:1540`（KO-18 一行“带正例与负例的正式草案还没有写成”）、`koine@eca94477b:docs/research/kyklo-target/z-engineering-coordination.md:904`（“初稿由 0.1 交，还没有做”）、`koine@eca94477b:docs/research/kyklo-target/y-view-rendering-selection.md:1688`（“等草案”）。下次改目标全集与研究页时照请求登记表改 | — |
| YD-17 | 2026-12-31 | RESOLVED | `kyklo/0.1/C00/T00` 批 1（写条目页与请求登记时查出） | （中）轨迹断开的原因，研究页与签过的分界稿不合。`koine@389ac4736:docs/research/kyklo-target/j-measurement-loci-evidence.md:945` 让断开的原因用四种说法，第一种是“判别式为零”；`koine@389ac4736:docs/proposals/kamp-boundary.md:430` 写“断开的原因不用‘判别式为零’”，同页 415 行写判别式为零本身不算断开。照研究页做，两圆内切处会把连续的轨迹写成断开 | 由目标全集 0.5 的 J09 处置，实例化时照分界稿写，研究页加一句注记 | — |
| YD-20 | 2026-12-31 | ABSORBED | `kyklo/0.1/C00/T02` 批 2 的审查（kyklo#9） | （低）`kyklo@f4139fcfa975fc6a74f6e09e1aee2bdf51eebee0:AGENTS.md:20` 仍写拖动经 krepi 的焦点与输入交付送来（“Drags arrive through krepi's focus and input delivery”），与同一提交的 `README.md`、`docs/scope.md` 不合：那两页已由 kyklo#9 改成焦点、命令与输入的交付归 kosmo，krepi 供给输入设备 | 由改写那一页的 `kyklo/0.1/B00/T01` 照 `README.md` 的写法改 | `kyklo/0.1/B00/T01` |
| YD-21 | 2027-01-01 | ABSORBED | `kyklo/0.1/M00/T00` 批 1 的审查（kyklo#10） | （低）步骤的检查规则有两份：构造图从描述建图时查一遍（`kyklo@8f393ece272eed31849b55f2d0196b014c4f7a04:crates/kyklo-model/src/graph/mod.rs`），描述的读写另查一遍（同一提交的 `crates/kyklo-model/src/description/validate.rs`）。`kyklo/0.1/M00/T00` 的批 1 不动描述的读写，所以没有合一，只加了两边对照的测试；以后只改一处，那组测试会报错 | 由要同时改两处标号规则的 `kyklo/0.1/M00/T02` 合成一份，编码逐字节不变，用现有的样例与负例证明 | `kyklo/0.1/M00/T02` |
| YD-22 | 2027-01-01 | ABSORBED | `kyklo/0.1/C00/T03` 批 2 的实测（kyklo#16） | （中）`kyklo@c17bf9e63cde8bdefe6dcd1eca62c21c306fdac4:docs/measurements/workload-receipts.md` 第 3 组：两平方根内心式、六个坐标的分子分母各不相同时，3 至 16 位的 14 档 28 个坐标在工作量 2,000,000（S15 的临时值）下都算不出，其中 3 档先撞整数位数上限 4,096；研究页写这种写法“都在 2,000,000 之内”（最大 661,000），只量过分母 10 与 100，两者之间的界线没有量到 | 写 S15 规模上限表时，把 2,000,000 的适用范围写准：只对量过的写法与分母成立，任意分数坐标从 3 位起就可能写“精确值未算出”；0.4 实例化时补测常见的小数坐标（同一分母 10^k），再定这个数，并核风险 R03 的退路够不够 | `kyklo/0.1/M00/T01` |
| YD-24 | 2027-01-01 | RESOLVED | `kyklo/0.1/M00/T02` 批 2 照代码核对格式页时查出（kyklo#20） | （低）构造描述的格式页对圈数附注 `PossiblyDiscontinuous` 的说明不全（`kyklo@f5ddca30f625c212e5fee9011c8dc2b0e7e811f1:docs/formats/construction-description.md:464`）：漏写对调弧的两端、后台重算并掉中间历史、撤销手势时外部变量已换值这三种起因，没有写明只有误差不为零的附着才加，也没有写明按构造图传给下游的每个有向角 | 补全起因与传给下游的规则，线格式的字节不变；kyklo#20 已改 | `kyklo/0.1/M00/T02` |
| YD-25 | 2027-01-01 | RESOLVED | `kyklo/0.1/M00/T02` 批 2 照代码核对格式页时查出（kyklo#20） | （低）构造描述的格式页对圈数附注 `Unconfirmed` 的说明不全（`kyklo@f5ddca30f625c212e5fee9011c8dc2b0e7e811f1:docs/formats/construction-description.md:465`）：漏写照反向的变换重作时，角恰有一边反向这一种起因 | 补上这一种起因，线格式的字节不变；kyklo#20 已改 | `kyklo/0.1/M00/T02` |
| YD-26 | 2027-01-01 | RESOLVED | `kyklo/0.1/M00/T02` 批 2 的审查（kyklo#20，视角 3 的附注）；行为来自 `kyklo/0.1/M00/T00` | （中）`Edit::Move` 可以改量出来的旋转角（`AngleArg::Measured`）的整数倍数，却不给下游的有向角加 `PossiblyDiscontinuous`（`kyklo@f5ddca30f625c212e5fee9011c8dc2b0e7e811f1:crates/kyklo-model/src/graph/edit.rs:1009` 的 `apply_move`）。研究的基础页与 S05 的归类表把改整数参数归为改定义，要求它给下游加这个附注，S08 与格式页也这样写 | `apply_move` 拒绝改整数倍数，只准连续地改常数度数；改倍数走 `Edit::Redefine`，由它加附注；补测试与单点变异。kyklo#20 已改 | `kyklo/0.1/M00/T02` |
| YD-28 | 2027-01-01 | DEFERRED | `kyklo/0.1/M00/T01` 批 3（kyklo#21），承 YD-22 没有做的后一半 | （中）每个坐标的工作量上限 2,000,000（S15 的临时值）够不够，还没有量过常见的小数坐标。`kyklo@4f78cd38f3dfe13d11ee00006a87781a37221514:docs/design/scale-limits.md:32` 一节已把适用范围写准：只对量过的写法与分母成立；分子分母各不相同的任意分数从 3 位起，量过的 14 档 28 个坐标都算不出；分母 100 的 661,000 在 kyklo 仓库里没有可查的收据。同一分母 10^k 的坐标（使用者最常键入的一类）没有逐档量过 | 0.4 实例化时，接入真实几何内核以后补测同一分母 10^k 的坐标，收据进 kyklo 仓库，再定这个数，并核目标全集 0.4 的退路（算不出时显示带误差界的近似）够不够。在那以前保留临时值，不向使用者承诺 | `kyklo/0.1/M00/T01` |
| YD-29 | 2027-01-02 | DEFERRED | `kyklo/0.1/M00/T03` 开工冻结（附表 S12-08、S12-09 两行）与批 1（kyklo#24） | （中）目标全集把 S12 本地撤销与 S13 确定性重放都写成“0.1：全部”，其中有三处要等输入能读文档变量才做得了：S12 第 8 条（取消、停止播放、撤销与重做时，读入变量的输入留在当前接受的值）、第 9 条（变量在中间换过值时有向角的圈数与附注怎样装回），以及 S13 日志里随变量换值写的条目。0.1 的 `Graph` 没有把输入绑到文档变量，撤销用的守卫（`kyklo@426fad5081c2c891bfd982c8a1d6cefc5431904f:crates/kyklo-model/src/undo.rs`、同一提交的 `graph/edit.rs`）要求整图内容与这一项留下时相同，变量一换值就会拒绝撤销。0.1 里没有变量换值，所以现在的行为是对的 | 0.3 实例化时，由 N06（参数与变量，浮动）或 N04 接手，把这三处写进目标全集 0.3 的一行；做的时候改守卫与撤销项的内容（加换值的号），并补 S12 负例 5 与“手势途中插入变量换值”的性质测试。N06 若移到 0.5，这三处跟着移 | `kyklo/0.1/M00/T03` |

---
kind: adr
date: 2026-12-23
status: accepted
projects: [kosmo]
relations:
  - {type: revises, adr: ADR-0043, part: "决策 10 第 3 点与决策 15、16：请求、报告与终态记录只增字段"}
  - {type: refines, adr: ADR-0043, part: "决策 1–4、6–9：二维模板、光标、空位、呈现树与三种版本"}
  - {type: supplements, adr: ADR-0045, part: "L6 的可度量叶子与命令状态；L7 的数学字体、CFF 轮廓与回退次序"}
  - {type: reinterprets, adr: ADR-0045, part: "决策 39 第 1、2 点：CFF 轮廓的量化不改变坐标；“版面不读轮廓”只说界面文字"}
  - {type: implements, adr: ADR-0033, part: "决策 31 的 L1、L2、L3、L6、L7"}
  - {type: applies, adr: ADR-0090, part: "复核条件第 5 条（决策 8 的字体许可结论）"}
delivers: ["kosmo/0.3/F00/T01#D1", "kosmo/0.3/F00/T01#D2", "kosmo/0.3/F00/T01#D3", "kosmo/0.3/F00/T01#D4", "kosmo/0.3/F00/T01#D5"]
basis: [progress/history/kosmo/2026-12-23-f00-t01-start.md]
---

# ADR-0113：kosmo 二维数学与计算流程的补充

- 日期：2026-12-23（America/Los_Angeles）；负责人的决定作于【待填】。
- 编号：0113，2026-12-23T08:33:40Z 由 kosmo 项目会话从台账领取。
- 状态：草稿，待负责人批准。标签的意思：“负责人已定”直接来自所列决定；“规则推出”由已定输入、任务行或现有代码推出；“设计定”是本 ADR 在已定输入之内作的选择，随本 ADR 批准；“待负责人选定”等 q-01 的回答。
- 后续变更：暂无。
- 依据：
  - OD-U135：排版、字体与锁定面的补充合成一份 ADR，数学字体的候选放开 CFF 格式；OD-U136：先后次序。
  - 任务行 `kosmo/0.3/F00/T01`（[0.3 计划](../../plans/kosmo-0.3.md)）与 [开工记录](../../progress/history/kosmo/2026-12-23-f00-t01-start.md)。
  - 核对报告、原型与样张在项目组工件目录 `artifacts/kosmo/0.3-f00-t01/`，不入库。
- 关系：
  - 只增修订 [ADR-0043](0043-kosmo-edit-structure-versions-jobs-events.md) 决策 10 第 3 点与决策 15、16，正文不改，页首“后续变更”随本 PR 加注记；其余各条只细化。
  - 补充 [ADR-0045](0045-kosmo-framework-rendering-determinism.md) 的 L6 与 L7，并改变它决策 39 两处的读法，正文不改，页首随本 PR 加注记：第 2 点“版面不读轮廓”只说界面文字，数学排版要字形的墨迹盒，CFF 没有现成的盒，只能取自轮廓（决策 24）；第 1 点“CFF 轮廓转入时量化一次”照旧成立，只是所锁字体库给出的坐标已在 1/64 像素的网格上，这一次不改变任何值（决策 10）。它的决策 41 写“不预定 0.3 的数学字体”，字体集只收 TrueType 是代码与 kosmo 文档的现状，不是那份 ADR 的决定。
  - 落实 [ADR-0033](0033-kosmo-long-term-plan.md) 决策 31；复核 [ADR-0090](0090-kosmo-display-framework-02-supplement.md) 决策 8 一次（决策 12）。
- 基线：koine@`33f6fe7c7`；kosmo@`611f599`（`v0.2.0`）；kalyx 标签 `v0.2.0` 与 main@`08e233b`。kalyx 对五个问题的答复（基线 main@`41e30dca3`）在项目组工件目录 `artifacts/kalyx/0.3-line/consults-20261223/kosmo-reply.md`。取自 kalyx main 的事实都还没有发布，由 `kosmo/0.3/F07/T00` D2 按 `v0.3.0` 标签重核；与标签不同时先按标签改判据，再写代码。
- 公开性：本 ADR 在私有的 koine 仓库中。写进 kosmo 的规则用英文，不带编号与私有仓库名。

## 背景

1. 0.2 的公式是一行字符。0.3 要在屏幕上键入分式、上标、根式、绝对值与分段函数，把结果画成二维，同时给出精确值与近似值，并让变量与函数在一页中保留下来。后面二十多个任务都用这里定的接口。
2. ADR-0043 已经把二维的位置留好：块与模板交替、呈现树、五类版面查询、三种版本。缺的是具体的模板、按键规则、排版规则、字体、近似与会话。
3. 开工核对查到五件与计划原来设想不同的事实：
   - kalyx 缺省的 `max_work` 是 100,000。`sin(1)` 算 6 位要 47,362，算 12 位要 103,222；`-1+i` 的极坐标算 6 位就要 206,640。照缺省值，算到 12 位的 `sin`、`log` 与多数复数都会显示“达到上限”。
   - kalyx 会话中的定义在写输出行之前就已提交，晚到的取消不能撤回它。
   - 会话只接受版本等于当前版本的请求，也没有撤销、快照或事务；函数按值捕获它用到的变量。
   - 所锁字体库给出的 CFF 轮廓坐标已经是 1/64 像素的整数倍。kosmo 文档写的“CFF 轮廓要舍入一次”现在就是错的。
   - kosmo 现在以单个作业标识认“最近一次提交”，同时提交精确与近似两个作业时，先受理的一个会被判为“已被取代”。
4. 用语：**提交组**是一次求值交出的 1 或 2 个作业；**补算**是条目已有结果之后再为它求一次近似；**条目**是历史中一个提交组的记录；**上下文**是一页中已定义的变量与函数，**镜像**是 kosmo 一侧保存的它们的名字与文字。

## 决策

### 引擎与排版（D1）

1. **排版引擎自己写（设计定）。** 新 crate `kosmo-math-layout`，只依赖 `kosmo-math-model` 与框架的基础 crate，外部包 0 个，坐标是 26.6 定点整数。

   | | 自己写 | `formel` 0.5.1 | 依据（K 是 kosmo@`611f599`，F 是 `formel` 0.5.1 的发布包） |
   | --- | --- | --- | --- |
   | 坐标 | `Fx`，`i32`，1/64 像素 | 全程 `f32` | K:`display/types/src/geometry.rs:29`；F:`src/host/geometry.rs:8-54`、`src/typesetting/engine/lbox.rs:8-90` |
   | 外部依赖 | 新增 0 个；MATH 表由已锁的 `read-fonts` 0.46.0 读 | 锁文件多 7 个包，放行表 87 项变 94 项 | K:`framework/Cargo.lock`、`framework/allowlist.toml`；F:`Cargo.toml` |
   | 对已锁字体库 | 不变 | `harfrust` 与 `read-fonts` 各出现两个版本，`std` 关不掉，与 ADR-0045 决策 45 冲突 | K:`framework/Cargo.lock:209`、`:756`；F:`Cargo.toml` |
   | 接口稳定性 | 由 kosmo 定 | 36 天 12 个版本，11 次升级有 7 次改了公开接口；0.5.1 还改了分式的排法 | 逐版比较公开项，工件目录 `research/engine/work/api-diff.txt` |
   | 版面查询、上限、增量重排 | 照 ADR-0043 决策 7 做 | 五类查询都没有；宿主给的树没有深度与节点上限；每次整棵重排 | F:`src/host/output.rs`、`src/typesetting/engine/mod.rs:30-38` |
   | 工作量（估计） | 3,000–5,000 行 | 适配层 1,650–2,800 行，其中没有增量重排 | 工件目录 `research/engine/report.md` 第 5、7 节 |

   唯一的原型在工件目录 `prototype/`：用 kosmo 自己的光栅器排出 `(1/2)^x`、`x^(2^2)`、两层分式等 7 个公式，样张见决策 9。

2. **14 处规则差别各取一种（设计定）。** 逐条的取法与理由在 [f00-t01-rules.tsv](../../progress/data/kosmo-0.3/f00-t01-rules.tsv) 的 `choice` 与 `reason` 两列，14 行，未定 0 行。规则名就是 kosmo 文档与测试用的名字。概要：
   - 取 MathML Core：`operator_spacing` 的数值，`math_style` 的三个属性（深度封顶 2）。
   - 取 TeX：`script_operator_spacing`、`row_edge_spacing`、`delimiter_size` 的高度、`large_operator_axis`、`radical_excess`。
   - 取 OpenType：`superscript_shift`（条件与 TeX 同）、`script_horizontal_fit`、`accent_placement`、`script_glyph_alternates`。
   - 自定：`minus_form` 由呈现树显式写明，不按位置推断；`missing_font_constants` 不设缺省表；`line_breaking` 留给以后的任务。
   - 斜体修正只加一次：一行的宽不含末项的斜体修正，只把它作属性带出；上标加它一次，分式、根式、表格单元与公式的根把它加进宽。照 Core 的字面会加两次。

3. **分式与两段的分段函数（设计定）。** 长度单位是所用字号；`a` 是数学轴高，`t` 是分数线粗。
   - 分子上移 = max(ShiftUp, a + t/2 + GapMin + 分子墨迹 descent)；分母下移 = max(ShiftDown, t/2 + GapMin + 分母墨迹 ascent − a)。样式为 normal 时取四个 DisplayStyle 常数，为 compact 时取另外四个。
   - 分数线从 a − t/2 到 a + t/2，宽取分子分母中较宽的，两者各自居中；线两侧各留 0.12 em。
   - 分段函数两列左对齐，左列是值，右列是条件，最后一行的条件写 `otherwise`；列距 1 em，`{` 与表之间 3/18 em，行距 = 上一行 descent + 1 ex + 下一行 ascent；整张表以数学轴居中，右边没有定界符。条件列表用同样的行距，左边没有定界符。

4. **设计单位换成 26.6 只有一个式子（设计定）。** d 是设计单位，s 是字号（1/64 像素），u 是每 em 的单位数：

   `fx(d, s) = floor((2·d·s + u) / (2·u))`

   中间值用 `i64`，除法用 `div_euclid`，平局向正无穷，与全仓唯一的舍入规则相同。d 在 `i16` 之内、s 不超过 256 像素时不会溢出；装不进 `Fx` 时返回 `None`。
   - 同一字号的几个设计单位量先加再换一次；含 t/2 的，分子分母同乘 2。这样分数线与减号走同一个算式。
   - 在 y 向上的坐标里换算，最后一次取负成屏幕坐标。
   - 光栅器把字形的基线取到整像素，矩形不取整。所以分子、分母、上标、次数与根号钩的基线位移向上取整像素，定界符与表格的居中位移就近取整像素，公式的原点在绘制前取整像素。
   - 盒与盒相加时饱和到布局坐标上限（2^18 像素），不 panic；超过上限的盒由布局压到上限并裁掉。

5. **伸缩件的拼接（设计定）。** 不用 Core 5.3.1 的有效条件：它要求每个部件两端的连接段都不短于最小重叠，而端帽的外侧按 OpenType 应当写 0，照字面 20 个“字体 × 字形”里 19 个无效。kosmo 只看真正相接的两侧，全部用设计单位的整数算：

   ```text
   部件 p = (start, end, adv, ext)；omin = minConnectorOverlap；T = ceil(目标高 · u / s)
   cap(p,q) = min(p.end, q.start, p.adv, q.adv)     lo(p,q) = min(omin, cap(p,q))
   B  = 各延伸段 (adv − lo(p,p)) 之和
   A0 = 去掉延伸段后的 adv 之和 − 相邻 lo 之和       A1 = 每个部件各一次的 adv 之和 − 相邻 lo 之和
   r  = 0，若有非延伸段且 T ≤ A0；否则 1，若 T ≤ A1；否则 1 + ceil((T − A1)/B)
   rcap = floor((1024 − 非延伸段数)/延伸段数)；r > rcap 时 r = rcap，并记 short
   N = 部件总数；S0 = 按 r 展开后的 adv 之和；o = max(omin, floor((S0 − T)/(N − 1)))
   第 k 个接头重叠 o_k = min(o, cap_k)；y_0 = 0；y_{k+1} = y_k + adv_k − o_k；总高 = 末件的 y + adv
   ```

   - 有效条件只有一条：有延伸段、每个 adv > 0、B > 0、rcap ≥ 1。不满足时用最大的变体，没有变体用基本字形。
   - **连接段短于最小重叠（含长度为 0）时照拼**，那个接头重叠 cap，可以是 0。段数上限 1,024；`short` 时若不比最大变体长，用最大变体。
   - 绘制：相邻两件在重叠区的中线处裁开（直线与曲线都在这个高度切断，曲线按参数二分），各件合成一条路径，填一次。只合成不裁开，重叠处的抗锯齿边缘会被算两次，竖笔上出现深点；逐件走字形命令，每件的基线各自取整像素，12 像素字号下最多露出 0.53 像素的缝。原型对四款候选字体验证过裁开的做法。
   - 手算小例。A = (0,100,400)、(100,100,300,延伸)、(100,0,400)，omin = 20，此时 A0 = 780、A1 = 1060、B = 280：

     | 输入 | r | o | 总高 |
     | --- | --- | --- | --- |
     | A，T = 1500 | 3 | 50 | 1500；各件的 y 为 0、350、600、850、1100 |
     | A，T = 700 | 0 | 100 | 700 |
     | A，T = 0 | 0 | 800，接头实取 100 | 700 |
     | A，T = 1,000,000，段数上限改为 8 | 6 | 20 | 2460，short |
     | (0,0,500)、(0,0,200,延伸)、(0,0,500)，omin = 50，T = 1500 | 3 | 50，接头实取 0 | 1600 |
     | (0,80,300)、(120,120,200,延伸)、(80,80,500)、(120,120,200,延伸)、(80,0,300)，omin = 40，T = 2000 | 4 | 70 | 2000 |

6. **运算符表自己写（设计定）。** [f00-t01-operators.tsv](../../progress/data/kosmo-0.3/f00-t01-operators.tsv)，25 行：画出来的 23 行，不画的 2 行（函数应用与省略乘号）。不取 Core 的词典（725 项，要带 W3C 的声明）与 Unicode 的 `MathClass.txt`（只有类别，没有间距）。数值与 Core 逐行对过，只有 `⋯` 不同：它代替省掉的项，按普通原子取 0。表里没有的字符按普通原子排，间距 0；编辑中还没有成为模板的 `/`、`^` 与函数名后的括号就是这样画的。

7. **为好看而改写句法的清单（设计定）。** 只有下表；表外的一律不改，屏上的每个记号都对应线性文字里的一段。

   | 改写 | 做不做 | 理由或界限 |
   | --- | --- | --- |
   | `a/b` 画成分式，去掉恰好包住整个分子或分母的一层括号 | 做 | 分数线已经分组；原点仍含那层括号 |
   | `a^b` 画成上标，去掉恰好包住整个指数的一层括号 | 做 | 同上 |
   | `sqrt`、`rootn`、`abs`、`piecewise` 画成根式、竖线与分段表 | 做 | 函数到外形的映射只有这四个加 `/` 与 `^` |
   | 换字符：`*` → ⋅，`-` → −，`==` → `=`，`!=` → ≠，`<=` → ≤，`>=` → ≥，`pi` → π；`and`、`or`、`not` 画成 ∧、∨、¬ | 做 | 一对一，不改结构 |
   | 单字母的名字、π 与 i 用数学斜体，两个字母以上的名字用直体 | 做 | 只换字形 |
   | 省略乘号，`2*x` 写成 `2x` | 不做 | kosmo 把键入的 `2x` 判为缺运算符。结果里省掉，用户照着键入就会被拒 |
   | 负指数写成分母，`x^(-1)` 写成 `1/x` | 不做 | 屏上的结构会与复制出的文字、kalyx 报错的位置对不上 |
   | `x^(1/2)` 写成 `√x`；`exp(x)` 写成 `e^x` | 不做 | 同上 |
   | 重排各项、把 `a + (-1)*b` 写成 `a − b`、去掉其他多余的括号 | 不做 | 那是引擎的化简，不是呈现 |

### 数学字体（D2、L7）

8. **四款候选的机械准则（规则推出）。** 准则 1 的分母是 [f00-t01-codepoints.tsv](../../progress/data/kosmo-0.3/f00-t01-codepoints.tsv) 的 162 个码位，随本 ADR 冻结。

   | 字体 | 轮廓，字节 | 1 缺字 | 2 MATH 表 | 3 拼到 40 与 200 像素 | 4 许可，保留名 |
   | --- | --- | --- | --- | --- | --- |
   | Fira Math 0.3.4 | CFF，179,840 | 0 | 56 个常数、变体与拼装都有；没有上标紧排，几乎没有小字号字形 | 过 | OFL-1.1，没有 |
   | Lete Sans Math 0.63 | CFF，484,476 | 0 | 都有 | 过 | OFL-1.1，“Lato” |
   | STIX Two Math 2.13 | TrueType，1,518,116（另有 CFF，838,652） | 0 | 都有 | 过 | OFL-1.1，“TM Math” |
   | Noto Sans Math 3.000 | TrueType，1,015,684（另有 CFF，498,408） | 0 | 都有；没有上标紧排 | 竖线要决策 5 的“零长照拼”才过 | OFL-1.1，没有 |

   准则 3 测了左右圆括号、左右花括号、竖线与根号，12 与 24 像素两种字号。覆盖率附表，只作参考：krino 还没有自己的符号清单，暂用上游 Lean 缩写表的 1,276 个码位，这不是 krino 的要求；四款依次有 699、872、1,084、898 个，加上 Fira Sans 回退是 763、1,021、1,102、1,076 个，分块的数在工件目录 `research/fonts/coverage-reference.tsv`。

   筛去 Noto Sans Math：小字号比例是 60% 与 50%，12 像素正文的上标只有 7.2 像素；小字号专用字形明显偏粗，与正文不成一套；竖线的接头长度为 0，上游承认是缺陷而没有发布修正。其余三款各自单独成一个组合，不配随包的回退字体，因为 162 个码位都不缺。

9. **数学字体用 Fira Math 0.3.4（待负责人选定，q-01；推荐项）。** 样张在工件目录 `specimen/`，三款并排，12、16、24 像素各一张。
   - 理由：它与界面字体 Fira Sans 是同一套设计，x 高、大写高与竖笔粗细相同；文件最小；没有保留名。
   - 代价：减号短而略粗，墨迹宽 0.376 em，Lete 是 0.557，STIX 是 0.596。它与自己的加号、等号同宽，也与界面字体现有的减号同宽。字体里没有替换字形；短破折号长 0.456 em，但不在数学轴上，也不与加号同宽，所以不拿它代替，也不另画横线。另外，2020 年之后没有新版；⋮、∖、⊢、⊨、⊤、⊥ 等 0.3 用不到的符号它没有。
   - 字体文件是上游发布附件，逐字节不改；许可文件取自标签 `v0.3.4`，存名统一为 `OFL.txt`，内容不改。

10. **字体集收两种轮廓（待负责人选定，随决策 9）。** `FontSet` 收 TrueType（`glyf` 与 `loca`）与 CFF（`CFF ` 表）；CFF2、只有位图的字体与字体集合照旧拒绝。
    - 所锁的 skrifa 0.49.0 不开提示时，CFF 坐标先乘比例成 26.6 整数，再放进 16.16，所以交出来的都是 1/64 像素的整数倍，进 26.6 不再舍入。源码与实测一致：四款各自的 CFF 文件，60 个尺寸，43,388,726 个坐标，例外 0 个。
    - 错误名 `NotTrueType` 改为 `UnsupportedOutlines`，适用范围照旧：不是字体文件、是字体集合、没有所收的轮廓、不能登记成恰好一款字体。文字是 “the bytes of font {} are not one font with TrueType or CFF outlines”。新增 `NoMathTable`，用于数学字体没有 MATH 表或表读不出。
    - 若负责人选 STIX Two Math 的 TrueType 文件，CFF 仍被拒，`NotTrueType` 不改名，`NoMathTable` 照加。

11. **回退次序与缺字写死（设计定）。** 公式里的字符先找数学字体，再找已随包的 Fira Sans，都没有时画数学字体的 `.notdef` 并计数。不查系统字体，次序不随载入先后变化。伸缩字形、常数与间距只取自数学字体。界面文字的两款字体不变，不参与回退。

    ```rust
    // kosmo-text
    impl FontSet {
        /// `math` holds the math font first, then its bundled fallbacks.
        pub fn new(sans: &[u8], mono: &[u8], math: &[&[u8]]) -> Result<FontSet, FontSetError>;
        pub fn math_glyph(&self, c: char) -> MathGlyph; // the font, the glyph and whether it is missing
        pub fn missing_glyphs(&self) -> u64;
    }
    pub enum FontSetError { UnsupportedOutlines(FontId), NoMathTable(FontId), SameFamily }
    ```

12. **ADR-0090 决策 8 的复核（规则推出）。** 结论不变。Fira Math 没有保留名，原文件随包、不改字节，决策 8 与 ADR-0033 的 B21 原样适用。若改选 Lete 或 STIX：保留名只约束改动过的版本，原文件随包、继续用原名是合规的，但不得子集化、转格式或改表；两款的保留名没有写进字体内的版权字段，所以许可文件必须随包。运行时在内存里缓存的字形掩码不分发，不属于决策 8 所说的可复用位图字形集。

### 编辑结构（D3、L1）

13. **模板表（槽位数为任务行已定，次序为设计定）。** 0.3 有 6 种模板，没有下标输入模板，矩阵留给以后。

    | 模板 | 槽位（参数次序，也是存放次序） | 阅读次序 | 线性写法 |
    | --- | --- | --- | --- |
    | 分式 `Fraction` | 分子、分母 | 同左 | `(分子)/(分母)` |
    | 上标 `Superscript` | 指数 | 指数 | `(底)^(指数)` |
    | 平方根 `SquareRoot` | 被开方 | 被开方 | `sqrt(被开方)` |
    | n 次根 `NthRoot` | 被开方、次数 | 次数、被开方 | `rootn(被开方, 次数)` |
    | 绝对值 `Absolute` | 内容 | 内容 | `abs(内容)` |
    | 分段 `Piecewise` | 条件、值、否则 | 值、条件、否则 | `piecewise(条件, 值, 否则)` |

    - 左右键走阅读次序；插入模板之后光标进第一个空的参数槽位，包住选区时选中的内容进第一个参数槽位。
    - 括号只在需要时写。上标的底不是槽位，照 ADR-0043 决策 6 由解析得出。

14. **产品代码里只有一个解析器（任务行已定）。** `kosmo-math-model` 的解析器读一个块的子项，给出运算树；完成性、空位、上标的底、片段要不要加括号、呈现树与转换都读这棵树，不再各自切分。结果的显示文字用同一个解析器。kalyx 自己的解析器属于引擎，不算在内。没有写完的式子也给出树，缺的地方是 `Missing` 节点。例：`2*(x+` 的树是乘号，左边是数 2，右边是没有闭合的括号，括号里是加号，左边是名字 x，右边是 `Missing`；完成性是未完成。

    ```rust
    // kosmo-math-model
    pub fn parse(items: &Items<'_>) -> OperationTree;
    impl OperationTree {
        pub fn root(&self) -> OpId;
        pub fn kind(&self, node: OpId) -> OpKind;           // number, name, call, unary, binary, relation, group, template, missing
        pub fn children(&self, node: OpId) -> &[OpId];
        pub fn origin(&self, node: OpId) -> Origin;
        pub fn completeness(&self) -> Completeness;
    }
    pub enum Origin { Template(NodeId), Fragment(Fragment), Frame }
    ```

15. **键入 `/`（设计定）。** 收进光标左边紧邻的一个操作数作分子，光标到分母，一次撤销退回原状。“一个操作数”是数、名字、一对括号、一次调用或一个模板，连同它的上标；不含一元负号。恰好包住整个操作数的一层括号去掉；它与光标之间的空格删去。左边没有操作数时两个槽位都空，光标在分子。有选区时选中的内容作分子。

    | 键入 | 得到 |
    | --- | --- |
    | `x+1/` | x + 1/□ |
    | `(x+1)/` | (x+1)/□，分子里没有括号 |
    | `2x/` | 2 与 x/□ 相邻，仍缺运算符 |
    | `-x/` | −(x/□) |
    | `x^2`、右键、`/` | (x²)/□ |
    | 行首 `/` | □/□，光标在分子 |

16. **键入 `^`（设计定）。** 在前面的操作数后插入上标，光标进指数。底是同一块中前面的那个操作数；没有时底是空位。选中的内容不是一个操作数时先加可见的括号：选中 `x+1` 得 (x+1)^□。底本身带上标时，呈现给底加一对括号：`x^a`、右键、`^b` 得 (x^a)^b，不画成 x^(a^b)。

17. **怎样离开槽位（设计定）。** 离开靠光标移动：右键到槽尾后进入阅读次序的下一个槽位，没有下一个就到模板之后；左键对称；上下键按几何位置（决策 21）；行首、行尾到根块两端。键入运算符不会自动离开；只有收尾的 `)` 与 `,` 会，见下。
    - `1/2+1/3` 不按右键：`1/2` 之后的 `+1` 与 `/3` 都留在第一个分母里，得 1/(2 + 1/3) = 3/7。
    - `1/2`、右键、`+1/3`：得 1/2 + 1/3 = 5/6。
    - 粘贴整行 `1/2+1/3`、终端里键入同一行：按线性文法读，得 5/6。
    - 收尾的 `)` 与 `,`：光标在槽尾，槽位里又没有未配对的左括号时，这两个字符留在槽位里必然无效，所以从里向外逐层找第一个能接住它的地方。
      - 这一层是根式、绝对值或分段：`)` 使光标到模板之后，`,` 使光标到参数次序的下一个槽位。都不插入字符，只算光标移动，不加撤销步，不改源版本。
      - 这一层是分式或上标，而它外面那一块里、模板左边有未配对的左括号：光标到模板之后，再插入这个字符。
      - 否则再往外一层，条件是模板正在那一层槽位的末尾。一直找不到，或 `,` 没有下一个槽位时，照常插在原处，由解析判为无效。
      - 例，都是逐键键入、不按右键：`(1/2)^x` 得 (1/2)^x；`sqrt(b^2)` 得 √(b²)，光标在根号之后；`rootn(x/2, 3)` 得被开方 x/2、次数 3；`1/2)` 得分母 `2)`，无效。

18. **函数名加左括号成为模板（任务行已定，细节为设计定）。** 光标左边紧邻的名字恰是 `sqrt`、`rootn`、`abs` 或 `piecewise`，且刚键入了 `(`，就换成模板，光标进第一个参数槽位。这是两步：先插入 `(`，再换成模板；撤销一次留下键入的 `sqrt(`。撤销之后不会自己再变，照字符写完的 `sqrt(4)` 仍能提交。光标右边已有的内容不吸收。名字更长（`absx(`）或不在这四个之内时不变。粘贴与复用走“读成模板”的入口，不走这条。

19. **删除与拆除（设计定）。** 内容从不因为拆除而并在一起：1/2 不会变成 12。
    - 模板之后退格：光标进阅读次序最后一个槽位的末尾，不改内容。模板之前按 Delete：进第一个槽位的开头。
    - 槽首退格与槽尾 Delete 相同：全空的模板删去；恰有一个槽位有内容的，拆去模板，内容回到外层块，不是一个操作数时加可见的括号；两个以上有内容的，换成线性写法的字符，光标留在原处。所以在 1/2 的分母开头退格得到字符 `1/2`，再退格一次才得 `12`。
    - 上标的底不算槽位：指数为空时删去上标；x^2 在指数开头退格得字符 `x^2`，光标在 `^` 之后。
    - 被拒的编辑不改结构、光标与版本。

20. **跨块的选区扩大到外层（设计定）。** 选区照旧是同一块里的锚点与活动端。活动端要离开槽位时，选区换到外层块，恰好盖住整个模板，锚点在来的那一侧；同方向再按就继续扩大，反方向在外层块里缩小，不回到槽位里。例：光标在 1/2 的分母末尾，按一次扩选右得到选中整个分式；接着按扩选左得到空选区，光标在分式之前。

21. **上下键先移动，到边界才翻历史（任务行已定）。** 公式先问引擎的几何移动：分子到分母、底到指数一类。连续按上下键时横坐标不变，按别的键后清掉。引擎答“出界”时公式控件返回未处理，计算器把这个键用作历史的上下键，在 0.3 是滚动或选条目，不是把旧式子取回行里。例：式子只有 1/2，光标在分子，按下键到分母；再按一次下键，式子与光标不变，历史收到这个键。
    - 几何移动读上一次布局的盒。同一轮里前面的键已经产生了消息时，这个键与它之后的键推迟到下一轮，所以一次按键不会丢，也不会按过时的位置移动。

22. **撤销恢复原来的标识（设计定）。** 每个结构操作恰一步。撤销放回的是整份快照，块与模板带原来的 `NodeId`，光标与选区同时放回；标识计数器不倒退，源版本照旧加 1。“从不复用”说的是分配：新建的节点永远得到新号。例：插入分式得到标识 5–7，撤销，再插入一个分式得到 8–10；撤销两次、重做一次，回来的仍是 5–7。

23. **深度合计 64（任务行已定）。** 一个位置的深度 = 包着它的模板数 + 沿途各块里包着它的括号与一元负号数，上限 64。超过的编辑被拒，不改任何东西，并给出提示。64 层恰好通过，65 层被拒。粘贴与“读成模板”用同一上限。kalyx 自己的 `max_depth` 仍由它判。

24. **呈现树的节点种类（设计定）。** 0.3 有 17 种；以后只增。

    | 组 | 种类 |
    | --- | --- |
    | 记号 | `Number`、`Identifier`、`Operator`（带 prefix、infix、postfix 与是否伸缩）、`Text` |
    | 结构 | `Row`、`Fraction`、`SquareRoot`、`NthRoot`、`Superscript`、`Subscript`、`SubSuperscript`、`Table`（带行数与列数） |
    | kosmo 自有 | `Hole`、`Ellipsis`、`ConditionList`、`Badge`、`ErrorMark` |

    - `Subscript` 与 `SubSuperscript` 只由引擎的单元测试用，0.3 的变换不产生它们。绝对值、括号与分段用 `Row`、伸缩的 `Operator` 与 `Table` 组成。读不懂的结果是一个 `Text`。
    - 每个节点恰有一个 `Origin`：模板标识，或（块，子项区间）；外框是 `Frame`。变换自己加的括号取它所括内容的原点。
    - 引擎的入口与五类查询：

    ```rust
    // kosmo-math-layout
    pub fn layout(tree: &PresentationTree, sizes: MathSizes, metrics: &dyn MathMetrics) -> Result<MathBoxes, TooLarge>;
    impl MathBoxes {
        pub fn size(&self) -> Size;
        pub fn baseline(&self) -> Fx;
        pub fn caret(&self, at: Position) -> Option<Rect>;               // exactly one for every cursor position
        pub fn hit(&self, point: Point) -> Position;                     // defined for every point
        pub fn selection(&self, fragment: Fragment) -> Vec<Rect>;
        pub fn vertical(&self, from: Position, x: Fx, up: bool) -> Option<Position>; // `None`: out of the formula
        pub fn boxes_of(&self, origin: &Origin) -> Vec<Rect>;
        pub fn origin_at(&self, point: Point) -> Option<Origin>;
    }
    /// Metrics of the math font, in design units. Tests use synthetic metrics.
    pub trait MathMetrics {
        fn units_per_em(&self) -> u16;
        fn constant(&self, constant: MathConstant) -> i32;
        fn glyph(&self, c: char, level: u8) -> MathGlyph;                // fallback and script alternates applied
        fn advance(&self, glyph: MathGlyph) -> i32;
        fn ink(&self, glyph: MathGlyph, size: Fx) -> Rect;               // the bounds of the outline, already 26.6
        fn italics_correction(&self, glyph: MathGlyph) -> i32;
        fn kern(&self, glyph: MathGlyph, corner: Corner, height: i32) -> i32;
        fn variants(&self, glyph: MathGlyph) -> &[Variant];
        fn assembly(&self, glyph: MathGlyph) -> &[Part];
        fn min_connector_overlap(&self) -> i32;
    }
    ```

    字形的墨迹盒取自轮廓，因为 CFF 没有现成的盒；kosmo 文档“排版从不读轮廓”一句只对界面文字成立，要改。

25. **结果的只读字符块（设计定）。** 结果的显示文字直接造成一个只含字符的块，不经编辑缓冲区，不能编辑。

    ```rust
    // kosmo-math-model
    impl DisplayBlock {
        pub fn new(text: &str) -> Result<DisplayBlock, DisplayBlockError>;
        pub fn items(&self) -> Items<'_>;                                // read by the same parser
        pub fn text_of(&self, fragment: Fragment) -> Option<&str>;
    }
    pub enum DisplayBlockError { TooLong { bytes: usize }, Control { byte: usize } }
    pub const MAX_DISPLAY_BYTES: usize = 65_536;
    ```

    - 一个字符一个子项，与显示文字一一对应；原点是（块，子项区间）。
    - 字符集是除控制字符以外的全部 Unicode 字符，不限 ASCII；控制字符指类别 Cc，与 Rust 的 `char::is_control` 相同。kalyx 0.3 的字符串值会原样带非 ASCII 字符，这是有意的。控制字符按契约不会出现，出现就是内部错误。
    - 看不见或会改变显示次序的字符照样占一个子项，画成可见的 `\u{202e}` 一类写法，复制仍取原字符。它们是固定的一张表：U+061C、U+200B–U+200F、U+2028–U+202E、U+2060–U+2064、U+2066–U+2069、U+FEFF。
    - 输出只按字节 `0x0A` 分行，不用会在 U+2028 处断行的函数。
    - 恰 65,536 字节通过，多 1 字节被拒；调用方照旧先截短并写出长度。
    - 能由输入文法读回的 7 种值由这个块解析出运算树，画成二维；其余的整块是一个 `Text`。

### 作业层（D4、L3）

以下四条都只增，已有的字段、方法与判定不改名、不改义。

26. **请求带有序的操作数表（设计定）。**

    ```rust
    // kosmo-jobs
    pub struct Operand { role: String, text: String }                    // `role` is kalyx's name of the operand
    impl Request {
        pub fn with_operand(self, role: impl Into<String>, text: impl Into<String>) -> Request;
        pub fn operands(&self) -> &[Operand];                            // empty for the operations of 0.2
    }
    ```

    - 操作数按加入的次序交给 kalyx，提交后不重排。kalyx 报错的位置编号就是表中的位置：0 是 `input`，k 是第 k 个操作数。提交方据此把错误映射回对应的槽位或命令参数。
    - 近似的位数是角色 `precision` 的操作数，不是新字段。
    - 以后的显式选项（如 0.5 的复数域模式）加在 `Request` 上，作有缺省值的新字段或新的角色；`operation`、`variable`、`input` 与 `operands` 的意思不变。

27. **一次收一组，全收或全拒（设计定）。**

    ```rust
    impl<B: JobBackend> JobLayer<B> {
        /// Accepts every submission, with consecutive identities in the given order, or none.
        pub fn submit_group(&mut self, group: Vec<Submission>) -> Result<Vec<JobId>, Rejected>;
    }
    ```

    先数空位与剩余标识，够了才建作业；拒绝时返回现有的 `Rejected::Full { live }` 或 `Exhausted`，不占标识、不读时钟、不动已有作业。整组只读一次时钟，时限相同的截止也相同。空的一组返回空表。单个 `submit` 与只有一个作业的组行为相同。

28. **会话建在工作线程上（设计定）。** kalyx 的会话不能跨线程，所以由 runner 按 `SessionId` 保存，第一次用到时建。一个 Scratchpad 一个 `SessionId`，两页的名字互相看不见。
    - 关闭：

      ```rust
      impl<B: JobBackend> JobLayer<B> { pub fn close_session(&mut self, session: SessionId) -> CancelCount; }
      pub trait JobBackend { /* … */ fn close_session(&mut self, session: SessionId) {} }
      pub trait JobRunner<T> { /* … */ fn close_session(&mut self, session: SessionId) {} }
      ```

      先取消这个会话全部未结束的作业，再让工作线程在它们之后释放会话；之后对它的提交以新增的 `Rejected::Closed` 拒绝。关闭的通知不占活作业的空位，也不阻塞持有线程：通道满时留在持有线程，下次 `poll` 再送。
    - 名字的删除、清除与列出都是作业，经 kalyx 的 `session-clear`（带名字删一个，不带则全清）与 `session-vars`，结果照旧由输出行读回。界面不直接碰会话。“清除变量”清的是绑定，含用 `fn` 定义的函数；它清不清会话里的假设，kalyx 没有写定，kosmo 不依靠它清假设，待 kalyx 定，按标签重核。
    - 一个作业至多放一个会改会话的请求。同一作业的请求共用一组版本，第二个必然过期。
    - runner 给每个会话记两个数：kosmo 的上下文版本与 kalyx 会话自己的版本，执行前换算，回显检查用 kosmo 的那个。撤销会换一个新会话（决策 38），它的版本从头数，kosmo 的版本不能跟着倒退。请求的版本与 runner 所记的不同时不调用 kalyx，按 kalyx 的 `StaleEnvironment` 报告。

29. **报告与终态记录增两个可选值（值编码与引擎版本为任务行已定，提交后的上下文版本为设计定）。**

    ```rust
    impl RequestReport {
        pub fn with_encoding(self, encoding: ValueEncoding) -> RequestReport;
        pub fn with_context_after(self, version: ContextVersion) -> RequestReport;
    }
    /// The canonical encoding of a value and the package version of the engine that wrote it.
    #[non_exhaustive]
    pub struct ValueEncoding { pub bytes: Vec<u8>, pub engine: String }  // `engine` is such as "0.3.0"
    impl ValueEncoding { pub fn new(bytes: Vec<u8>, engine: impl Into<String>) -> ValueEncoding; }
    impl TerminalRecord {
        /// One entry for each request that ran, in order; empty for a `cancelled` job.
        pub fn encodings(&self) -> &[Option<ValueEncoding>];
        pub fn context_after(&self) -> Option<ContextVersion>;
    }
    ```

    - 编码与引擎版本总是一起出现，只在得到值时有；成功但结果是状态的（如未收敛）没有值，也就没有编码。它们供核对与保存，不用于显示；显示仍只读输出行。编码的字节与行一样计入 `max_output_bytes`，写不下时没有编码，不影响结果。项仍不离开作业线程。这是对 ADR-0043 决策 15 的只增修订。
    - `context_after` 是这次请求提交定义之后的上下文版本，没有提交就没有。它在取消时也带：**已经提交的定义不因为晚到的取消而撤回**。作业照旧终于 `cancelled`、不交付行，但终态记录保留 `context_after`，镜像据此推进，条目写“定义已生效，可以撤销”。这是对 ADR-0043 决策 10 第 3 点与决策 16 的只增修订。写输出行失败时同样带它。
    - 所以 `kosmo/0.3/F07/T02` D3 的“被取消、超时、超限的定义不改上下文”读作：在提交之前停下的不改；之后的照报告推进。
    - 由 kalyx 的 `Answer` 得到 `Value` 的公开转换，待 kalyx 定，按标签重核。引擎的包版本 kalyx 也没有公开，写成常量，由测试与锁文件核对；编码格式的版本就是编码的第一个字节，不另存。

### 框架（D4、L6）

30. **可度量叶子（设计定）。** 一个控件的布局可以是一个自己会度量的叶子。内容、度量方法与度量结果绑在一个类型上，`kosmo-ui` 不认识数学。

    ```rust
    // kosmo-ui
    pub trait Measure: Debug + Eq + 'static {
        type Boxes: Debug + Eq + 'static;
        fn measure(&self, size: FontSize, cx: &mut MeasureContext<'_>) -> Measured<Self::Boxes>;
    }
    pub struct Measured<B> { pub size: Size, pub baseline: Fx, pub boxes: B }
    pub struct Leaf { /* a shared, type-erased `Measure` value */ }
    impl Leaf { pub fn new<T: Measure>(content: T) -> Leaf; }            // `==`: the same allocation, or the same type and value
    pub enum Node<'a> { /* … */ Measured { leaf: &'a Leaf, size: FontSize } }

    impl MeasureContext<'_> {
        pub fn max_width(&self) -> Fx;
        pub fn fonts(&mut self) -> &mut FontSet;
        pub fn font_size(&self, size: FontSize) -> Fx;
        pub fn reduced_size(&self, size: FontSize, step: Reduction) -> Fx;
    }
    impl<'a, S> DrawContext<'a, S> { pub fn measured<T: Measure>(&self) -> Option<&'a T::Boxes>; }
    impl<A: App, S> Context<'_, A, S> {
        pub fn measured<T: Measure>(&self) -> Option<(&T, &T::Boxes)>;   // of the last layout
        pub fn defer(&mut self);                                        // this key and the later ones wait for the next round
    }
    ```

    `Node` 与布局树照旧派生 `Hash`；叶子与盒只把类型写进散列，相等由值判。四件事：
    - **内容标识就是内容的值。** 增量布局比较叶子的值，不相等就重排；没有另设的版本号，所以不会改了内容忘了改号。同一次分配直接判相等，不逐项比。
    - **度量只来自 `MeasureContext`**：可用宽度、字体集与记号表。`measure` 不读时钟、控件状态或应用数据，同样的输入得到同样的盒。
    - **盒留到绘制。** 布局把 `boxes` 放在这个表面的布局树里，绘制与下一轮的按键处理都从那里取，不再算一次。都不变时整份沿用。盒要能比较相等，因为增量布局的测试拿整棵布局树与从头布局的比。
    - **默认的无障碍节点**是没有名字的 `GenericContainer`。默认映射逐种列出全部布局节点，去掉现有的兜底分支，新增一种而不写映射就编译不过。
    - 返回的尺寸超过布局坐标上限时压到上限；画到自己框外的部分被裁掉。行布局按叶子给的基线对齐。

31. **字号与底色的记号（设计定）。** 数值随决策 9：Fira Math 的两级比例是 72% 与 58%，再取不小于 8 像素。

    | 字号档 | Small | Body | Large |
    | --- | --- | --- | --- |
    | 标准，正文 | 12 | 16 | 24 |
    | 标准，一级、二级 | 553、512 | 737、594 | 1106、891 |
    | 125% | 691、557 | 922、742 | 1382、1114 |
    | 150% | 829、668 | 1106、891 | 1659、1336 |
    | 200% | 1106、891 | 1475、1188 | 2212、1782 |

    正文一行的单位是像素，其余是 1/64 像素；算式是 `max(fx(比例, 字号, 100), 512)`。下限只在标准档的 Small 二级起作用（6.96 提到 8 像素）。若改选 Lete 或 STIX，比例是 70% 与 55%，照同一算式。
    - 记号是 `Reduction::{First, Second}`，不带数学的名字。绘制的字号检查只对可度量叶子放行这两级，别的控件照旧只有三个字号。
    - 新增颜色记号 `Selection`：标准主题 `#CCE0FF`，高对比主题 `#003A8C`。选区画在字后面，上面只用 `Text` 与 `TextSecondary`：对比度标准是 12.99 与 5.23，高对比是 10.59 与 8.02。错误色在高对比的选区上只有 4.36，所以选区里的错误只画底线，不换字色。

32. **命令状态带可选的禁用原因（设计定）。**

    ```rust
    pub struct CommandState { /* … */ pub reason: Option<String> }       // `None` in `new`; ignored while enabled
    impl CommandState { pub fn disabled_because(self, reason: impl Into<String>) -> Self; }
    ```

    `disabled_because` 同时把 `enabled` 设为假；可用的命令带了原因也不写出。菜单与面板把它写在第二行，无障碍节点写进 `description`。没有原因时快照的文字一处不变。执行置灰的命令照旧返回 `Disabled`，不带文字。子菜单在 0.3 不带原因。

### 提交组与近似（D5、L2）

例子里 G3 是第 3 个提交组，“近似”“精确”是它的两个作业。版本写作（源，上下文，设置）。

33. **提交组的十一条规则（任务行已定，例子为设计定）。** 条目以提交组号为键；`judge` 的函数体与签名不改，提交标识从作业号换成组号。

    1. **两种角色。** 组里的作业分精确与近似，各写进条目自己的一栏。例：键入 `sqrt(2)` 求值，G1 有两个作业，两份结果都判为当前；键入 `x+1`，组里只有精确。
    2. **能直接近似的先提交近似。** 能直接近似是指：操作是求值，输入不是定义，式子里的名字都是 kalyx 的函数、`pi`、`i` 或镜像里有的名字。例：`sqrt(2)` 按近似、精确的次序交给 `submit_group`，近似的作业号较小；对 `x^2` 求导只提交精确。判断错了没有害处：近似那一栏写出没有得到近似值的原因，精确照常。用户函数能不能写在求值的式子里，如 `f(2)+1`，待 kalyx 定，按标签重核；不能时两个作业都会报错，计算器提示改用 `call f(2)`。
    3. **成对要两个空位。** 上限是 8 个活作业。例：已有 7 个时提交 `sqrt(2)`，得到 `Full { live: 7 }`，两个都不建，历史与“最近一组”不变；已有 6 个时接受。
    4. **先到先显示，终端等齐。** 例：近似在第 5 轮到、精确在第 8 轮到，第 5 轮画近似并标精确为等待中，第 8 轮补上精确；次序反过来，最后的画面相同，精确在上。终端等两个都结束，先写精确行，后写近似行。
    5. **补算不改组的版本，是值才替换。** 例：G4 有 6 位近似，补到 12 位。得到值就整栏替换，不接着旧数字续写；得到未收敛、错误或取消就保留 6 位并写明原因。G4 的组号与版本不变。
    6. **至多一个未结束的补算，其余排队。** 例：切到“只显示近似”，G7、G8、G9 都没有近似值，先补 G9，再 G8，再 G7；任何时刻只有一个在跑。
    7. **新提交、切回并列或切回直角坐标时，取消在跑的补算并清空队列。** 例：G9 在补、G8 与 G7 在排队时提交新式子，先取消 G9 的补算、清空队列，再提交新组；G8 与 G7 写“没有近似值”，不自动再补。切回并列不提交任何作业。正在取消的补算在后端报完之前仍占一个空位，成对提交照第 3 条判。
    8. **同一条目再要位数、条目被删除或淘汰、用户取消时也取消它的补算；只编辑不取消。** 例：G4 正补到 12 位时要 30 位，取消前一个，再提交 30 位的；在当前行键入一个字符，补算照跑。
    9. **用户取消先作用于最近一组。** 例：G5 的精确与 G3 的补算都在跑，第一次取消只取消 G5 的精确，再按一次取消 G3 的补算并清空队列。
    10. **补算不算“有作业在跑”。** 例：只有补算在跑时，撤销、粘贴、清空与求值都可用。
    11. **补算不放宽限额。** 例：`sin(1)` 首次算 10 位与补到 30 位用同一个 `max_work`；到了上限就保留旧值，写“达到上限”，不抬高、不重试。

34. **近似作业有自己的一个固定限额（设计定，请负责人随本 ADR 确认）。** `max_work` 为 10,000,000，其余八项与缺省相同；首次近似、补算与极坐标都用它，精确作业仍用缺省的 100,000。照字面用缺省值，`sin(1)` 算 12 位就会“达到上限”（背景第 3 点）。所测的常见式子算到 30 位都不超过 1,610,000。“补算不放宽”因此读作：与首次近似同一个数，不因失败抬高。最坏的用时还没有测，由 `kosmo/0.3/F07/T01` D6 量，它写的“kalyx 默认限额”对近似作业读作这一组限额；超过 1 秒的登记并报负责人。

35. **两种显示模式交出的作业相同（设计定）。** 都照决策 33 第 1、2 条提交一个或两个作业，差别只在显示与自动补算：
    - 精确与近似并列（缺省）：精确在上，近似在下。没有近似作业的组不自动补算；用户要位数时才补。
    - 只显示近似：显示近似一栏。切到这个模式时，已有精确值而没有近似值的条目照第 6 条排队补算；此后提交的组，精确值到达而没有近似值的也排队。得不到近似值的显示精确值，并写“没有近似值”。
    - 首次近似的位数取提交时的位数预设，缺省 10 位。改预设只影响以后的提交，不重算旧条目。
    - 要更多位数时，与现值已证明的位数比较；已证明的位数由输出行的 `bits:` 换算，不数屏上的数字。不多于它就不提交。

36. **补算用什么式子（设计定）。** 条目有精确值、它的种类能由输入文法读回（`term`、`function-value`、`real-algebraic`、`complex-algebraic`）且不含变量时，用精确值的显示文字，走不带会话的求值，与上下文无关，所以变量改过之后仍算得出旧条目的近似。没有这样的精确值时，只有条目的上下文版本仍是当前版本才用原式，并且照原来的会话求值，因为不带会话的求值认不出变量与用户函数；否则写“不能补算：变量已经改过”。

37. **极坐标是补算的一种（任务行已定，细节为设计定）。** 一次近似作业求 `abs(z) + log(z) - log(abs(z))`，实部是模，虚部是辐角，单位弧度，z 照决策 36 取。
    - 结果放在条目自己的极坐标一栏，不替换直角坐标的近似值，切回去不用再算。切到极坐标时，值不是实数而没有这一栏的条目照第 6 条排队。
    - 写作 r·e^(θ i)，不用 ∠。结果没有虚部时是正实数，辐角写 0。
    - 未收敛、`OutsideDomain`（零）或达到上限时退回直角坐标，写明原因，不写辐角。
    - 不是复数的结果，这一项置灰并写原因。

### 上下文版本（D5、L2）

38. **五条规则（任务行已定，例子与第 5 条的做法为设计定）。** 上下文版本由 kosmo 自己数，从 0 起，每接受一次改动加 1，只增不减。
    1. **先判定，再推进，同一次交付里做完。** 例：版本（7，3，0）时提交 `a = 2`。结果到达，先以上下文 3 判为当前，写进条目与结果区，再把上下文推进到 4。结果区把这一条记在推进后的版本上，所以它不会一到就显示为旧版本；条目上标的仍是提交时的 3。
    2. **定义没有结束时，后一次提交等它。** 例：`a = 2` 还在跑时又求值 `a+1`：键入的式子先留下，显示“等待前一条定义”；定义结束后取当时的版本再提交，得 3。前一条失败时照样提交。同时至多等一条，再按求值时说明原因、不接受。已经提交而得到“结果已过期”的，不自动重发。
    3. **撤销与清除也使版本变大。** 例：`a = 2`（版本 1）、`a = 5`（版本 2），撤销后 a 是 2，版本是 3，不回到 1；清除变量后版本是 4。清除历史不改上下文。
    4. **旧条目不重算，只标版本。** 例：版本 1 时 `a+1` 得 3，之后 a 改为 5；条目仍显示 3，标出它的上下文是 1，提交的作业数为 0。
    5. **撤销靠重放，全成或全不成。** 镜像按次序记下每次被接受的定义、删除与清除。撤销去掉最后一项，工作线程在一个新会话里按原次序重放余下的各项，全部成功才换上，然后上下文版本加 1；任何一项失败、超限或被取消，旧会话原样不动，版本不变，撤销不生效，写明停在哪一条。
       - 例（中途失败）：清除变量之前有 `a = 2`、`b = 3`、`fn f(x) = x + a`。撤销清除时重放到第三项超时：三个名字都没有回来，上下文仍是清除之后的样子，提示“未能恢复：停在 f 的定义”，可以再撤销一次。
       - 例（捕获过旧值）：`a = 2`，`fn f(x) = x + a`，`a = 5`，删除 f。撤销删除后重放前三项，f 又在 a 等于 2 时定义，`f(1)` 得 3，a 仍是 5。
       - 重放是一个作业，操作名 `Restore`，各项的文字按次序放在操作数表里，受同一套时限与取消。清除之前的各项在清除不能再撤销之后丢弃。记录的项数与字节上限由 `kosmo/0.3/F07/T02` 的开工记录定；到上限时拒绝新的定义并说明，不丢旧的。
       - 不用逐个改回旧值：kalyx 没有事务，做到一半会停在两种状态之间，重新定义的函数也会捕获新值。

### 依赖（D6）

39. **`num-bigint =0.4.8` 改为 framework 的直接依赖（设计定）。** `kosmo-math-model` 用它把精确有理数写成小数、科学记数与工程记数：输入是 kalyx 输出行里的精确整数或分数，可以有上千位，要做整数除法、舍入与进位。
    - 不自己写：它已经随 kalyx 在锁文件里，版本相同，不多带代码；自己写任意精度的除法与进制转换，要另外测一份同样的东西。
    - 其余外部包新增 0 个。放行表的包数不变，只是下列 5 项的 `crates` 各加 `kosmo-math-model`，`framework/allowlist.toml` 与 `desktop/allowlist.toml` 两份都改：`autocfg`、`libm`、`num-bigint`、`num-integer`、`num-traits`。

### 锁定面对照（D4）

40. **20 行逐条对照，冲突 0（规则推出）。**

    | 锁定面 | 结论 | 本 ADR |
    | --- | --- | --- |
    | L1 编辑结构与呈现树 | 细化 | 决策 13–25 |
    | L2 版本 | 细化 | 决策 33–38 |
    | L3 作业层 | 只增 | 决策 26–29 |
    | L4 事件记录 | 不变 | — |
    | L5 平台边界 | 不变；会话在工作线程上，核心库仍不用线程 | — |
    | L6 框架架构 | 只增 | 决策 21、30–32 |
    | L7 渲染、文字与确定性 | 只增：第三款字体、CFF、回退次序 | 决策 4、5、9–12 |
    | L8 显示协议 | 不变 | — |
    | L9 可信核心分界 | 不变 | — |
    | L10 端口 | 不变 | — |
    | L11 仓库布局 | 不变；`kosmo-math-layout` 按布局表登记一行 | 决策 1 |
    | L12 键位、重复与停止键 | 不变 | — |
    | ADR-0043 决策 1（根块、解析共用） | 细化：一个解析器，给出运算树 | 决策 14 |
    | 决策 2（稳定的节点标识） | 细化：撤销放回原标识，分配仍不复用 | 决策 22 |
    | 决策 3（光标、片段与选区） | 细化：阅读次序、跨块扩大 | 决策 13、17、20、21 |
    | 决策 4（空位与完成性） | 不变；空槽位照旧是显式空位 | — |
    | 决策 5（结果不改编辑结构） | 不变；只读字符块与编辑缓冲区分开 | 决策 25 |
    | 决策 6（二维模板的槽位） | 细化：六种模板 | 决策 13、15、16 |
    | 决策 7（呈现树与版面查询） | 细化：17 种节点；结果一侧的（块，子项区间）取自只读字符块 | 决策 24、25 |
    | 决策 8（三种版本与判定） | 细化：上下文开始变化；提交标识是组号 | 决策 33、38 |

## 不采纳的方案

1. **用 `formel`。** 理由在决策 1 的表。它以后支持定点或 `f64` 坐标、能关掉 `std`、给出版面查询，并且半年内没有不兼容的改动时，可以再看（复核条件第 1 条）。它的 254 个对照 TeX 的数值可以在仓库外作对照。
2. **照字面用 MathML Core。** 上标位移、根号与拼装有效条件三处照字面排出来明显不对，依据在规则表。
3. **键入运算符时自动离开分母或指数。** 能省一次右键，但 1/(2+x) 这样的式子就要先写括号，光标也会在用户没有要求时跳走。`kosmo/0.3/F03/T01` D6 请负责人试用，要改时走计划变更。
4. **拆除分式时把分子分母并在一起。** 1/2 会变成 12，是另一个数。
5. **叶子带版本号，由控件维护。** 忘了加号就画出旧内容，测试很难查到。
6. **补算时逐次抬高限额。** 用时没有上界，同一次操作在不同条目上快慢悬殊。
7. **撤销时逐个改回旧值。** 理由在决策 38 第 5 条。
8. **把已提交的定义在取消时撤回。** kalyx 不支持；由 kosmo 重放来做，则取消一次要重跑整页定义，而且取消与完成仍可能交错。

## 未改变的事项

- ADR-0043 的其余决定、ADR-0045、显示协议与可信核心。
- 0.3 不做：矩阵编辑、程序块、下标输入、LaTeX 与 MathML 导出、双向文字、指点输入。
- 留给实现任务在开工记录写定：引擎的节点数与段数上限、撤销的字节上限、上下文记录的上限、历史操作的按键。
- 各签名定的是名字、职责与单位；实现时可以加私有字段与有缺省实现的方法，改名或改义要登记发现。

## 后果与取舍

**得到的。** 排版逐字节可重现，不带新的外部包；一个解析器取代现有的多处重复切分；布局、绘制与按键用同一份盒；近似与精确互不阻塞；撤销变量要么整个成功，要么什么都没变。

**付出的。**

- 自己维护 3,000–5,000 行排版代码与规则。
- 逐键键入 `1/2+1/3` 要多按一次右键，0.2 的事件脚本要补键。
- 近似作业的工作量上限是精确作业的 100 倍，最坏用时要到 `kosmo/0.3/F07/T01` 才量。
- 撤销一次变量改动要重放整页的定义，定义多而慢时撤销也慢，超时就不能撤销。
- 选定的字体以后缺符号时，要再配回退字体或换字体，带公式的像素金样都要重做。

## 复核条件

1. `formel` 或别的现成引擎满足“不采纳的方案”第 1 条所写的各项时，复核决策 1。
2. 数学字体的上游发布新版，或 0.3 之后要画的字符有字体所缺的，复核决策 9 与 11。
3. kalyx `v0.3.0` 标签上的操作数、会话、近似或值编码与决策 26、28、29、33–38 不同，或标着“待 kalyx 定”的三处有了结果时，由 `kosmo/0.3/F07/T00` D2 写明，改判据走计划变更。
4. kalyx 有了会话快照或事务，复核决策 38 第 5 条。
5. kosmo 接受 `2x` 这样的并置时，复核决策 7 的省略乘号一行。
6. 负责人试用后要改离开槽位的规则，复核决策 17。
7. 量到近似作业超过 1 秒，复核决策 34 的数值。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

- 本 ADR 随 `kosmo/0.3/F00/T01` 批 1 的 PR 合入，同一 PR 填规则表的 `choice` 与 `reason` 两列，加运算符表，在 ADR-0043 页首加注记。批 2 把规则与签名写进 kosmo 的 `docs/architecture.md` 与 `docs/scope.md`。
- 工件目录 `artifacts/kosmo/0.3-f00-t01/`：`research/` 是五份核对报告与数据，`prototype/` 是原型，`specimen/` 是样张。重做样张：`heavy.sh --short tools/specimens.sh`；重算决策 5、31 的数值：`python3 -I tools/numbers.py tools`；字体准则：`research/fonts/work/` 中的 `criteria.py`、`asm.py`、`cov.py`（都以 `python3 -I <脚本> <该目录>` 运行）与 `probe.sh`（轮廓坐标），结果是 `research/fonts/` 的 `criteria.tsv`、`assembly.tsv`、`files.tsv`、`outline-probe.tsv`。
- 给下游的输入，不改各任务的判据：
  - `kosmo/0.3/F02/T00`：决策 21 的 `Context::measured` 与 `defer`、决策 30–32。
  - `kosmo/0.3/F02/T01`：决策 8–12。`kosmo/0.3/F02/T02`：决策 1–6、24。`kosmo/0.3/F02/T03`：决策 7、14、24、25。
  - `kosmo/0.3/F03/T00`–`T02`：决策 13–23。
  - `kosmo/0.3/F05/T00`：决策 27、33、35、36；`kosmo/0.3/F07/T01`：决策 33–37。
  - `kosmo/0.3/F06/T00`：决策 39。`kosmo/0.3/F07/T02`：决策 28、29、38。`kosmo/0.3/F07/T04`：决策 29。

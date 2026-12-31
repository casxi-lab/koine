---
kind: adr
date: 2026-12-11
status: accepted
projects: [koine, krepi, kalyx, kosmo, kyto, krino]
relations:
  - {type: revises, adr: ADR-0084, part: "决策 2：调用参数只列实测可设的两条路"}
  - {type: applies, adr: ADR-0084, part: "决策 1：派出代理写明模型与推理等级"}
  - {type: extends, adr: ADR-0084, part: "决策 3：规则即工具说明所要的明确指示"}
  - {type: applies, adr: ADR-0084, part: "决策 4、8、9：档位按角色与评审级别取，各项目定"}
  - {type: extends, adr: ADR-0084, part: "决策 5：四个 skill 中派代理的一步"}
  - {type: applies, adr: ADR-0084, part: "决策 11：审查者不低于作者"}
  - {type: applies, adr: ADR-0084, part: "决策 12：没有可用的另一家会话时不由会话自行降为同家"}
  - {type: applies, adr: ADR-0084, part: "决策 24：承担角色的另开会话写明档位、记下模型"}
  - {type: consistent-with, adr: ADR-0085, part: "决策 1：多视角时至少两家"}
  - {type: applies, adr: ADR-0085, part: "决策 2 第 3 项：没有另一家时一并问只对两个及以上视角适用"}
  - {type: consistent-with, adr: ADR-0054, part: "决策 11：暂不设代理额度的上限"}
concludes: [OD-D462, OD-D463, OD-D464, OD-D465, OD-D466, OD-D467, OD-D473, OD-D474, OD-D477, OD-D478, OD-D493, OD-D494]
---

# ADR-0091：Antigravity 中用 swarm 派代理，照对照表定 worker 的模型

- 日期：2026-12-11（America/Los_Angeles）；负责人的决定作于 2026-12-11。
- 编号：0091。写作时 main（koine@`f9a7a436`，koine#1152 的合并）上最大的编号是 0089，kosmo 的 koine#1156 占用 0090（2026-12-11T18:19Z 查）；koine#1156 已于 2026-12-11T19:03:21Z 以 koine@`1870f4f9` 合并，0091 是下一个空号。修正后变基到 koine@`9af7393f` 再查（2026-12-11T19:43Z），main 上最大的是 0090，开着的 koine#1154、koine#1158 都不加 ADR。再变基到 koine@`07734d2a`（koine#1154 的合并）查（2026-12-11T20:17Z），main 上最大的仍是 0090，开着的 koine#1159 不加 ADR。照征询答复修正时把 main（koine@`b9c9c7ff`，koine#1168 的合并）合进分支再查（2026-12-12T01:01Z），main 上最大的仍是 0090，开着的 koine#1165 不加 ADR。再把 main（koine@`f95829a0`，koine#1165、koine#1170 的合并）合进分支查（2026-12-12T01:51Z），main 上最大的仍是 0090，两者都没有加 ADR，开着的 PR 只有本 PR 加 ADR。合并之前再查一次。
- 状态：已采纳（经负责人批准后合并）。
  - 标“负责人已定”的各条直接来自依据中的回答，写明题号；不是推荐项的注明。
  - 标“规则推出”的各条由回答、测试读数或现行规则推出，所依的写在标签里。
  - 标“设计定，随本 ADR 审阅”的是起草时自定、没有单独提问的写法，负责人批准本 ADR 即接受，也可以逐条否决。
- 后续变更：2026-12-31 负责人定（OD-D724）：在 Antigravity 中运行的任务会话，普通审查与改后的核对改由它自己开一次性的 Claude Code 会话做，不经 swarm；决策 5 第 2 项的“一律经 swarm 派”此后只管其余的代理。正文不改，规则见 [跟踪约定](../governance/tracking.md#一次工作的记录流程) 的“审查谁来派”，经过见 [维护记录](../../progress/history/maintenance/2026-12-31-od-d724-antigravity-reviews.md)。
- 依据：原文都在项目组工件目录（不入库），下文 `art:` 指其中的 `artifacts/doc-governance-2026-11-17/koine-03/`，`ms:` 指 `artifacts/model-selection-2026-12/`。回答文件存题面、全部选项与所选；时刻为 UTC。
  1. 负责人 2026-12-11 在 repository-27 [6338a8] 的会话中的原话：“Antigravity 里有 swarm、boost、teamwork 等编排工具，swarm 能指定模型和思考强度，能否把这些用起来，这样指派任务时就能精确使用所需代理了”。OD-D462（`ms:owner-answers-model-selection-20261211T1035Z.json`，SHA-256 `5e1e9c0c25ec8fba8ed7fa797d43f3d1065ca702500c4843649bfdd2e91c3012`；改 `number` 之前的原件 `.v1.json`，`42b72f81ee380d3badb90ee58f2701dfa974bae90a2e2f965e6e8794d3e97136`，两份作答相同；10:35:33Z 之前），由 repository-27 问：选推荐项“先小实测再交 koine”（另两项为“直接写请求交 koine”“先只记下，不推进”）。
  2. OD-D463、OD-D464（`art:owner-answers-od-d463.json`，`2dbfa50c9ba20f8c00d3baef44a0805d616268f1a53e831de0ed68ddb8b997b5`，11:19:09Z 之前；题面 `art:questions-od-d463.md`，`cd42a072ff905a51879537d31e297ccf83665e07dfaff4a08e55272db314655b`），koine 0.3 项目会话问，都选推荐项：OD-D463“现在改表，同时补测”（另三项为“先补测，通过后再改表”“现在改表，不补测”“先不改表”），所选项写明“补测通过后再问要不要写 ADR”；OD-D464“照现表：作另一家时算强档”（另两项为“只在作者不高于中档时用”“不用 Antigravity 中的 Claude”）。OD-D464 定的是对照表强档一行的读法，不是本 ADR 的决策。
  3. OD-D465、OD-D466（`art:owner-answers-od-d465.json`，`804a1c26ac101b7e670d891ee1832bed405497bf9230c26da5df9da3199ad59e`，17:20:36Z 之前；题面 `art:questions-od-d465.md`，`7e9dad59846a8815ea9f7d1a8abf0c6341fa594cfc0394ec4e6e450d6e1a93ef`），koine 0.3 项目会话问，都选推荐项：OD-D465“先小测 S4a 与中档，再写 ADR”（另两项为“现在写 ADR，只写已测的写法”“不写 ADR，只留在对照表”），所选项的说明为“S4a 通过，skill 就写‘照表给 worker 定模型’；不通过，就写‘模型名写在 /swarm 提示或给协调者的消息中’。额度用完不专门测，ADR 写定‘不换模型、停下报告’”；OD-D466“合跑一次，Gemini 上限 30 次”（另两项为“只测中档 Neon High，不建 skill”“都不测”）。OD-D466 定的是小测的做法，不是本 ADR 的决策。
  4. OD-D467（`ms:owner-answers-model-selection-20261211T1730Z.json`，`a958b8c242d7a064ce8b615aef1c8a816a7b64fc3426f3975e9e4808a980b846`；改 `number` 之前的原件 `.v1.json`，`3e59926dc156bfd07224e5fdc5609c62fb4813a772280888c1d53fbb3bdd9e34`，两份作答相同；17:30:16Z 之前；题面 `ms:swarm-probe-20261211T1725Z/questions-draft.md`，`8c38e4b34d418dd4de232cfa20a26cd9af7116da5d5bb74ab00c91dd8f6c6c55`），由 repository-27 在它的会话中问、负责人直接作答：选推荐项“建临时项目”（另三项为“你在 App 里手动开”“改用 CLI 跑”“不测 S4a，只测中档”）。它定的是小测中临时 skill 的隔离，不是本 ADR 的决策。
  5. OD-D473、OD-D474（`art:owner-answers-od-d473.json`，`93a604e9c6f9045d6c2f4b33b68ab8a9d22bdafd36f812f0fdb0ab9a5993511a`，18:08:09Z 之前；题面 `art:questions-od-d473.md`，`08f98fe51fb4bee11a39cc6d8d1ebaaf269170fe4fb298b24306f1c964684ef2`），koine 0.3 项目会话问，**两题都不是推荐项**：
     - OD-D473 选第 3 项“skill 写明派代理时用 swarm”，所选项的说明为“四个 skill 派代理一步加‘在 Antigravity 中用 swarm 派，照表定模型’。代价：kalyx、kosmo 凡派代理都会开 swarm，额度明显上升；S4c 只有 1 次，转发层能否触发没测；第 2 题要选设上限的一项”（推荐的是“只写已有 swarm 时照表定”，另一项为“skill 不写，只写规则页与表”）；
     - OD-D474 负责人以“其他”写了“不限谁开，不设上限”，不是所列的任何一项（推荐的是“定谁能开，不设数值上限”，另两项为“定谁能开，另由各项目设每批上限”“不限谁开，只设上限”）。回答文件的 note 写的读法：会话可照 skill 或自己判断开 swarm，经 `agentapi` 开也不另问；不设每批上限，同 koine 现行的“暂不设代理额度上限、窗口结束报告用量”（ADR-0054 决策 11）。
     - 两题的回答偏离了题面写定的搭配：OD-D473 第 3 项的说明与题面（第 3 项的代价“第 2 题就要选设上限的一项”，“你要做的”“第 2 题选 2 或 3”）都写明选它时第 2 题要选设上限的一项，负责人在 OD-D474 以“其他”答不设上限。本 ADR 照 OD-D474，不设上限（读法，负责人 OD-D477 确认，依据 16）。
  6. 实测 `ms:swarm-probe-20261211/`：`SHA256SUMS` `cacbf5103e518ffc77dfafcc49a44ac4ab59d69d642d26b799cd94a911924a11`，`plan.md` `fc0c046d0b416c99dc582f1541d7976eb3b8224086115a80c4c48f5799cc759d`，`request-to-koine.md` `95d9ec0a6980032428fad913996a1440851aaa785c829d400daeaf69b84b6506`。
  7. 补测 `ms:swarm-probe-20261211T1123Z/`：`SHA256SUMS` `d6f2d757b7111d15ea81886036750294ff293c433bc009b0a89b3bfa0a5a1a15`（41 项），`plan.md` `2d80c7747ca707ef7020e00b50c2574c4d98fdc2188c713c2b51863873b6c89d`（跑前的前 38 行为 `83d7c409…`），`request-to-koine.md` `ecd8e2994ccda47d1749485015e8ad3a805c99a536242023fdca26f8ee47f6a0`。
  8. 小测 `ms:swarm-probe-20261211T1725Z/`：`SHA256SUMS` `cbec6d50b22311b31d99dc7e9b91e2d6962116495a0c2f8b5a6a7bcd73a2d486`（47 行），`plan.md` `040bec66793b4f7f77deadce6ed132f09c2f631c6f195b2d41fe3f62ce4636ba`（跑前的前 43 行为 `7d5ae1b4…`，跑中追加后的前 50 行为 `90d12b2a…`），`request-to-koine.md` `49ccd359fb753939fcf427ff01b1d3e067798d82eb5f1a7562ce20f72cf7ce3f`；交回消息 `art:notices/from-repository-27-s4a-results.md`（`cde6a1943aca4c6f47a3623e1bc8c34217d81859f10882442ddcba29231a3e42`）。Antigravity App 2.39.0。
  9. 三份复核报告（都由 koine 0.3 项目会话派出，强档）：`art:swarm-probe/review-report.md`（`7b0bd82c24ab2a365da25619bed40552b04e598f07df3f703194f049c78c4029`）、`art:swarm-probe/followup/review-report.md`（`2744ec97732b76aef0dddf31beb1b1e779ad211c7506eee4fbfa7cc23737a6ad`）与 `art:swarm-probe/s4a/review-report.md`（`270bbeac611f7ba1cb503f8311f6fcff728763b323d115040a54f7d1ec9fd4d8`）。补测与小测的判法在跑之前写定，复核按跑前的 SHA-256 核过；首测目录没有跑前清单，复核以 transcript 的时刻核对（`plan.md` 于 10:36:01.847Z 写入，早于 10:36:08Z 开协调会话），其读数 3（`agentapi --model` 开的协调会话固定在所给模型上）不在判法之内，只是旁见。
  10. 对照表 `artifacts/model-tiers/table.md` 第 7 版（`12c5ed28a06aac294d0843c0f33840939a81d54d10be94ba34f3ae86a7855547`），表下“swarm 的条件与限制”一条汇总依据 6–9 的读数。
  11. 内建 swarm skill `~/.gemini/antigravity/builtin/skills/native_swarm/SKILL.md`（`9193e18e748c351bfee97cabe95bd563f08dcde802670e37eb0b29c73d980032`）的说明（“Preview & Quota Heavy”）、“Model choice”与额度两段，及 `native_swarm_coordination/SKILL.md`（`8a71169b54d82d209f8408f3a1be580085f16b4fe0a892185ec3fb0e5a6ef14c`），App 2.39.0。
  12. swarm 工具说明的调用条件：“ONLY call this tool when the user explicitly invoked `/swarm`, a skill you read explicitly instructs you to call it, or this conversation already has an active swarm. NEVER start or inspect a swarm on your own (do not call `add`, `title`, `status`, or `models` unprompted); use `invoke_subagent` for normal subagent delegation instead.”。出处是 2026-12-02 存的生成元数据 `artifacts/antigravity-control/run/genmeta.json`（`8de1d84735f198a437dae3aafbab7c8988b909975f19b650e47d820c0357421f`），小测的请求引了其中的条件（“a skill you read explicitly instructs you to call it”）；ADR 复核 1 于 2026-12-11T19:01:54Z 在 App 2.39.0 的语言服务程序 `/Applications/Antigravity.app/Contents/Resources/bin/language_server`（`7476206a145f1b9f18c5430a629ecec433f56b0f1bf31aee08ceba041bdb7397`，与补测、小测 `evidence/env.txt` 所记相同）中只读地查到同一句全文，日志 `art:swarm-adr/review/basis12-language-server-grep.log`（`c725e5d4b81d039441c6b702afabf553dd773cfeeb6a018c553c6543b53f29a3`）。
  13. 旁证：kosmo 项目会话（Antigravity `d1ccda96`）的答复 `art:notices/from-kosmo-reply-v6-s4a.md`（`cb08d823238a12e1cbb50c0dd5101ff41134532153313d06cf1d0d0523687fa4`）：负责人只发了 `/swarm` 与任务名，会话照对照表与 ADR-0084 的默认档位自己给 worker 定模型，`status` 中读到的模型与所派相同；其中那个 `gemini-4-hydrogen-high` worker 是“经中档 lead worker f02-t00-lead 派出”，即 worker 再加 worker。判法不是跑前写定，只作旁证。
  14. Antigravity 转发层的生成脚本 `artifacts/antigravity-control/kit/gen_agy_skills.py`（`be969b37dd0c0521a5cd0bc5923a4da99ac813a4545c90be4db192542fa500b1`）。
  15. 征询的答复（写法照 [ADR-0085](0085-koine-single-view-same-vendor.md) 依据 3，另加处置表）：征询于 2026-12-11T20:28Z 发给 krepi、kalyx、kosmo、kyto、krino 五个项目会话（kalyx、kosmo 经 `agentapi`），对准 koine#1161 的 koine@`a78e2ea0`，期限 2026-12-12T16:00Z（`art:notices/2026-12-11-consult-adr-0091.md`，`60f2a4464d4441007b62218460a0b92ecad05bf1517f544ecd43c4f689dc6cc2`）。五份答复都在期限之前收到，原文存同目录，时刻照项目会话的续作文件。五方都没有异议，所提的都是写法：
     - krino（Krino 0.1 [dcac62]，20:30:15Z，`from-krino-reply-adr-0091.md`，`f476420c4cb2577f3f401b30de6ae43cb2f84a62534d6ecc9a0d8626a1fe86a4`）：“对决策 1–7 没有异议”；两种读法“不表态”；建议派出方在 Antigravity 之外时，要协调者“把 worker 的结果原文与 status 的模型列原样转回，不概述、不筛选”；只在级 2 多视角审查的另一家视角用到 Antigravity，0.1 的任务都未开工；页面“没有”要随改的。
     - kyto（Kyto 0.1 [45d532]，20:37:34Z，`from-kyto-reply-adr-0091.md`，`3e95cde357a642b9ab89385bab571e23f68fbd55eceb02cd175adcee2ed59bde`）：“没有异议；下面 5 条是写法建议，都不挡合并”：Claude Code 会话怎样经 swarm 取另一家视角；skill 的一句改为“会话在 Antigravity 中运行时……（Claude Code 会话照旧）”；跟踪约定的出处补批准题号；“swarm 的 Claude worker 可作另一家”限于作者为 Gemini 时，ADR-0084 决策 12 第 1 项注明；不取 `flash` 的理由改写，批准题两项各写代价。两种读法“稍倾向‘轻档检索仍可用 flash’”；现在不在 Antigravity 中派代理，从第一个要另一家视角的批起照新写法；页面“不用改”。
     - kosmo（Kosmo 0.2 [d1ccda96]，经 calculator-ca 转发，20:55:02Z 之前，`from-kosmo-reply-adr-0091.md`，`5af74c8bc95756bc093a7768948ed4585871ea857c4e28405de5d47fb338989f`）：“无阻塞异议”；两种读法“建议采纳‘一律经 swarm 派’”；两条“非阻塞实践观察”：brief 写 `skills-live/tools/skills/<name>/SKILL.md` 的路径令 worker 读文件，“及时回收已完工的审查/核对/lead worker（保留 monitor）有助于控制协调者贴板唤醒的额度消耗”；从第三批起照新写法；“无需随本 ADR 改动任何 kosmo 页面”。
     - krepi（Krepi 0.1 [a9cd95]，20:55:02Z 之前，`from-krepi-reply-adr-0091.md`，`ec5eb3878d31a752b1e18d58480aeae38c5e2302e0bd56f62057c85ba98cdf7d`；补充两句 21:58:59Z，`from-krepi-adr-0091-main-sync-addendum.md`，`afba064a2bd95eae340171129d4a183a53cd420602eb3eeb82a23a7a8c76752f`）：11 条，第 1 条为主：级 2 的另一家审查者由项目会话经 `agentapi` 以 `new-conversation --model=…` 单开，“一个会话只承担一个审查角色，开出后核对 planModel”，在 krepi/0.1/V02/T01 开过 4 次，ADR 没有说归不归它管；其余为 skill 一句的范围、核“家”、承担角色的会话不转派、`fork` 与板的独立性、narrator 与 monitor、ADR-0085 决策 2 第 3 项的限定、附和 krino、`flash` 的理由与出处、Gemini 额度的读数（12-09 至 12-10 周用量 89.4%–95.4%，12-11 重置后 4.9%）、无 workspace 的会话读主 checkout 的旧 skill；两种读法“不反对任何一种”；没有在 Antigravity 会话内部派过代理；页面不随本 PR 改。补充：main-sync 快进主 checkout 之后，第 11 条“会缓解成‘读 main，滞后至多 5 分钟，而不是 skills-live’”，并报 21:58Z koine 主 checkout 仍落后 525 个提交。
     - kalyx（kalyx 0.2，Antigravity `84fe3f1f`，经 calculator-db 转发，2026-12-12T00:55:00Z，`from-kalyx-reply-adr-0091.md`，`3513f3b29ef8e638c42e8f3d26fca654191099c35d480760643f5de06b15d701`）：对整体方案“无异议”；两种读法建议会话未开 swarm 时“纯只读轻档检索”可用 `flash`，“若负责人在批准题确认一律经 swarm 派，kalyx 0.2 也可直接照办”；两条“实操旁注（不要求改正文）”：(1) brief 要素只写在私有贴板与私有归档，(2) worker 没有 Skill 工具时由 brief 指明读 skill 的源文件，交接前关停 worker 或在交接说明中注明；已开 swarm 的两个任务不追改，合并、快进 `skills-live` 并换上第 8 版后自新开的每一批起照新写法；页面无需改，另附注项目组共用页“`Calculator/AGENTS.md` 第 25、27、32 行”仍写“子代理”。

     处置（项目会话定；C1–C11 为处置号，“采纳”的改动在把 main 合进分支之后的修正提交中）：

     | 号 | 出处 | 处置 | 改在哪里，或理由 |
     | --- | --- | --- | --- |
     | C1 | kyto 2、krepi 2 | 采纳 | 决策 5 第 1、2 项，四个 skill 的一句与跟踪约定的同一句改为“会话在 Antigravity 中运行时……（Claude Code 会话照旧）”；`tools/skills/README.md` 的例外与 skill 的说明行不改 |
     | C2 | krepi 1、8，kyto 1，krino | 采纳 | 决策 5 第 3 项写 Claude Code 会话取另一家视角的三种做法；背景 5；决策 6 与对照表第 8 版稿保留单开的会话，改写“级 2 审查”一条 |
     | C3 | krepi 3、kyto 4 | 采纳 | 决策 2 第 2 项核档位与家；关系一条与“收益”改为与被审工作的作者不同家的 worker；“未改变的事项”写 ADR-0084 决策 12 第 1 项此后的读法 |
     | C4 | krepi 4 | 采纳 | 决策 5 第 4 项 |
     | C5 | krepi 5 | 采纳 | 决策 2 第 5 项；背景 3“未测的”加 `fork` |
     | C6 | krepi 6，kosmo 观察 2 | 采纳；kosmo 的观察只作做法建议，不作规则；kosmo 现在保留 monitor，合并后新开的 swarm 照决策 3 第 2 项 | 决策 3 第 2 项；“后果与取舍”额度一句 |
     | C7 | krepi 7 | 采纳 | 决策 3 第 1、4 项 |
     | C8 | kyto 5，krepi 9 前半与 10，kalyx、kosmo 对两种读法的意见 | 采纳理由的改写；“一律经 swarm”仍是读法，两种读法各写代价与各项目的倾向，交批准题 | 决策 5 第 2 项、“不采纳的方案”、跟踪约定的括注；依据 16 |
     | C9 | kyto 3、krepi 9 后半 | 采纳 | 跟踪约定标为读法的几处补“负责人 OD-D477 确认”；“执行与证据”写负责人选另一种读法时合并之前怎样改 |
     | C10 | krepi 1 末、11 与补充，kalyx 旁注 (2) 与附注，kosmo 观察 1 | 采纳，只改 0.3 状态页 DD-310–DD-312 的现有行，不另登号 | DD-310 补 krepi 单开会话的先例，范围仍只管经 `agentapi` 开的 `/swarm` 协调会话自己的模型；DD-311 补无 workspace 的会话读主 checkout 的 skill；DD-312 补 kalyx、kosmo 现在的做法与项目组共用页的“子代理” |
     | C11 | kalyx 旁注 (1)、(2) 与启用时机，kosmo 的启用时机与观察，krino、kyto、krepi 派代理的情形，各项目“页面不用改”，krepi 补充 | 只记录，不改正文 | kalyx 的 brief 要素只在私有贴板与私有归档，合乎“公开性”一条；各项目的启用时机与“执行与证据”的“已开的 swarm 与已派出的代理不追改”相合；五方都写页面不用改；krepi 补充中主 checkout 落后的读数，已由 main-sync 于 2026-12-11T22:25:02Z 快进 koine 主 checkout（`8bf6f30c..878391f0`）消除（本机 `~/Library/Logs/main-sync.log`），DD-311 照“读 main，至多滞后 5 分钟”写 |
  16. 负责人的批准题、随后一题与核对之后的批准题，前两者的回答文件 `art:owner-answers-od-d477.json`（`192b56e20e96fc2cfe41f398c41d2f314e10fc355a4c9e56e098563ace0a0a8c`，2026-12-12T02:17:44Z 之前）与 `art:owner-answers-od-d493.json`（`f6ae35783524eede10b4004a25e2087961d6dbfee7bdbd93db1898b3e024aebd`，2026-12-12T02:19:55Z 之前），题面导言 `art:questions-od-d477.md`（`fcc2f6490ceec9ebda481fa9c49d46f51bc42471ec1d4f968c6c0b853795557b`）：
     - OD-D477 选推荐项“批准，一律经 swarm”。随它确认的读法与做法：依据 5 两题的搭配照 OD-D474；决策 4 各分句的标签（“不另问”为读法，报告项为设计定）；决策 5 第 2 项“一律经 swarm 派”（另一种读法“轻档检索仍可用 `flash` 子代理”是选项 2，没有选）；照征询答复新写进的做法（决策 2 第 2、5 项，决策 3 第 1、2、4 项，决策 5 第 3、4 项，“未改变的事项”中 ADR-0084 决策 12 第 1 项的读法）。
     - OD-D478 选“在本 ADR 定”，不是推荐项（推荐项为“登 DD-310，下一份 ADR 定”）：经 `agentapi` 开的 `/swarm` 协调会话自己的模型在本 ADR 定（决策 8）；所选项的说明写明改动部分派核对 1 名、再问负责人批准，OD-D477 的合并推迟到核对之后。
     - OD-D493 选“与所加 worker 的最高档同档”，不是推荐项（推荐项为“轻档，且长期只分派”，另一项为“中档，且长期只分派”）：协调者照这次要它加的 worker 中最高的一档；所选项的说明写“其余同推荐项”，即协调者只加 worker、原样转回，不承担审查与汇总，作长期规则（决策 8）。
     - OD-D494 选推荐项“批准合并”（另一项为“先不合并，我先读决策 8”）：决策 8 及各处跟改经核对 2（中档，未参与此前各轮，读 koine@`f5b75b48`：中 1、低 10，报告 `art:swarm-adr/verify2/verify-report.md`（`a2a46a1b7cb504373b17e55d9feb8b65b13c0626f06cd3115817a9317ead9b2e`）），全部在 koine@`6393a515` 照改，对它的检查通过之后问；回答文件 `art:owner-answers-od-d494.json`（`f33971269eacadddccbd4d76efb6068abadc3afbbbe9ad6aa3e1733d6fb6dda9`，2026-12-12T02:39:27Z 之前），题面导言 `art:questions-od-d494.md`（`94bc1e88ba423ca343d832d682c7145d1af34490f99a58daa5cdd1e372c7fde1`）。
- 关系：
  - 修订 [ADR-0084](0084-koine-agent-model-effort.md) 决策 2：调用参数加 swarm 的 `add{model}`（决策 1）；ADR-0084 的正文不改，页首“后续变更”一条的注记随本 PR 加入。
  - 把 ADR-0084 决策 1、4、8、9、11、12 用到 swarm 的 worker：worker 是派出的代理，档位、审查者不低于作者与额度用完时不降为同家都照旧（决策 2、3）。
  - 把 ADR-0084 决策 24 用到 Claude Code 会话经 `agentapi` 单开、承担一个角色的 Antigravity 会话：开的一方写明档位与模型，记录照决策 24（决策 5 第 3 项）。
  - 扩展 ADR-0084 决策 3：“规则即明确指示”的读法从 Agent 工具的 `effort` 扩到 swarm 的调用与 `add{model}`（决策 1、5）；扩展决策 5：四个 skill 派代理的一步除链接外加一句（决策 5）。
  - 与 [ADR-0085](0085-koine-single-view-same-vendor.md) 决策 1 一致：与被审工作的作者不同家的 swarm worker 可作多视角中的另一家（决策 2 第 2 项）。
  - 把 ADR-0085 决策 2 第 3 项用到额度用完的停下：必需的另一家不降为同家只对两个及以上视角适用（决策 3）。
  - 与 [ADR-0054](0054-koine-project.md) 决策 11 一致：koine 不设额度上限、照旧在工作窗口结束报告用量（决策 4）。
  - 修订以外的各条关系都不在被关系的 ADR 加注记。
- 基线：koine@`f9a7a436`；照复核 1 修正后变基到 koine@`9af7393f`（koine#1157 的合并），再变基到 koine@`07734d2a`（koine#1154 的合并）；开 PR 之后不再变基，照征询答复修正之前把 main 合进分支（koine@`b9c9c7ff`，koine#1168 的合并；合并提交 koine@`9b0cb23d`）。
- 公开性：本 ADR 与所改的页都在私有的 koine 仓库中；各项目照本 ADR 在公开仓库中写的文字不点名、不链接私有仓库。

## 背景

1. 现行规则：ADR-0084 决策 2 只把 Claude Code 的两条路列为调用参数，Antigravity 照对照表在提示中写明，子代理的 `Model`（`pro`、`flash`、`inherit`）不进规则页；决策 3 把跟踪约定的那一条读作 Agent 工具说明所要的“明确指示”；决策 5 在四个 skill 派代理的一步只改了链接。koine 的 skill 只写步骤与链接，规则的正文留在链接到的页面（[`tools/skills/README.md`](../../tools/skills/README.md#写法) “写法”一节；本 PR 在该条加了例外的指向，决策 5）。
2. 由来：负责人要在指派任务时用 swarm 精确地用所需的代理（依据 1）；repository-27 实测之后，负责人选现在改表、同时补测（OD-D463），补测之后选先小测 S4a 与中档、再写 ADR（OD-D465、OD-D466、OD-D467），小测之后定 skill 的写法与谁可以开 swarm（OD-D473、OD-D474）。
3. 三次测试的读数（依据 6–9，汇总见依据 10）：
   - `swarm{action:"add", model}` 给每个 worker 定一个带等级的模型名；`swarm{action:"models"}` 列出可用的名字，Antigravity 中 Claude 只到 High；`swarm{action:"status"}` 显示每个 worker 所跑的模型。
   - 测到的：`gemini-4-neon-xhigh`、`gemini-4-hydrogen-high`、`claude-opus-5-5-high`、`claude-sonnet-5-5-low` 与中档 `gemini-4-neon-high` 的 worker 都照所派的模型跑，最长的一个跨 2 轮 9 次调用；`agentapi` 开的单一模型协调者与负责人在 App 中开的 Orchestrator (Neon) 协调者下都是如此；worker 能按绝对路径读仓库；会话中已有 swarm 时，不含“用户”字样的系统消息给的模型协调者照写（S4b，1 次）；`/swarm` 提示不写模型名、只点名一个写有档位表的 skill，协调者照 skill 给中档 worker 定了 `gemini-4-neon-high`（S4a，1 次）；提示不含 `/swarm`、只请会话照同一个 skill 核对文件，会话读了 skill 自行发起 swarm、照它定模型、做完关掉 worker（S4c，1 次）。
   - 未测的：`gemini-4-carbon-high` 的 worker；几十次调用以上的长任务；worker 写文件与跑命令；worker 再加 worker（kosmo 的答复中有一例，判法不是跑前写定，只作旁证，依据 13）；以 `add` 的 `fork` 加的 worker 跑什么模型（它带被 fork 成员的上下文，依据 11）；skill 不经提示点名、凭说明自动触发（S4a、S4c 的提示都点名了 skill）；koine 的转发层 skill 能否同样触发；额度用完时的行为。
   - 显示名只反映请求一侧的模型与等级，同 ADR-0084 背景 4 说的“实际所用的推理等级不可观察”。
4. 内建 skill 与工具说明（依据 11、12）：
   - 内建 swarm skill 设 `disable-model-invocation: true`，只管它自己能不能被模型调用；它让 worker 跑协调者自己的模型（不写 `model`），只在用户要求时用别的模型；额度用完时让协调者把成员换到别的模型。
   - swarm 工具说明许三种调用：用户输入了 `/swarm`、读到的 skill 明确要求调用、会话中已有 swarm；接着写“NEVER start or inspect a swarm on your own (do not call `add`, `title`, `status`, or `models` unprompted); use `invoke_subagent` for normal subagent delegation instead.”。S4c 照第二种发起了 swarm。所以会话会不会自己开 swarm，取决于 skill 与提示怎样写，不是产品的保证；工具一侧对平常的派代理指向的是 `invoke_subagent`。
5. 三次测试的协调会话由另一会话经 `agentapi` 或本机接口开（提示作为用户输入到达），或由负责人在 App 中开，都经负责人答允（依据 1–4）。由另一会话经 `agentapi` 开的协调会话，既不是 Agent 工具或工作流派出的代理，也不是负责人另开的会话，ADR-0084 决策 1、24 都没有管到（登记为 0.3 状态页 DD-310，由决策 8 处置）。征询中 krepi 另报一种：Claude Code 的项目会话经 `agentapi` 以 `new-conversation --model=…` 单开 Antigravity 会话，一个会话只承担一个级 2 的审查角色，开出后核对它所跑的模型（`planModel`），在 krepi/0.1/V02/T01 开过 4 次，每次由负责人回答定（依据 15）；它也不是负责人另开的会话。Claude Code 会话调不到 `swarm` 工具，经 `agentapi` 开的协调会话中 worker 的结果与 `status` 的模型列只能由协调者转回（krino 的答复，依据 15）。
6. koine 的 skill 在 Antigravity 中是转发层 `Calculator/.agents/skills/<名称>/SKILL.md`，由生成脚本（依据 14）写成：说明取源文件的第一个非空行，正文让会话去读 `skills-live` 中的源文件。S4a、S4c 的临时 skill 直接写了规则正文，与这条路不同。
7. 额度（依据 7、8、11）：swarm 是预览版、较耗额度，Claude 与 Gemini 分开计；协调者每被 worker 的贴板唤醒一次约用 2 次调用。补测 Gemini 55 次调用，其中协调者 40 次；小测 Gemini 23 次，其中两个协调会话 15 次，Claude 0 次。koine 暂不设代理额度的上限，会话在工作窗口结束时报告用量（[ADR-0054](0054-koine-project.md#落地与额度) 决策 11，[koine 交付计划](../../plans/koine.md#任务行与执行)“额度”一条）；krepi、kalyx、kosmo、kyto、krino 的交付计划都没有代理额度的规则。

## 决策

### 调用参数（修订 ADR-0084 决策 2）

1. **调用参数加 swarm 的 `add{model}`，模型由加 worker 的一方照对照表定（负责人已定：OD-D465 所选项的说明“S4a 通过，skill 就写‘照表给 worker 定模型’”；规则推出：S4a 认，背景 3）。**
   - Antigravity 中，给每个 worker 以 `swarm{action:"add", model}` 写一个带等级的模型名，同时定模型与等级；名字取对照表（ADR-0084 决策 10）。
   - 加 worker 的一方（协调者，或再加 worker 的 worker）照该 worker 的角色与这一批的评审级别所属的档位，从表中取模型名，与 Claude Code 一侧照档位设 `model`、`effort` 同理。跟踪约定的那一条与四个 skill 的一句（决策 5）就是 swarm 工具说明与内建 skill 所要的明确指示，协调者照表定模型，不另问（ADR-0084 决策 3 的读法扩到 swarm）。
   - 负责人在 `/swarm` 提示、开批的回答或给协调者的消息中写了模型或档位的，照所写（同 ADR-0084 决策 15“派出时的档位以回答为准”）。
   - 子代理的 `Model`（`pro`、`flash`、`inherit`）仍不进调用参数，也不再用于派代理（决策 5 第 2 项的读法）；ADR-0084 决策 2 中 Claude Code 的两条路与其余各项不变，其中“Antigravity 照对照表在提示中写明”一项，派出的代理由 `add{model}` 写明。
2. **swarm worker 是 ADR-0084 决策 1 的“派出的代理”（规则推出：ADR-0084 决策 1、4、8、9、11；不在决策 24 之内）。**
   - 每个 worker 一个带等级的模型名，即写明了一组模型与等级。
   - 派出的会话收结果时，以 `swarm{action:"status"}` 的模型列核对档位与家：模型与所派不同的，照实际模型所属的档位算，受 ADR-0084 决策 11 约束，并在结果中写明；所派的另一家视角实际跑在与被审工作的作者同家的模型上的，这一视角不算换家，照决策 3 停下报告（核“家”为规则推出：ADR-0084 决策 12、ADR-0085 决策 1；征询 krepi 3、kyto 4，依据 15）。派出方在 Antigravity 之外、模型列经协调者转回的，照转回的核对（决策 5 第 3 项 (iii)）。
   - worker 再加 worker 照同一规则（规则推出：决策 1 第 2 项）。worker 从零开始，看不到协调者的上下文，所以给 worker 的 brief 写明它的档位、对照表的位置与第 3 条（规则推出：决策 1 第 2 项、决策 3 第 2 项与依据 10 的“worker 从零开始”）；要它以调用数作样本的，写明一个文件一次调用（设计定，随本 ADR 审阅）。
   - worker 不是 ADR-0084 决策 24 的另开会话，不要求在续作文件中记模型。负责人开来承担角色的协调会话照决策 24。
   - 独立性（征询 krepi 5，依据 15）：
     - `add` 的 `fork` 不用于复核与核对：它带被 fork 成员的上下文，所跑的模型没有测过（背景 3）。这是 ADR-0084 决策 2 中“所需档位与会话的不同时不用分叉”一条在 swarm 一侧的做法（规则推出：该条与背景 3）。
     - 作者与审查者、要求互相独立的几个视角，不放进同一个 swarm：swarm 的板公开，每份 brief 与帖子所有成员都看得到，内建 skill 还让协调者以帖子的序号把一个 worker 的报告指给 verifier（依据 11）。不得不放在一起时，brief 写明：报告写成文件，板上只贴一行“完成”，不读别的 worker 的报告（设计定，随本 ADR 审阅）。
3. **额度用完不换模型、停下报告（负责人已定：OD-D465 所选项的说明“ADR 写定‘不换模型、停下报告’”；规则推出：ADR-0084 决策 12“不由会话自行降为同家”，与决策 11、13 同向）。**
   - 协调者与 worker 都不把所派的模型换掉，停下报告；档位不降低；级 2 审查有两个及以上视角时，必需的另一家不降为同家（限定照 ADR-0085 决策 2 第 3 项：只对两个及以上视角适用；规则推出，征询 krepi 7，依据 15）。
   - 内建 skill 在额度用完时让协调者换模型（背景 4），所以这一句由开 swarm 的一方写进给协调者的 `/swarm` 提示或消息；会话照 skill 自己开 swarm、自己作协调者的，照跟踪约定的那一条；协调者再写进给 worker 的 brief。写进提示的话另加一句：不加 narrator 与 monitor；要加的，照决策 1 写 `model`，照本条不换模型。内建 skill 让协调者在建 swarm 的同一轮加 narrator 与 monitor、不写 `model`（跑协调者自己的模型），narrator 额度用完时还换它的模型（依据 11）；三次测试的提示或临时 skill 都写了不加（依据 6–8；设计定，随本 ADR 审阅；征询 krepi 6，依据 15）。
   - 这一条是用完时的做法，不是额度上限（决策 4）。
   - 停下之后由派出的会话处置：多视角中必需的另一家，照 ADR-0084 决策 12 第 4 项问负责人；单视角的，可以改派同家、同档，负责人为该批指定换家的除外（规则推出：ADR-0085 决策 1、决策 2 第 3 项、决策 3）。

### 谁可以开 swarm（OD-D474）

4. **不限谁开，不设上限（负责人已定，OD-D474，以“其他”作答，不是推荐项）。**
   - 会话可以照 skill（决策 5）或自己判断开 swarm；另一会话经 `agentapi` 开 `/swarm` 协调会话，也不另问负责人（读法，出自回答文件 OD-D474 一题的 note，负责人 OD-D477 确认，依据 16）。这样开的协调会话自己的模型照决策 8。各项目在开工或开批那一题问另一家视角怎样取的，照旧问（决策 5 第 3 项）。
   - 不设每批或别的 swarm 调用上限（负责人已定，OD-D474）。
   - 报告项：koine 照 ADR-0054 决策 11（暂不设代理额度的上限、工作窗口结束报告用量）；其余项目没有额度规则，本 ADR 不加（设计定，随本 ADR 审阅）。
   - 决策 3 照旧（OD-D465；ADR-0084 决策 12），它是用完时的做法，不是上限。

### skill（OD-D473）

5. **四个 skill 派代理的一步写明：会话在 Antigravity 中运行时用 swarm 派，照对照表给 worker 定模型（负责人已定，OD-D473 第 3 项，不是推荐项；扩展 ADR-0084 决策 5）。**
   - 四个 skill 是 `koine-line`、`koine-record`、`koine-review`、`koine-impl-pr`，各在指向跟踪约定两条（“工作流与子代理也调用 skill”“派出代理写明模型与推理等级”）的那一句之后加一句：会话在 Antigravity 中运行时，派代理用 swarm 派，调用 `swarm` 工具、照对照表给每个 worker 定模型（Claude Code 会话照旧），规则在后一条，并链接本 ADR（措辞为设计定，随本 ADR 审阅；“会话在 Antigravity 中运行时”与“Claude Code 会话照旧”照征询 kyto 2、krepi 2 写明，依据 15）。Claude Code 会话不因这一句去开 swarm；它要 Antigravity 的另一家视角时照第 3 项。
   - 在 Antigravity 中运行的会话照 ADR-0084 决策 1 派出的代理，一律经 swarm 派，以 `add{model}` 定模型；`invoke_subagent` 与 `run_workflow` 不再用于派代理（读法，负责人 OD-D477 确认，依据 16）。理由：OD-D473 第 3 项的原文“派代理时用 swarm”不分档位；子代理所跑的模型没法用 `swarm{action:"status"}` 核对（决策 2）。另一种读法是轻档的检索仍可用 `flash` 子代理：`flash` 固定是 Hydrogen (High)，就是对照表的轻档，只是所跑的模型只靠读数、不能核对；本 ADR 不取，两种读法各写代价，列在批准题中（依据 16）。负责人另开、承担角色的会话照 ADR-0084 决策 24，不在此列。
   - Claude Code 会话要 Antigravity 的另一家视角（如级 2 多视角审查的 Gemini 视角）时，有以下三种做法，都属 Claude Code 一侧的派法，不改经 swarm（征询 krepi 1、8，kyto 1，krino，依据 15；(i) 为规则推出：ADR-0084 决策 24；(ii)、(iii) 的写法为设计定，随本 ADR 审阅，负责人 OD-D477 确认）：
     - (i) 负责人另开的会话（ADR-0084 决策 24）。
     - (ii) Claude Code 会话经本机 `agentapi new-conversation --model=<对照表的名字>` 单开 Antigravity 会话，一个会话只承担一个角色。开的一方写明档位与模型；开出后核对会话所跑的模型（`planModel`；模型不可用时 `agentapi` 会退回 `flash`），记录照 ADR-0084 决策 24 的写明与记录。krepi 的项目会话这样开过 4 次（背景 5）。
     - (iii) Claude Code 会话经 `agentapi` 照决策 8 开 `/swarm` 协调会话（决策 4），这时它是决策 3 第 2 项所说的“开 swarm 的一方”。给协调者的提示写明四件事：只加 worker；把 worker 的结果原文与 `status` 的模型列原样转回，不概述、不筛选；额度用完向它报告；协调者不承担审查与汇总（决策 8）。派出方照转回的模型列核对（决策 2 第 2 项），记录写明“经协调者转回”。
     - 用哪一种照各项目自己的规则；要问负责人的，在开工或开批那一题问（ADR-0084 决策 12 第 4 项、决策 15）。决策 4“开 swarm 不另问”不改各项目这一问。
   - 承担一个角色的会话（ADR-0084 决策 24 的会话，或第 3 项 (ii) 的单开会话）自己作出这个角色的结论，worker 不代作。派出方可以在提示中写“本会话不派代理、不开 swarm”，被派的会话照提示办：OD-D474 管的是开 swarm 不必问负责人，不是被派的会话可以不照派出方的提示。万一转派了，这个视角按 worker 实际所用模型的家算（决策 2 第 2 项）（设计定，随本 ADR 审阅，负责人 OD-D477 确认；征询 krepi 4，依据 15）。
   - 超出的地方：ADR-0084 决策 5 只改了链接；`tools/skills/README.md` 写 skill 只写步骤与链接、规则的正文留在链接到的页面。这一句把“用 swarm”写进 skill 本身，理由是负责人所定（OD-D473）；swarm 工具说明认的是“读到的 skill 明确要求调用”（背景 4），只给链接不是这样的要求。规则的正文仍只在跟踪约定，这一句不抄规则。本 PR 在 README“写法”的那一条加“例外见本 ADR 决策 5”。
   - 说明行（第一个非空行）不改：转发层取它作说明、正文转去读源文件（背景 6），说明行不变就不用重新生成转发层。
   - 转发层的 skill 只把会话转去读源文件，能不能像 S4c 那样触发没有测，列为复核条件。README 没有写转发层与“改说明行要重跑生成脚本”；`/Volumes/Repository` 根下没有 `.agents/`，在 Repository 项目中开的 Antigravity 会话读不到 koine 的 skill，本条对它们不起作用（DD-311）。

### 对照表与规则页

6. **对照表由项目会话照 ADR-0084 决策 10 改为第 8 版（规则推出：ADR-0084 决策 10）。** Antigravity 一列照旧以“实测”“未跑”区分取值，模型名只在表中；规则页只写档位与参数名 `add{model}`。第 8 版要改的各格（与决策 4、5 不合）：
   - 表下“swarm 的条件与限制”中“只在负责人在 App 中输入 `/swarm`，或会话中已有 swarm 时用”一条；
   - 同一条末句“各项目也不在 skill、`AGENTS.md` 与给会话的提示中写‘用 swarm’一类的指示”；
   - Antigravity 一列中的旧派法照决策 5 第 2 项的读法改写：轻档的 `flash` 子代理、中档的 `inherit` 子代理不再作派法，派出的代理都是 swarm worker；“主会话或单开的会话”改指 ADR-0084 决策 24 的会话与决策 5 第 3 项 (ii) 的单开会话。
   - 表下“级 2 审查”一条中“Claude Code 一侧要另开会话”照决策 5 第 3 项的三种做法改写；Antigravity 一侧的另一家写作与被审工作的作者不同家（征询 kyto 1、4，krepi 1、3，依据 15）。
   - 第 8 版在合并之前备好稿，合并后与快进 `skills-live` 同时换上，记改动表，与合并后的告知（执行与证据）同一份发出；第 7 版与本 ADR 之间不留过渡（换上的时机为设计定，随本 ADR 审阅）。
7. **规则页：[跟踪约定](../governance/tracking.md#一次工作的记录流程)“派出代理写明模型与推理等级”一条，调用参数加 swarm 的 `add{model}`，另加一段写决策 1–5 与决策 8（规则推出：决策 1–5、8；同一 PR 改，照 [文档元数据](../governance/metadata.md) 页首一段）。** 不改模板、检查脚本与测试：同 ADR-0084 决策 6，不加机器判定，也没有增改种类、键或枚举值。
8. **经 `agentapi` 开的 `/swarm` 协调会话：开的一方以 `--model` 写明协调者的模型，照这次要它加的 worker 中最高的一档；协调者只加 worker、原样转回，不承担审查与汇总（负责人已定：OD-D478“在本 ADR 定”，OD-D493“与所加 worker 的最高档同档”，两题都不是推荐项；处置 DD-310）。**
   - 开的一方以 `agentapi new-conversation --model=<对照表 Antigravity 一列该档的模型名>` 开协调会话，开出后核对它所跑的模型（`planModel`），与决策 5 第 3 项 (ii) 同法。模型不可用时 `agentapi` 退回 `flash`；所跑的低于所写的档位（如退回 `flash`），停下报告，不以退回的模型分派（设计定，随本 ADR 审阅：OD-D493 要协调者不低于所加的最高一档，与决策 3 的“档位不降低”同向）。
   - “最高的一档”取这次提示要协调者加的 worker 中档位最高的一个，例如要加强档的写作者与中档的核对者时照强档。之后要加更高一档的 worker，另开协调会话（设计定，随本 ADR 审阅）。
   - 协调者只加 worker，把 worker 的结果原文与 `status` 的模型列原样转回，额度用完向开的一方报告；不承担审查与汇总，不作结论（负责人已定：OD-D493 所选项的说明“其余同推荐项”，即推荐项的“长期只分派”）。开的一方照转回的模型列核对（决策 2 第 2 项）。
   - 开的一方在自己的续作文件中记下所写的模型与 `planModel` 的读数（设计定，随本 ADR 审阅；协调会话没有续作文件，同决策 5 第 3 项 (ii) 由开的一方记）。
   - 本条管任何会话经 `agentapi` 开的 `/swarm` 协调会话（Claude Code 会话照决策 5 第 3 项 (iii) 开的也在内）。在 Antigravity 中运行、自己开 swarm 的会话，协调者就是会话本身，本条不管（“未改变的事项”）。

## 不采纳的方案

- OD-D473 的推荐项“只写已有 swarm 时照表定”（四个 skill 只把链接一句改为“派出代理（含 Antigravity swarm 的 worker）”，并写明不因此发起 swarm）与“skill 不写，只写规则页与表”：负责人选第 3 项（依据 5）。
- OD-D474 所列三项：推荐项“定谁能开，不设数值上限”（只在负责人输入 `/swarm` 或已有 swarm 时用，经 `agentapi` 开只在逐次答允时用，各项目的 skill、`AGENTS.md` 与提示不写“用 swarm”，brief 让 worker 一次贴齐，用量报告分 Gemini、Claude 写 swarm 的调用数）、“定谁能开，另由各项目设每批上限”与“不限谁开，只设上限”：负责人以“其他”作答（依据 5）。
- 只把模型名写在 `/swarm` 提示或给协调者的消息中（OD-D465 的“现在写 ADR，只写已测的写法”）：负责人选先小测，S4a 认，所以取照表定；提示中写模型名作为负责人指定时的一路保留（决策 1 第 3 项）。
- 决策 5 第 2 项的另一种读法“轻档的检索仍可用 `flash` 子代理”（kalyx 的答复把它收窄为会话未开 swarm 时的纯只读检索）：OD-D473 第 3 项原文是“派代理时用 swarm”，不分档位；`flash` 固定是 Hydrogen (High)，就是对照表的轻档，但它所跑的模型没法用 `status` 核对。本 ADR 不取；批准题列为选项，两项各写代价（依据 16）。
- krepi 的答复建议把 DD-310 的范围从“`/swarm` 协调会话”扩到“经 `agentapi` 开的会话”：单开的会话已由决策 5 第 3 项 (ii) 管（开的一方写明模型、开出后核对），DD-310 仍只管 `/swarm` 协调会话自己的模型，krepi 的做法作 (ii) 的先例写进 DD-310 一行（依据 15 的 C10）；DD-310 由决策 8 处置。
- 协调者照轻档开（OD-D493 的推荐项：它不作结论，首测中更低的 Hydrogen (Medium) 已分派正常，省额度），或照中档开：负责人选了与所加 worker 的最高档同档（依据 16）。
- 协调会话自己的模型留给下一份 ADR 定（OD-D478 的推荐项）：负责人选了在本 ADR 定（依据 16）。
- OD-D462、OD-D463、OD-D464、OD-D466、OD-D467 没有取的各项：见依据 1–4 与各题面。

## 未改变的事项

- ADR-0084 的其余决策：决策 1、3–24 的正文不改；决策 10（模型名只在对照表）；决策 12 第 1 项（另一家怎样取在对照表，OD-D464）；决策 24（正文只管负责人另开的会话；决策 5 第 3 项 (ii) 的单开会话照它的写明与记录办）。
- ADR-0084 决策 12 第 1 项“换家要另开会话”此后的读法：Claude Code 一侧，决策 5 第 3 项的 (i)–(iii) 都算另开，(ii)、(iii) 不必由负责人开（(iii) 中承担视角的是协调者所加的 worker）；Antigravity 一侧换家不必另开会话，与被审工作的作者不同家的 swarm worker 即可，它不是决策 24 的另开会话（决策 2 第 4 项；读法，负责人 OD-D477 确认；征询 kyto 4，依据 15）。
- ADR-0085 与 ADR-0054 决策 11。
- Claude Code 一侧的派法（决策 5 第 3 项的三种做法都属这一侧）；各项目的评审分级、审查的人数、轮数与视角数。
- 在 Antigravity 中运行、自己开 swarm 的会话，协调者就是会话本身，跑的是该会话自己的模型（照开它的那一条或各项目的开法），决策 8 不管。
- koine 0.3 同时运行的代理至多 6 个（OD-D183，只管 koine 0.3）不改；决策 2 认 worker 是派出的代理，所以 koine 会话开的 swarm worker 计入其中（规则推出：决策 2）。各账号的并发上限不在本 ADR 之内。
- 模板、检查脚本与测试；`tools/skills/README.md` 只在“写法”一条加例外的指向（决策 5）；项目组工件目录中的对照表、转发层与生成脚本（不在仓库中）。

## 后果与取舍

- 收益：
  - Antigravity 一侧派代理也能逐个定模型与等级，强、中、轻三档都可由 worker 承担，级 2 的另一家也可由与被审工作的作者不同家的 worker（如作者为 Gemini 时的 Claude worker）承担，不必负责人另开会话（背景 3）。
  - skill 写明“用 swarm”，会话照 skill 就会开 swarm（S4c），负责人不必每次输入 `/swarm` 与模型名。
- 代价：
  - kalyx、kosmo 等 Antigravity 会话凡派代理都会开 swarm，协调者的唤醒调用随之增加，额度用量明显上升（OD-D473 所选项的说明）；不设上限，超支要事后才知道，一个项目可能用尽某一家的额度，影响别的项目级 2 的另一家视角（OD-D474 题面各项的代价）。做法建议（不作规则）：完工的 worker 及时回收，可省协调者被贴板唤醒的额度（kosmo 的答复，依据 15）。
  - 与 swarm 工具说明“不要自行开”的本意相反（OD-D474 题面第 3 项的代价）：工具一侧的说明对平常的派代理指向 `invoke_subagent`（依据 12 后半句），与决策 5 相反；会话照 skill 开 swarm 属工具许的“读到的 skill 明确要求调用”一类（S4c），会话只凭自己判断开则在三种之外，工具一侧可能不照做；skill 中的一句超出“只写步骤与链接”。
  - Antigravity 的 worker 没有 Skill 工具，跟踪约定“工作流与子代理也调用 skill”一条写的“用 Skill 工具调用”对它怎样做未定（DD-312）；经 `agentapi` 开、没有 workspace 的会话读的是 koine 主 checkout 工作区中的 skill，不是 `skills-live`（DD-311）；交接时开着的 swarm 怎样处理，`koine-handoff` 交出一节没有列（DD-313）。
  - 独立的视角不放进同一个 swarm（决策 2 第 5 项），所以一批要几个互相独立的 Antigravity 视角时，要开几个 swarm（协调者的调用随之增加），或照决策 2 第 5 项写 brief、各自把报告写成文件。
  - S4a、S4c 各只有 1 次，提示都点名了 skill；转发层的触发、worker 再加 worker 与额度用完都没有测，靠收结果时的 `status` 核对兜底。
  - 经 `agentapi` 开的协调者照所加 worker 的最高档开（决策 8）：派强档 worker 时协调者也在强档，它每被 worker 贴板唤醒一次约 2 次调用，Gemini 额度用得比照轻档多（OD-D493 的代价，负责人选了最保守的一项）；换来的是协调者不低于它所派的任何一档。

## 复核条件

- App 更新后，swarm 工具说明的调用条件、内建 skill 的“Model choice”或额度两段改了，或 `add` 的 `model` 参数改名、取消：重测，复核决策 1、3、4、5。
- worker 的调用出现所派以外的模型，同一项目一个阶段内两次：复核决策 1、2。
- 额度用完时协调者或 worker 不顾提示换了模型：复核决策 3。
- OD-D474 不设上限的观察项：某一家的额度因 swarm 在重置之前提前用尽，或因此某个项目的级 2 审查找不到另一家：复核决策 4，看要不要设上限（同 ADR-0054 的复核条件）。
- Antigravity 会话照四个 skill 派代理而没有开 swarm（转发层只把会话转去读源文件，S4c 测到的触发写法是 skill 明确写“用 swarm”，转发层能否同样触发没有测），或开了 swarm 而协调者不照表定模型、落在自己的模型上（`status` 核对发现）：复核决策 5，看要不要改转发层的写法，或在 brief 与 `/swarm` 提示中写模型名。
- 经 `agentapi` 开的协调会话开出后所跑的模型与 `--model` 所写不符（`planModel` 核对发现），或照最高档开协调者使某一家的额度提前用尽：复核决策 8。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

- 本 ADR 随一个 koine PR 合入，同一 PR 改：跟踪约定的一条（决策 7）；`tools/skills/` 中 `koine-line`、`koine-record`、`koine-review`、`koine-impl-pr` 四个 `SKILL.md` 的一句与 `tools/skills/README.md`“写法”的一条（决策 5）；ADR-0084 页首“后续变更”的注记；0.3 状态页“已决定”加 OD-D462–OD-D467、OD-D473、OD-D474、OD-D477、OD-D478、OD-D493、OD-D494，发现登记加 DD-311–DD-313，DD-310 由决策 8 处置、记在“已处置”。它不属于任何任务，不计入任务预算（读法表 koine 一列 TS-03）。
- 实际次序：复核 1 名（强档，未参与编写）在征询之前做了，报告 `art:swarm-adr/review/review-report.md`（`d27a73c5f0d29ca42a7a11033c92294f422bb991a1d14270ac01fff3e2919e3c`），本 PR 照它修正；之后开 koine#1161，征询 krepi、kalyx、kosmo、kyto、krino 五个项目会话（台账未切换，只在消息与记录中征询；koine 交付计划“共享页面的改动”一条自 koine#1154 起列了 krino），五方都在期限之前答复，写进依据 15；照答复改了正文（依据 15 的处置表），修正之前把 main 合进分支、不变基；对改动部分派核对 1 名；负责人批准（OD-D477）在核对之后；负责人同时定协调会话的模型在本 ADR 定（OD-D478）、照哪一档（OD-D493），改动部分（决策 8 及各处跟改）另派核对 1 名（核对 2，照改在 koine@`6393a515`），之后再问负责人批准（OD-D494，选推荐项），合并之前告知（依据 16；不属任务的 ADR 每次另问，见 0.3 状态页 DD-300）。
- 负责人在 OD-D477 选了“一律经 swarm”，另一种读法（轻档的检索可用 `flash` 子代理）不用；原先写的改法（改跟踪约定那一条、四个 skill 的一句与对照表第 8 版稿，征询 kyto 3，依据 15）因此不做。
- 合并之后：合并的会话照 `tools/skills/README.md` 的“更新”一节快进 `skills-live` 并核对两个树 ID；四个 skill 的说明行不变，转发层不用重新生成；项目会话同时照决策 6 换上对照表第 8 版并记改动表；同一份告知发给五个项目：自合并起，在 Antigravity 中运行的会话派代理照决策 1–5，Claude Code 会话取 Antigravity 的另一家视角照决策 5 第 3、4 项，经 `agentapi` 开 `/swarm` 协调会话照决策 8；已开的 swarm 与已派出的代理不追改。

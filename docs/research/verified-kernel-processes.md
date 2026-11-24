---
kind: research
date: 2026-11-03
projects: [krepi]
---

# 已验证内核与证明工程的开发流程调研

研究日期：2026-11-03（America/Los_Angeles）。状态：背景研究。采纳的规则以 [ADR-0018](../decisions/0018-krepi-0.1-plan-change.md)、[0.1 阶段计划](../../plans/krepi-0.1.md)、[证明驱动开发规范](../governance/proof-development.md) 与 [内核形式化验证契约](../architecture/kernel-formal-verification.md) 为准；本页不给任何任务增加交付物或判据（TS-01）。

## 范围与方法

- 五个专题各有一份经引用核对的调研报告：seL4 生态；Rust 与 Verus 内核；其他已验证的内核与 hypervisor；Lean 4 与 Charon/Aeneas 管线；证明工程。只用核对结果为 VERIFIED 或 CORRECTED 的来源，数字按核对后的版本；被判为无依据的说法不用。
- krepi 的现状按 casxi-build main@a63d88b 判断。
- 方括号内是来源键，见 [参考文献](#参考文献)；标“推断”的是本页的分析。

## 主要结论

1. **不变量是成本大头**：seL4 第一层精化用了 8 人年，其中 80% 花在不变量上 [seL4-TOCS14]；过早开始代码级证明会抵消设计验证的收益 [seL4-ICSE12]。
2. **为可验证而设计比工具选择影响更大**：同用 Verus 写页表，递归所有权的写法证明与代码之比 13.3:1，平坦权限表约 4.4:1 [Verus24, Atmo25]。
3. **可执行规格加差分测试在证明之前找到更多问题**：Cedar 的证明发现 4 个缺陷，差分随机测试（DRT）与性质测试发现 21 个 [Cedar24]。
4. **规格本身是否正确是主要的剩余风险**：IronSpec 在 6 个已验证系统中找到 10 个规格缺陷 [IronSpec24]。
5. **Lean 版本**：4.32.1（#14484）与 4.32.2（2026-07-28，#14576，PR #14577）各修复一个 kernel soundness 问题，后者即使使用 comparator 也能利用 [Lean-4.32.1, Lean-4.32.2, Lean-PM26]；casxi-cas 固定的 4.31.0 早于两次修复。
6. **AI agent 的护栏须机械执行**：agent 曾修改源码让证明通过、新增公理掩盖缺陷 [MachCSL26]，也会弱化目标 [SymCrypt26]。
7. **变更成本取决于跨越多少不变量**：reply capability 改动不到 5% 的代码，重证用了原证明工作量的 17% [seL4-TOCS14]。
8. **缺陷集中在边界**：溢出、软硬件视图不一致与汇编接合处 [vostd-645, TickTock25, CCA22]；可信基声明因此要分类别、带行数 [seL4-Assume]。

## 各系统的开发流程对照

| 系统 | 规格与开发顺序 | 工具 | 并发 | 可信基与工作量 | 主要教训 |
| --- | --- | --- | --- | --- | --- |
| seL4 | 抽象规格与 Haskell 可执行规格并行，先证两层规格，再证 C [seL4-TOCS14] | Isabelle/HOL | SMP 用大锁，未验证 [seL4-FAQ] | 公开汇编、启动代码与 cache/TLB 假设 [seL4-Assume]；证明 20.5 人年，开发 2.2 人年 | 横切改动代价不成比例 |
| Atmosphere | 抽象状态机，结构与功能证明分开 [Atmo25] | Verus | 大锁、关中断 | 11 项可信项；3.32:1 | 三个版本中两次推倒重写 |
| CertiKOS | 分层精化，部分特性先顺序后并发 [CertiKOS19] | Coq | CPU-local 模型，原子假设 SC | 并发扩展约 2 人年加框架约 1 人年 | 溢出缺陷通过全部测试，验证时才发现 |
| SeKVM 与 VRM | 先改造成小核，再写分层规格 [SeKVM21] | Coq | wDRF 把 SC 证明推广到弱内存 [VRM21] | wDRF 证明 3.8K 行，SC 证明 34.2K 行 | 只证精化发现不了规格不安全 |
| Arm CCA RMM | 在 Fast Model 上协同验证 [CCA22] | Coq | spinlock 在 RM 上验证 | 20.6K 行 Coq | 返回时未清理 caller-saved 寄存器 |
| Komodo | 先写 ARM 模型规格 [Komodo17] | Dafny、Vale | 单核关中断 | 约 2 人年 | Z3 不稳定，重构一周半 |
| Hyperkernel | 状态机规格加声明式横切性质 [Hyperkernel17] | Z3 | 单核关中断 | 8 核约 15 分钟 | 声明式规格发现状态机规格的 3 个缺陷 |
| CortenMM | 证明移植副本 [CortenMM25] | Verus | 锁协议经令牌连接顺序推理 | 5.2:1，约 8 人月 | 移植副本带来一致性缺口 |
| SymCrypt | 规格独立、可执行，用 KAT 测试 [SymCrypt26] | Charon、Aeneas、Lean 4 | 不涉及 | 可信基含工具链与 `native_decide`；手写 Lean 约 12.4:1 | 每个新算法 agent 约 1 周加数天人工审查 |
| Cedar | 先写可执行 Lean 模型并证性质，DRT 检查 Rust [Cedar24] | Lean | 不涉及 | 证明检查加模型编译 185 秒 [Cedar-Blog24] | 终止性证明找到 DRT 漏掉的缺陷 |
| pKVM | 事后写可执行规格作测试 oracle [pKVM25] | 运行时比对 | 按锁记录抽象 | 规格约 1 人年 | 5 个缺陷中 4 个在写规格时发现 |
| Ironclad 与 IronFleet | 规格先于实现，另一人评审 [Ironclad14] | Dafny | IronFleet 用 reduction 义务约束交错 [IronFleet15] | 4.8:1 与 3.6:1 | 漏过评审的 3 个规格错误全是活性问题 |
| TickTock | 先验证现有代码，证不出时重设计 [TickTock25] | Flux | 单核 MCU | 全工程约 3 分钟 | 7 个缺陷中 6 个破坏隔离 |
| MachCSL | 事后完整证明 xv6 [MachCSL26] | Rocq/Iris、Sail | 细粒度锁，TSO | 102 天 | 一个实现 agent 加两个评审 agent 有效 |

工作量参照：语言内验证约 3–5:1 [Atmo25, CortenMM25]；Aeneas 加 Lean 只算证明约 7.5:1 [SymCrypt26]；seL4 超过 20:1 [Heiser16]。没有内核规模的 Aeneas 加 Lean 数据；推断 krepi 要用首批目标校准。

## 采纳的规则与落点

负责人 2026-11-03 决定：综合报告标为“部分”或“缺”的规则全部采纳，标为“已有”的保持。“规格行”“精化行”“契约行”指 [0.1 阶段计划](../../plans/krepi-0.1.md) 的共用模板，“规范”指证明驱动开发规范，“契约”指内核形式化验证契约。

| 规则 | 内容 | 落点 |
| --- | --- | --- |
| A1、A2、A4、A15 | 不变量先于精化；可执行规格与向量重放；声明式性质先审；最简单的预算模型 | 规格行、精化行；规范“规格先行与不变量”；`krepi/0.1/V00/T09` D2；`krepi/0.1/V04/T00` |
| A3 | 差分随机测试，对象表试点 | `krepi/0.1/V02/T02`；0.2「差分随机测试推广决定」 |
| A5 | 内核执行模型交负责人决定 | `krepi/0.1/F01/T01`，F03 实现行开工前生效 |
| A6–A13、E1、E3、E4、D8 | 可证明设计规则、字段类别与线性化点、wDRF 式发布、无内部可变性、`unsafe` 站点字段 | `krepi/0.1/F01/T06`、`krepi/0.1/F01/T00`；契约行；契约“可证明设计规则”；`krepi/0.1/V00/T09` D1、D4 |
| A14、D4、D5 | 顺序证明的环境前提；启动与 root 初始化不在范围内；DMA 与固件前提 | `krepi/0.1/V00/T04` D4；`krepi/0.1/F04/T10` D6 |
| B1、B9、D6、D9 | 已有，保持 | 触发检查第 3 行；`krepi/0.1/V00/T05`；`krepi/0.1/V00/T04` D4；0.3「证明：二进制对应与发布声明」 |
| B2、B3、B4 | 预检只跳过 SCOPED 运行；脆性遥测；module system | `krepi/0.1/V00/T05` D2；`krepi/0.1/V00/T00` D4、D6；阈值与完整门跳过在 0.2「证明门的预算、复用与进展登记」 |
| B5、B6、B7 | 金丝雀与升级手册；安全公告与 Lean 升级；校验阶梯 | `krepi/0.1/V00/T09` D5；`krepi/0.1/V00/T00` D1、D4；`krepi/0.1/V00/T05` D1；`krepi/0.1/V00/T04` D6；触发检查第 1、11 行；契约 KFV-03 |
| B8 | 不变量影响与根本性决定 | [提案模板](../../templates/feature-proposal.md)；`krepi/0.1/F01/T01`；`krepi/0.1/F03/T11` |
| B10 | 托管 runner 上实测单个目标 | `krepi/0.1/V00/T07` D6；精化行 D1 |
| C1、C2、C3、C7 | 存活变异分类；一正一反的 STP；人工规格变异；审查清单含活性与终止 | 规格行、精化行；`krepi/0.1/V00/T09` D3；[规格审查模板](../../templates/krepi-spec-review.md)；0.2「证明：规格测试与变异工具」 |
| C4、D1、D2、D3、D7 | 可信模型差分；分类带行数的可信基；MMU/TLB/cache 假设；异常与上下文义务逐条 OPEN；工具链风险 | `krepi/0.1/V00/T10`；`krepi/0.1/V00/T04` D3；`krepi/0.1/F02/T04` D2 |
| C5、C8 | ABI 模糊、寄存器清理、指针负向注入；启动时不变量检查 | `krepi/0.1/F04/T10` |
| C6、E5、E6、E7 | 主机有界交错检查；SMP 保证阶梯；锁原语弱内存检查；并发方案先写设计文档 | 0.2「共享结构的主机有界交错检查」「证明：SMP 原语与并发后端」 |
| E2 | 令牌模型 | 规格行 D1；契约“SMP 的证明与实施交接” |
| F1、F2、F3 | 校准；重设计余量；审查时间单列 | `krepi/0.1/V02/T03`；`krepi/0.1/F03/T11`；V 行预算列 |
| G1–G5 | 证明 PR 限权；分工；检查点；硬门与 AI 标签；作者分离 | `krepi/0.1/V00/T00` D4；`krepi/0.1/V00/T05` D1；`krepi/0.1/V00/T09` D6；规范“规格审查”“AI agent 参与证明” |
| G6、G7 | LLM 能力只作参照；HIL 维护人 | 规划说明：[krepi 交付计划](../../plans/krepi.md)；状态页 `krepi/0.1/F00/T04` 注记 |

## 改动后采纳与未照搬的做法

**改动后采纳**
- **B6**：报告建议与 casxi-cas 一起升级；负责人决定 krepi 单独升级到 Lean 4.32.2 或更新版本并换用匹配的 Aeneas 提交，记为对 DR40 的偏离（ADR-0018），恢复时点待 OD-K10。
- **A3**：报告建议语料在每个 PR 运行；0.1 只在对象表试点，推广在 0.2 决定。
- **F1**：校准用 FDT 与页表、对象表两组记录（`krepi/0.1/V02/T03`），capability、IPC 与等待的规格行在复核之后开工。
- **D4**：root 是 EL0 代码，不是 OPEN 义务；初始化证明的方法比较在 0.3。0.1 的 OPEN 一律由 0.2 的条目承接。

**未照搬**
1. Haskell 原型加手写 C 的双实现 [seL4-TOCS14]：可执行 Lean 规格承担原型的作用，提取保持同源。
2. 从代码生成顶层规格：生成的规格包括 bug [Spoq23]。
3. 裸指针加线性权限的布局与把大锁当终点：Aeneas 不支持裸指针 [Aeneas-README]。
4. 整体照搬有限接口 [Hyperkernel17]：只取有界工作加续作。
5. 0.2 直接做细粒度并发证明，约需 2–3 人年 [CertiKOS19]；早期投入二进制验证 [Summit25-Bin]。
6. 信任 `native_decide` [SymCrypt26]，或只依赖 comparator [Lean-4.32.2]。
7. 把 seL4 的 AArch64 验证配置当现成参照：其内核运行在 EL2 [seL4-VC]。
8. 现在准备认证工件 [ENISA25]；生成代码入库 [SymCrypt-README]。

## 风险与未决问题

1. **工具链可得性**：找不到与 Lean 4.32.2 或更新版本匹配的 Aeneas 提交，或 Aeneas 补丁无法移植时，`krepi/0.1/V00/T00` 在 D1 停止，整条 V 线随之停住。
2. **提取工具**：Charon 自称 beta，只有一名全职工程师 [Charon-Manual]；ICFP 2024 证明的缺陷只有一个来源 [Verimag26]；部分控制流与 `&mut` 泛型实例化不受支持 [Aeneas-README]。
3. **工作量与 runner**：没有内核规模的数据，以 `krepi/0.1/V02/T03` 的实测为准；门的时间、内存与磁盘待 `krepi/0.1/V00/T07` 实测；预算转借可能遇到 MCS 那类终止性不变量 [Summit24-Status]。
4. **并发与系统语义**：Aeneas 不支持并发与内部可变性 [Aeneas-README, Aeneas22]；Iris-Lean 没有连接 Rust [IrisLean26]；Sail 到 Lean 的 Arm v9 模型只是计划 [Sail-Lean25]。
5. **AI 相关**：多个 AI 审查者之间的失效相关性没有数据；AI 辅助的工作触发过一次 Lean kernel 漏洞 [Lean-PM26]。

## 参考文献

只列本页与综合报告引用、核对结果为 VERIFIED 或 CORRECTED 的来源。

### seL4 及其生态

- [seL4-CACM10] "seL4: Formal Verification of an Operating-System Kernel", CACM 53(6), 2010. https://www.read.seas.harvard.edu/~kohler/class/cs260r-s17/klein10sel4.pdf
- [seL4-TOCS14] "Comprehensive Formal Verification of an OS Microkernel", ACM TOCS 32(1), 2014. https://trustworthy.systems/publications/nicta_full_text/7371.pdf
- [seL4-ICSE12] "Large-Scale Formal Verification in Practice: A Process Perspective", ICSE 2012. https://trustworthy.systems/publications/nicta_full_text/5396.pdf
- [seL4-ESEM14] "Productivity for Proof Engineering", ESEM 2014. https://www.trustworthy.systems/publications/nictaabstracts/Staples_JAMKK_14.abstract
- [seL4-ICSE15] "Empirical Study Towards a Leading Indicator for Cost of Formal Software Verification", ICSE 2015. https://trustworthy.systems/publications/nictaabstracts/Matichuk_MAJKS_15.abstract
- [Heiser16] "Verified software can (and will) be cheaper than buggy stuff", 2016-06-16. https://microkerneldude.org/2016/06/16/verified-software-can-and-will-be-cheaper-than-buggy-stuff/
- [Heiser20] "seL4 Design Principles", 2020-03-11. https://microkerneldude.org/2020/03/11/sel4-design-principles/
- [seL4-VC] seL4 Verified Configurations. https://docs.sel4.systems/projects/sel4/verified-configurations.html
- [seL4-Assume] "What the Proofs Assume". https://sel4.systems/Verification/assumptions.html
- [seL4-FAQ] seL4 FAQ. https://sel4.systems/About/FAQ.html
- [seL4-PR] seL4 Pull Requests guide. https://sel4.systems/Contribute/pull-requests.html
- [seL4-Roadmap] seL4 Roadmap. https://sel4.systems/roadmap.html
- [PC-News26] Proofcraft News 2026. https://proofcraft.systems/news-2026/
- [Summit24-Status] "seL4 verification: status and plans", seL4 Summit 2024. https://sel4.systems/Summit/2024/slides/sel4-verification.pdf
- [Summit24-MK] "seL4 Multikernel Roadmap and Concurrency Verification", seL4 Summit 2024. https://sel4.systems/Summit/2024/slides/multikernel-roadmap.pdf
- [Summit25-700] "The Next 700 Verified seL4 Platforms", seL4 Summit 2025. https://sel4.systems/Summit/2025/slides/next-700.pdf
- [Summit25-Bin] "A Deep Dive into seL4's Binary Verification Story", seL4 Summit 2025. https://sel4.systems/Summit/2025/slides/binary-verification.pdf
- [Summit22-CI] "The seL4 GitHub Test Suite", seL4 Summit 2022. https://www.sel4.systems/Summit/2022/slides/d3_03_The_seL4_GitHub_test_suite_Gerwin_Klein.pdf
- [Summit22-What] "What's verified, what's not, and what does it mean", seL4 Summit 2022. https://sel4.systems/Foundation/Summit/2022/slides/d3_02_Overview_what's_verified,_what's_not,_and_what_does_it_mean_June_Andronick.pdf
- [Summit26-TS] "Trustworthy Systems R&D Update", seL4 Summit 2026. https://sel4.systems/Summit/2026/slides/trustworthy-systems.pdf
- [Summit26-EN] "Formal Verification now-ish in European Cyber Resiliency standard for OS", seL4 Summit 2026. https://sel4.systems/Summit/2026/slides/formal-verification.pdf
- [Summit26-Cert] "From Formal Proof to Certification Evidence: The Role of Assurance Arguments", seL4 Summit 2026. https://sel4.systems/Summit/2026/slides/from-formal.pdf
- [l4v] seL4/l4v README 与 docs. https://github.com/seL4/l4v
- [l4v-Run] l4v `proof-deploy.yml` 运行 41608033295（2026-11-03）. https://github.com/seL4/l4v/actions/runs/41608033295
- [seL4-CI] seL4 workflows 与 ci-actions. https://github.com/seL4/seL4/tree/master/.github/workflows
- [APSys15] "For a Microkernel, a Big Lock Is Fine", APSys 2015. https://trustworthy.systems/publications/nictaabstracts/Peters_DEH_15.abstract
- [MCS18] "Scheduling-Context Capabilities", EuroSys 2018. https://trustworthy.systems/publications/abstracts/Lyons_MAH_18.abstract
- [capDL13] "Formally Verified System Initialisation", ICFEM 2013. https://trustworthy.systems/publications/nictaabstracts/Boyton_ABFGGKLS_13.abstract
- [OSDI26-NS] "Neuro-Symbolic Proof Generation for Scaling Systems Software Verification", OSDI 2026. https://www.usenix.org/system/files/osdi26-he-baoding.pdf
- [AutoReal26] "Towards Real-World Industrial-Scale Verification: LLM-Driven Theorem Proving on seL4", arXiv 2602.08384. https://arxiv.org/abs/2602.08384

### Rust 与 Verus 内核

- [Atmo25] "Atmosphere: Practical Verified Kernels with Rust and Verus", SOSP 2025. https://mars-research.github.io/doc/2025-sosp-atmo.pdf
- [Verus24] "Verus: A Practical Foundation for Systems Verification", SOSP 2024. https://par.nsf.gov/servlets/purl/10630619
- [Verus-rlimit] Verus guide（rlimit）. https://verus-lang.github.io/verus/guide/reference-attributes.html
- [CortenMM25] "CortenMM: Efficient Memory Management with Strong Correctness Guarantees", SOSP 2025. https://zhou-diyu.github.io/files/cortenmm-sosp25.pdf
- [Asterinas-Blog25] Asterinas blog, "Towards Practical Formal Verification for a General-Purpose OS in Rust", 2025-02-13. https://asterinas.github.io/2025/02/13/towards-practical-formal-verification-for-a-general-purpose-os-in-rust.html
- [Asterinas25] "Asterinas: A Linux ABI-Compatible, Rust-Based Framekernel OS with a Small and Sound TCB", USENIX ATC 2025. https://arxiv.org/html/2506.03876v1
- [vostd] asterinas/vostd README. https://github.com/asterinas/vostd
- [vostd-645] vostd issue #645. https://github.com/asterinas/vostd/issues/645
- [KVerus26] "KVerus: Scalable and Resilient Formal Verification Proof Generation for Rust Code", arXiv 2605.03822v2. https://arxiv.org/html/2605.03822v2
- [VeriSMo24] "VeriSMo: A Verified Security Module for Confidential VMs", OSDI 2024. https://www.usenix.org/system/files/osdi24-zhou.pdf
- [Hyperkernel17] "Hyperkernel: Push-Button Verification of an OS Kernel", SOSP 2017. https://6826.csail.mit.edu/2019/papers/hyperkernel.pdf
- [Serval19] "Scaling symbolic evaluation for automated verification of systems code with Serval", SOSP 2019. https://6826.csail.mit.edu/2020/papers/serval.pdf
- [TickTock25] "TickTock: Verified Isolation in a Production Embedded OS", SOSP 2025. https://cseweb.ucsd.edu/~dstefan/pubs/rindisbacher:2025:ticktock.pdf
- [Tock25] "Tock: From Research to Securing 10 Million Computers", SOSP 2025. https://www.cs.virginia.edu/~bjc8c/papers/schuermann25tock.pdf
- [Theseus24] "Combining Type Checking and Formal Verification for Lightweight OS Correctness", arXiv 2501.00248. https://arxiv.org/pdf/2501.00248
- [LNSym] leanprover/LNSym. https://github.com/leanprover/LNSym

### 其他已验证内核与 hypervisor

- [CertiKOS19] "Building Certified Concurrent OS Kernels", CACM 62(10), 2019. https://www.cs.columbia.edu/~rgu/publications/cacm19-gu.pdf
- [SeKVM21] "A Secure and Formally Verified Linux KVM Hypervisor", IEEE S&P 2021. https://www.cs.columbia.edu/~nieh/pubs/ieeesp2021_kvm.pdf
- [VRM21] "Formal Verification of a Multiprocessor Hypervisor on Arm Relaxed Memory Hardware", SOSP 2021. https://www.cs.columbia.edu/~nieh/pubs/sosp2021_vrm.pdf
- [CCA22] "Design and Verification of the Arm Confidential Compute Architecture", OSDI 2022. https://www.cs.columbia.edu/~nieh/pubs/osdi2022_cca.pdf
- [Spoq23] "Spoq: Scaling Machine-Checkable Systems Verification in Coq", OSDI 2023. https://www.cs.columbia.edu/~rgu/publications/osdi23-li.pdf
- [Spoq2-26] "Highly Automated Verification of Security Properties for Unmodified System Software", ASPLOS 2026. http://www.cs.columbia.edu/~nieh/pubs/asplos2026_spoq2.pdf
- [Komodo17] "Komodo: Using verification to disentangle secure-enclave hardware from software", SOSP 2017. https://css.csail.mit.edu/6.858/2020/readings/komodo.pdf
- [Ironclad14] "Ironclad Apps: End-to-End Security via Automated Full-System Verification", OSDI 2014. https://www.andrew.cmu.edu/user/bparno/papers/ironclad.pdf
- [IronFleet15] "IronFleet: Proving Practical Distributed Systems Correct", SOSP 2015. https://6826.csail.mit.edu/2019/papers/ironfleet.pdf
- [Muen13] "Muen – An x86/64 Separation Kernel for High Assurance", 2013. https://muen.sk/muen-report.pdf
- [ProvenCore15] "ProvenCore: Towards a Verified Isolation Micro-Kernel", MILS Workshop 2015. https://zenodo.org/records/47990
- [pKVM25] "Ghost in the Android Shell: Pragmatic Test-oracle Specification of a Production Hypervisor", SOSP 2025. https://www.cl.cam.ac.uk/~pes20/Stuff/exec-spec-paper.pdf
- [Islaris22] "Islaris: Verification of Machine Code Against Authoritative ISA Semantics", PLDI 2022. https://www.cl.cam.ac.uk/~jp622/islaris.pdf
- [RelaxedVM22] "Relaxed virtual memory in Armv8-A", ESOP 2022. https://www.cl.cam.ac.uk/~pes20/RelaxedVM-Arm/2203.00642.pdf
- [Syeda20] "Formal Reasoning Under Cached Address Translation", JAR 64, 2020. https://trustworthy.systems/publications/full_text/Syeda_Klein_20.pdf
- [VSync21] "VSync: Push-Button Verification and Optimization for Synchronization Primitives on Weak Memory Models", ASPLOS 2021. https://people.mpi-sws.org/~viktor/papers/asplos2021-vsync.pdf
- [MachCSL26] "Extending concurrent separation logic to the hardware level to verify the xv6 OS kernel on RISC-V with AI agents", arXiv 2609.04043v3. https://arxiv.org/pdf/2609.04043
- [HyperEnclave24] "Verifying Rust Implementation of Page Tables in a Software Enclave Hypervisor", ASPLOS 2024. https://www.cs.columbia.edu/~rgu/publications/asplos24-dai.pdf
- [ENISA25] "Formal methods: transition from CC v3.1 to CC:2022", 2025-12-16. https://certification.enisa.europa.eu/publications/formal-methods-transition-cc-v31-cc2022_pt

### Lean 4 与 Charon/Aeneas 管线

- [Aeneas22] "Aeneas: Rust Verification by Functional Translation", ICFP 2022. https://arxiv.org/abs/2206.07185
- [Aeneas24] "Sound Borrow-Checking for Rust via Symbolic Semantics", ICFP 2024. https://arxiv.org/abs/2404.02680
- [Verimag26] "Formal Verification of Borrow-Checking by Local Commutation Diagrams", Verimag seminar, 2026-01-19. https://www-verimag.imag.fr/Details-sur-le-seminaire.html?sem_id=983
- [Aeneas-README] AeneasVerif/aeneas README. https://github.com/AeneasVerif/aeneas
- [Charon-Limits] Charon docs/limitations.md. https://github.com/AeneasVerif/charon/blob/main/docs/limitations.md
- [Charon-Manual] The Charon Manual. https://aeneasverif.github.io/charon/manual/
- [SymCrypt26] "Scaling Verification of Cryptographic Software with Aeneas, Rust, and Lean", arXiv 2609.15648. https://arxiv.org/html/2609.15648
- [SymCrypt-README] microsoft/SymCrypt README-VERIFIEDCRYPTO.md（feature/verifiedcrypto）. https://github.com/microsoft/SymCrypt/blob/feature/verifiedcrypto/README-VERIFIEDCRYPTO.md
- [Cedar24] "How We Built Cedar: A Verification-Guided Approach", FSE 2024 Companion. https://arxiv.org/html/2407.01688v1
- [Cedar-Blog24] "Lean Into Verified Software Development", AWS Open Source Blog, 2024-04-08. https://aws.amazon.com/blogs/opensource/lean-into-verified-software-development/
- [Cedar-UseCase] Lean FRO use case "Cedar". https://lean-lang.org/use-cases/cedar/
- [Cedar-DRT] cedar-policy/cedar-spec 与 cedar-drt README. https://github.com/cedar-policy/cedar-spec
- [RV26] "A Rust-to-Lean Verification Pipeline with AI Provers: An Experience Report", arXiv 2605.30106. https://arxiv.org/html/2605.30106
- [RV-Binder26] "Verifying Linux's Rust Code: From Binder To Lean 4", 2026-08-05. https://runtimeverification.com/blog/verifying-linux-rust-code-from-binder-to-lean4
- [Cryspen26] "The strengths and limits of formal verification", 2026-02-12. https://cryspen.com/post/strengths-and-limitations/
- [Lean-Validate] Lean Language Reference, "Validating a Lean Proof". https://lean-lang.org/doc/reference/latest/ValidatingProofs/
- [Lean-4.32.1] Lean 4.32.1 release notes. https://lean-lang.org/doc/reference/latest/releases/v4.32.1/
- [Lean-4.32.2] Lean 4.32.2 release notes. https://lean-lang.org/doc/reference/latest/releases/v4.32.2/
- [Lean-PM26] "Postmortem for Kernel Soundness Bug #14576", 2026-08-01. https://leodemoura.github.io/blog/2026-8-1-postmortem-for-kernel-soundness-bug-14576/
- [Mathlib-Branches] "The Lean GitHub ecosystem (tags and branches)". https://leanprover-community.github.io/contribute/tags_and_branches.html
- [Creusot26] "Creusot 0.9.0: Launching the Creusot Devlog", 2026-01-19. https://devlog.creusot.rs/2026-01-19
- [IronSpec24] "IronSpec: Increasing the Reliability of Formal Specifications", OSDI 2024. https://www.usenix.org/conference/osdi24/presentation/goldweber
- [MutDafny26] "MutDafny: A Mutation-Based Approach to Assess Dafny Specifications", ICSE 2026. https://arxiv.org/abs/2511.15403
- [IrisLean26] "Iris in Lean", arXiv 2609.24252. https://arxiv.org/abs/2609.24252
- [Sail-Lean25] "Bringing ISA semantics to Lean and Lean-MLIR", 2025-03-13. https://docs.google.com/presentation/d/1MurxuCHCqZOaEUP4WuE42q-OmxTLxCffLubcWS96v0k/htmlpresent

### 证明工程

- [iCoq17] "iCoq: Regression Proof Selection for Large-Scale Verification Projects", ASE 2017. https://par.nsf.gov/servlets/purl/10055461
- [piCoq18] "piCoq", ISSTA 2018. https://users.ece.utexas.edu/~gligoric/papers/abstracts/PalmskogETAL18piCoq.txt
- [Lean-Module] Lean Reference Manual, "Module System / Visibility"（4.24.0）. https://lean-lang.org/doc/reference/4.24.0/The-Module-System/Visibility/
- [Ullrich26] "A deep dive into Lean's processing pipeline", INRIA, 2026-04-24. https://lean-lang.org/presentations/20260424_INRIA/
- [AuthV2-25] "Formally Verified Cloud-Scale Authorization", ICSE 2025. https://cdn.amazon.science/bb/40/22ac44f84f6d8eb625ac9666a00f/formally-verified-cloud-scale-authorization.pdf
- [Mathlib-Flexible] Mathlib flexible linter. https://leanprover-community.github.io/mathlib4_docs/Mathlib/Tactic/Linter/FlexibleLinter.html
- [Mathlib-Heartbeats] Mathlib `#count_heartbeats`. https://leanprover-community.github.io/mathlib4_docs/Mathlib/Util/CountHeartbeats.html
- [Mathlib-TechDebt] Mathlib technical-debt-metrics（leanprover-community/mathlib-ci 的 `scripts/reporting/`）. https://github.com/leanprover-community/mathlib-ci
- [comparator] leanprover/comparator README. https://github.com/leanprover/comparator
- [mCoq19] "Mutation Analysis for Coq", ASE 2019. https://par.nsf.gov/servlets/purl/10141728
- [Fonseca17] "An Empirical Study on the Correctness of Formally Verified Distributed Systems", EuroSys 2017（经 Acolyer 的二手综述核实）. https://blog.acolyer.org/2017/05/29/an-empirical-study-on-the-correctness-of-formally-verified-distributed-systems/
- [ShardStore21] "Using Lightweight Formal Methods to Validate a Key-Value Storage Node in Amazon S3", SOSP 2021. https://jamesbornholt.com/papers/shardstore-sosp21.pdf
- [Kleppmann25] "Prediction: AI will make formal verification go mainstream", 2025-12-08. https://martin.kleppmann.com/2025/12/08/ai-formal-verification.html
- [Vericoding25] Vericoding benchmark, arXiv 2509.22908. https://arxiv.org/abs/2509.22908

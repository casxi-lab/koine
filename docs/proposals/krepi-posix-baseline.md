---
kind: proposal
task: krepi/0.1/F01/T02
batch: 2
criteria: [D2]
status: decided
decided_by: [ADR-0034]
---

# krepi POSIX/GNU/Linux 基线与 OD-K04：选型提案

- **性质**：`krepi/0.1/F01/T02` 批 2 的选型提案，覆盖判据 D2，交负责人决定。每项不超过 3 个候选；标“推荐”的是起草建议，不是决定。负责人决定后由 ADR 记录（D3、D4），规则再写进 krepi 的架构页（D5）。本提案不增加任何任务的交付物或判据（TS-01）。
- **基线**：casxi-build `main@960cc1a`，本文 casxi-build 文件的行号都按这个提交（与 `9a6d9e8` 相同，其间只有 #263 的原位改写）。[开工记录][sr]的行号按 `92a4736`，对照：目标全集第 306 行起下移 1 行，开工记录的 scope:327、:356、:357、:401、:459 即本文的 :328、:357、:358、:402、:460，:284、:288 不变；开工记录的 ST:152（OD-K04）即本文的 [`st:151`][st]，KP:87 即 [`kp:88`][kp]。krepi `main@e88909c`（本批没有用到）；原型树 `legacy/2026-11-03`，即提交 `ec8305c`，下文写作 `legacy@ec8305c`。
- **判据与章节**：D2 → [POSIX 版本与选项组](#posix-版本与选项组d2)、[GNU 扩展范围](#gnu-扩展范围d2)、[AArch64 Linux UAPI 与 glibc 版本](#aarch64-linux-uapi-与-glibc-版本d2)、[shell 与基础工具名单](#shell-与基础工具名单d2)、[上游测试套件](#上游测试套件d2)、[OD-K04](#od-k04d2) 六节，每节一张比较表，候选 3、3、3、3、3、2 个，共 17 个。OD-K04 一节以主机链接面探测的历史记录 [`progress/history/krepi/2026-11-09-f01-t02-batch2.md`][rec]@`337fb42`（`337fb42da04727e01fa268e92ae5b7ff19538e7f`，下称探测记录）为比较输入，不复述命令。负责人要决定的六项汇总在[决策摘要](#决策摘要)。
- **与比较提案的分工**：进程模型、POSIX 层所在位置、Linux 兼容方式、futex 身份与上调语义在批 1 的[比较提案][pxl]（D1），本提案的候选可以引用它的候选（例如 LX-2：Linux 调用作为同步上调交给进程内的兼容运行时）；两份提案的决策摘要分开编号。
- **写法**：引号内是原文；例外是随附改动表后两栏中的引号（拟写的文字）与引用本文行名的引号；标“推断”的是本文的分析；方括号键见[参考文献](#参考文献)。上游版本、标签与目录在 2026-11-09 按发布页面、`ftp.gnu.org` 目录、`git ls-remote` 与只读的 `gh api` 核对；除探测所列样例与 sysroot 外，没有下载、构建或运行上游源码与测试。PX、GX、UA、SH、UT、OK 是本提案六节的候选编号。
- **审计参照列**：每张比较表最后一列是原型树的审计参照（`legacy@ec8305c docs/runtime-baselines.json`，下称 `rb:行`），共 7 项：`standard` 字段 POSIX.1-2024（Issue 8，`rb:5`），以及 glibc 2.42（`rb:187`）、linux 6.18.55（`rb:255`）、ltp 20250130（`rb:302`）、bash 5.3（`rb:351`）、coreutils 9.7（`rb:390`）、newlib 4.6.0.20260123（`rb:11`）。其余 6 个组件不取（开工记录 :59）。这些只是审计时的参照，不是已选版本。

| 缩写 | 文件 | 缩写 | 文件 |
| --- | --- | --- | --- |
| `plan` | [`plans/krepi-0.1.md`][plan] | `a07` | [`docs/decisions/0007-userspace-standard-libraries.md`][a07] |
| `scope` | [`plans/krepi-target-scope.md`][ts] | `a09` | [`docs/decisions/0009-native-runtime-providers.md`][a09] |
| `kp` | [`plans/krepi.md`][kp] | `h1013` | [`archive/progress/history/system/2026-10-13-glibc-native-configuration.md`][h1013] |
| `st` | [`progress/projects/krepi-0.1.md`][st] | `h1015` | [`archive/progress/history/system/2026-10-15-glibc-linux-layer-decisions.md`][h1015] |
| `sr` | [开工记录][sr] | `pxl` | [`docs/proposals/krepi-process-posix-linux.md`][pxl] |

## 决策摘要

负责人要决定 6 项，每节 1 项。“选其他候选时”一栏只写主要变化。

| # | 决定项 | 候选 | 推荐 | 主要理由 | 选其他候选时 |
| --- | --- | --- | --- | --- | --- |
| 1 | POSIX 版本与选项组 | PX-1 POSIX.1-2024 全部选项；PX-2 POSIX.1-2024，选项取 glibc 2.42 声明支持的；PX-3 POSIX.1-2017，选项规则同 PX-2 | PX-2 | 标准与审计参照一致（`rb:5`）；选项集合有可机械读取的来源（glibc 2.42 的 `bits/posix_opt.h` 与 `posix/unistd.h`）；Issue 8 的 60 个选项中 glibc 声明为 -1 或未声明的 9 个写为缺口，不从目标中删去（[`a07:30`][a07]） | PX-1：这 9 个选项也成为交付目标，要在 glibc 之外另行实现（推断）；PX-3：标准比审计参照旧一版，Issue 8 新增的接口（如 `_Fork`、`dup3`、`pipe2`）不在清单内 |
| 2 | GNU 扩展范围 | GX-1 glibc 2.42 aarch64 abilist 中的全部 GNU 接口；GX-2 同上只取默认版本；GX-3 只取具名使用者需要的部分 | GX-2 | 原生程序只链接默认版本，兼容旧版本的符号对原生没有用（推断）；去掉 POSIX 已含的部分与 2026-10-15 的五个接口（[`h1015:7`][h1015]），Linux 专有的接口不另行去掉，原生层不提供的写为缺口；来源是 glibc 自己的 abilist，`krepi/0.1/F01/T07` D1 可以机械生成 | GX-1：清单多出同名的旧版本（2,769 条记录对 2,568 个名字）；GX-3：清单最小，但其余接口要逐个登记为缺口，名单随使用者变化，且要先改写 `krepi/0.1/F01/T07` D1（计划变更，推断） |
| 3 | AArch64 Linux UAPI 与 glibc 版本 | UA-1 Linux v6.18.55 + glibc 2.42；UA-2 Linux v6.18.62 + glibc 2.44；UA-3 Linux v7.0 + glibc 2.43（Ubuntu 26.04 LTS） | UA-1 | 就是审计参照（`rb:187`、`rb:255`）；glibc 2.42 与第 1、2 项及探测所用的 sysroot 一致；6.18 是 kernel.org 的 longterm 分支 [kernel.org] | UA-2：第 1、2 项的 glibc 版本随之改为 2.44，2.43 起才有 POSIX.1-2024 的特性宏；UA-3：Linux 路径与一个发行版的用户态一致，但 7.0 不是审计参照，也不在 kernel.org 的 longterm 列表中，第 1、2 项要改为 2.43 |
| 4 | shell 与基础工具名单 | SH-1 GNU（bash 5.3 与 coreutils 等 7 个包）；SH-2 BusyBox 1.38.0；SH-3 dash 0.5.13.5 + toybox 0.8.15 | SH-1 | 与审计参照的 bash 5.3、coreutils 系列一致；第 2 项的 GNU 扩展有实际使用者；作业控制与各包的测试套件齐全 | SH-2：一个多调用二进制，体积小，GNU 选项与长选项不全（推断）；SH-3：dash 没有随带的测试套件 |
| 5 | 上游测试套件 | UT-1 LTP 20250130；UT-2 LTP 20260930 加 glibc、bash、coreutils 自带的测试；UT-3 只用组件自带的测试 | UT-2 | LTP 的 open POSIX 测试套件按接口分目录，适合 `krepi/0.1/F01/T07` D2 的匹配；20250130 早于 Linux 6.18 的发布（2025-11-30；推断：新 syscall 的用例较少）；组件自带的测试覆盖 GNU 扩展与工具 | UT-1：与审计参照一致，但用例旧；UT-3：没有按接口组织的 POSIX 一致性用例，匹配率低（推断） |
| 6 | OD-K04（0.2 的线程运行时建在 newlib 上还是直接做静态 glibc） | OK-1 0.2 建在 newlib 上；OK-2 0.2 直接做静态 glibc | OK-1 | R04 不推迟（[`scope:358`][ts]）；探测中 MicroPython 最小移植在 newlib 上只缺 2 个移植层钩子；`krepi/0.1/F05/T00` 不变；glibc 与原生 POSIX 仍集中在 0.4（[`scope:357`][ts]） | OK-2：R04 推迟；探测中三个样例在 Ubuntu 的 Linux glibc 上没有 libc/POSIX 与 pthread 缺口（原生层不提供的五个接口在 Lean 与 CPython 中仍各有 4 个与 6 个引用），但 DR30 的原生原语与 unwinder 要在 0.2 交付；Lean、CPython 首样例不必在 newlib 上补探测所见的 145、238 个 libc/POSIX 名字（Linux 构建下的上界，推断） |

推荐组合是 PX-2、GX-2、UA-1、SH-1、UT-2、OK-1。第 1–3 项相互依赖：PX-2 与 GX-2 的 glibc 版本取第 3 项选定的版本，所以选 UA-2 或 UA-3 时，第 1、2 项的“glibc 2.42”改为 2.44 或 2.43，行数不同，但取法不变。第 5 项的 UT-2 与第 4 项配合：SH-1 时组件测试含 bash 与 coreutils，选 SH-2 或 SH-3 时换成对应的测试目录。第 6 项与其他五项基本独立（只有 OK-2 的 glibc 版本随第 3 项）：基线选型约束 0.4、0.5 的交付，OD-K04 只决定 0.2 的线程运行时建在哪一个 libc 上（开工记录 :174–175）。

## 已定约束与读法

- 候选在开工记录“执行者写定”的已定约束 1–8（[`sr:22–30`][sr]）之内选择。与本提案直接相关的是：完整 POSIX/GNU 扩展与 Linux syscall、二进制兼容都是必需目标（[`a07:22`][a07]）；POSIX 版本与选项组、GNU 扩展清单、首个 AArch64 Linux UAPI/libc 基线与 shell/工具待冻结，“待选的是实现和可验证基线，不是是否交付”（[`a07:28`][a07]）；“未实现接口保留为缺口，不能按单个样例裁减既定目标”（[`a07:30`][a07]）；完整原生层是 glibc 的 Casxi sysdeps 移植，初始 newlib 配置保留有限用途（[`a09:9`][a09]），Linux 兼容保留真实的 Linux ABI 与 GNU 运行库（[`a09:13`][a09]）；原生 glibc 不提供 epoll、eventfd、timerfd、pidfd、mount（[`h1015:7`][h1015]）。
- 2026-10-15 记录的其余四项选择与 2026-10-13 的“初始原生 profile 暂不提供优先级继承互斥”（[`h1013:32`][h1013]）只列为输入，不重新比较（KD-58，开工记录读法第 2 条）。
- 下列各节的“接口索引来源”是 `krepi/0.1/F01/T07` D1 机械生成清单所用的文件或页面（[`plan:246`][plan]），“测试 ID 的命名规则”是其 D2 匹配所用的目录与规则；它们是“D2 候选的写法”，不是 D2 的完成条件（[`sr:55–60`][sr]）。

## POSIX 版本与选项组（D2）

### 三个候选

- **PX-1**：POSIX.1-2024（IEEE Std 1003.1-2024，The Open Group Base Specifications Issue 8），XSI 一致性，Issue 8 `<unistd.h>` 列出的全部选项都是交付目标。
- **PX-2**（推荐）：同一版本与 XSI 一致性；交付目标取 glibc 2.42 `sysdeps/unix/sysv/linux/bits/posix_opt.h` 与 `posix/unistd.h` 中声明为支持的选项（值为正或 0），Issue 8 中其余的选项写为缺口（写明不提供，不删去）。
- **PX-3**：POSIX.1-2017（IEEE Std 1003.1-2017，Issue 7，2018 版），XSI 一致性，选项规则同 PX-2。

### POSIX 版本与选项组的比较

| 方面 | PX-1 | PX-2 | PX-3 | 原型树审计参照 |
| --- | --- | --- | --- | --- |
| 精确版本 | IEEE Std 1003.1-2024，`_POSIX_VERSION` 为 202405L [POSIX-unistd-2024] | 同 PX-1 | IEEE Std 1003.1-2017（Issue 7，2018 版）[POSIX-unistd-2017] | POSIX.1-2024 / Issue 8（`rb:5`） |
| 选项组 | Issue 8 的全部选项，含新增的 `_POSIX_DEVICE_CONTROL`（[DC]）与 Typed Memory Objects、Sporadic Server、Robust Mutex Priority Protection；Trace 选项已在 Issue 8 删去（Austin Group Defect 1330、1595 删除过时接口，`_POSIX_TRACE*` 不再出现在正文中），Monotonic Clock 改为必需（Defect 1346，“shall always be set to the value 202405L”） | Issue 8 `<unistd.h>` 的选项一节有 60 个选项名，另有 8 个编译环境常量（`_POSIX_V7_*`、`_POSIX_V8_*`）。glibc 2.42 的 `posix_opt.h` 声明 56 个名字，其中 8 个为 -1：四个 `_POSIX_TRACE*`（Issue 8 已无此选项），以及 `_POSIX_THREAD_ROBUST_PRIO_PROTECT`、`_POSIX_SPORADIC_SERVER`、`_POSIX_THREAD_SPORADIC_SERVER`、`_POSIX_TYPED_MEMORY_OBJECTS`；`posix/unistd.h` 另声明 `_POSIX2_C_BIND`、`_POSIX2_C_DEV`、`_POSIX2_SW_DEV`、`_POSIX2_LOCALEDEF`、`_XOPEN_UNIX` 与 `_XOPEN_ENH_I18N`。按此 51 个选项是目标，9 个写为缺口：为 -1 的后 4 个，以及两个头文件都未声明的 `_POSIX_DEVICE_CONTROL`、`_POSIX2_FORT_RUN`、`_POSIX2_UPE`、`_XOPEN_CRYPT`、`_XOPEN_UUCP`。缺口中的 `_POSIX2_FORT_RUN`、`_POSIX2_UPE` 与 `_XOPEN_UUCP` 是工具（XCU）的选项，交付随第 4 项的名单与 0.4「终端、shell 与本机工具链」（推断）。编译环境常量不按此规则取：glibc 2.42 只在 `bits/environments.h` 声明 V7 一组（aarch64 上只有 `_POSIX_V7_LP64_OFF64` 为 1）。`_POSIX_MONOTONIC_CLOCK` 在 glibc 中为 0（运行时查询），Issue 8 要求固定为 202405L，原生移植按 Issue 8 声明（推断） | 规则同 PX-2，按 Issue 7 的选项表取：Trace 选项仍在 Issue 7 中（已标为过时），glibc 声明为 -1，写为缺口 | 未写选项组 |
| 接口索引来源（`krepi/0.1/F01/T07` D1） | `https://pubs.opengroup.org/onlinepubs/9799919799/idx/functions.html`（1,243 条）与 XBD `<unistd.h>` 的选项表 | 同 PX-1，加 `glibc-2.42` 的 `sysdeps/unix/sysv/linux/bits/posix_opt.h` 与 `posix/unistd.h`（都与探测所用 Ubuntu 2.42-0ubuntu3.1 的同名头文件逐字节相同） | `https://pubs.opengroup.org/onlinepubs/9699919799/idx/functions.html`（1,191 条）与 Issue 7 的 `<unistd.h>` | `standard_source` 为 Issue 8 的根页面（`rb:6`） |
| 与 glibc 的关系 | glibc 2.42 声明 `_POSIX_VERSION` 200809L、`_XOPEN_VERSION` 700，选项值都写 200809L；没有 Issue 8 的特性宏。2.43 起 `features.h` 才认 `_POSIX_C_SOURCE` 202405L 与 `_XOPEN_SOURCE` 800（`__USE_XOPEN2K24`），2.44 的 `_POSIX_VERSION` 仍是 200809L | 同 PX-1；原生 sysdeps 移植自己的 `posix_opt.h` 按所选选项声明（推断） | glibc 2.42 声明的版本与 Issue 7 一致 | — |
| 2026-10-15 与 2026-10-13 的选择（KD-58，只作输入） | `_POSIX_THREAD_PRIO_INHERIT` 与 `_POSIX_THREAD_ROBUST_PRIO_INHERIT` 在 Issue 8 中可选；2026-10-13 的决定让 `PTHREAD_PRIO_INHERIT` 返回 `ENOTSUP`，与把它们列为目标相冲突，由 KD-58 的负责人决定处理 | glibc 2.42 把这两项声明为 200809L，同一冲突仍在；`_POSIX_PRIORITY_SCHEDULING` 与原生实时调度策略的选择一致 | 同 PX-2 | — |
| 与 ADR-0007 的关系 | 选项都列为目标，没有选项层面的缺口 | 选项范围取一个实现的声明，其余写为缺口，不删去（[`a07:30`][a07]） | 标准旧一版；Issue 8 新增的接口要另作缺口或另立目标 | — |
| 对已排任务的影响 | `krepi/0.1/F01/T07` D1 的行数最多；9 个选项中 6 个的实现落在 0.4「原生 POSIX/GNU」，工具的 3 个落在 0.4「终端、shell 与本机工具链」（推断） | 无判据变化 | `krepi/0.1/F01/T07` 的接口索引换成 Issue 7；探测的分组规则用的是 Issue 8 索引，只作输入，不受影响 | — |

## GNU 扩展范围（D2）

### 三个候选

- **GX-1**：glibc 2.42 aarch64 的 `libc.abilist` 与 `libm.abilist` 中的全部接口，去掉 POSIX 已含的部分与 2026-10-15 的五个接口；Linux 专有的接口不另行去掉，原生层不提供的写为缺口。
- **GX-2**（推荐）：GX-1 中只取默认版本的符号。
- **GX-3**：GX-1 中只取具名使用者需要的部分：bash、coreutils、CPython 与 Lean 运行库；其余登记为缺口。

### GNU 扩展范围的比较

| 方面 | GX-1 | GX-2 | GX-3 | 原型树审计参照 |
| --- | --- | --- | --- | --- |
| 精确版本 | glibc 2.42（标签 `glibc-2.42`，提交 `d2097651cc57834dbfcaa102ddfacae0d86cfb66`） | 同 GX-1 | 同 GX-1，使用者版本另写：bash 5.3、coreutils 9.12、CPython 3.14.8、Lean 4.34.1 | glibc 2.42，提交 `d2097651`（`rb:187`、`:197`） |
| 接口索引来源（`krepi/0.1/F01/T07` D1） | `glibc-2.42` 的 `sysdeps/unix/sysv/linux/aarch64/libc.abilist`（2,769 条，2,568 个名字，基础版本 `GLIBC_2.17` 2,282 条）、`libm.abilist`（1,287 条）；不按 `sysdeps/unix/sysv/linux/Versions` 排除（下一行） | 同 GX-1，每个名字只取最高版本（推断：多出的 201 条是同名的旧版本） | GX-1 的来源与使用者的未定义符号；探测中 CPython 与 Lean 第二层在 newlib 一侧引用、不在 POSIX.1-2024 索引中的名字共 128 个（探测记录与工件中的 `results/undefined/`），其中 26 个是 glibc 头文件的 `__` 写法、25 个是 LFS 的 `*64` 名字，不都是 GNU 扩展 | 未写 GNU 扩展清单 |
| 去掉的部分 | POSIX 已含的部分（第 1 项）；epoll、eventfd、timerfd、pidfd、mount（[`h1015:7`][h1015]）。Linux 专有的接口不另行去掉：`sysdeps/unix/sysv/linux/Versions` 的 libc 一节在公开版本节点下列出 242 个名字，147 个在 aarch64 `libc.abilist` 中，其中 20 个在 POSIX.1-2024 索引中（如 `pread`、`chown`、`timer_create`），27 个属五个接口（推断：`umount*` 与 `fsopen` 等新挂载接口计入 mount），其余 100 个既有 `init_module`、`klogctl`、`personality` 这类 syscall 包装，也有负责人选定由原生层提供的 `sched_setaffinity`、`sched_getaffinity`（[`h1015:7`][h1015]）与 `gettid`、`mremap`、`prlimit`、`sendmmsg` 等；该文件不是 Linux 专有接口的清单（`mount` 不在其中）。原生层不提供的写为缺口（[`a07:30`][a07]），Linux 路径上由 Linux 用户态库提供（[`a09:13`][a09]，推断） | 同 GX-1，另去掉非默认版本 | 同 GX-1，另去掉具名使用者不用的部分 | — |
| 五个接口的实际使用者（探测） | Lean 发布包的 `libuv.a`（Linux 构建）引用 `epoll_create1`、`epoll_ctl`、`epoll_pwait`、`eventfd` 与 `inotify_*`；CPython 的 `posixmodule.o` 引用 `eventfd*` 与 `timerfd_*`。原生层不提供它们，这些使用者在原生路径上要用非 Linux 的代码路径或另行构建（推断） | 同 GX-1 | 同 GX-1；GX-3 的名单会把这些名字列出，它们仍按 2026-10-15 的决定不进原生层 | — |
| 与 ADR-0007 的关系 | 完整 | 完整（只差兼容旧版本的符号，原生程序不链接它们，推断） | 按使用者裁剪，其余必须写为缺口才与 [`a07:30`][a07] 相容 | — |
| 对已排任务的影响 | `krepi/0.1/F01/T07` D1 行数最多 | 无判据变化 | `krepi/0.1/F01/T07` D1 写清单“由选定标准与 glibc 版本的接口索引机械生成”，行数“之后只减不增”（[`plan:246`][plan]）；GX-3 另以使用者的未定义符号为输入，选它要先做计划变更改写该判据（开工记录停止条件第 3 项），新增使用者也要走计划变更（推断） | — |

## AArch64 Linux UAPI 与 glibc 版本（D2）

### 三个候选

- **UA-1**（推荐）：Linux `v6.18.55`（`725bd2f3c81d54edccb66fead01d4c0c222e2231`）的 UAPI 与语义，glibc 2.42（`glibc-2.42`，`d2097651cc57834dbfcaa102ddfacae0d86cfb66`）。即审计参照。
- **UA-2**：Linux `v6.18.62`（`c3f63d70f236bb7685e6d11d1d9b5b351552e600`，核对日 longterm 6.18 的最新版，2026-11-06 发布），glibc 2.44（`glibc-2.44`，`c3a3a9808ad3ab4a3336836833f83288b672ccbf`）。
- **UA-3**：Linux `v7.0`（`028ef9c96e96197026887c0f092424679298aae8`），glibc 2.43（`glibc-2.43`，`f762ccf84f122d1354f103a151cba8bde797d521`），即 Ubuntu 26.04 LTS 的组合（核对日 Launchpad 上为 `linux 7.0.0-43.43`、`glibc 2.43-2ubuntu2.4`）。

### UAPI 与 glibc 版本的比较

| 方面 | UA-1 | UA-2 | UA-3 | 原型树审计参照 |
| --- | --- | --- | --- | --- |
| 精确版本 | 见上；标签在 `git.kernel.org` 的 stable 仓库与 `sourceware.org` 的 glibc 仓库以 `git ls-remote` 核对 | 同左 | 同左 | linux 6.18.55，`725bd2f3`（`rb:255`、`:263`）；glibc 2.42，`d2097651`（`rb:187`） |
| syscall 表来源（`krepi/0.1/F01/T07` D1） | `arch/arm64/tools/syscall_64.tbl`，按 `arch/arm64/kernel/Makefile.syscalls` 取 `common`、`64`、`renameat`、`rlimit`、`memfd_secret` 各 ABI 的行（`v6.18` 计 325 行，推断：按该文件的 ABI 列统计）；`include/uapi/asm-generic/unistd.h` 同在 | 同 UA-1 的两个文件 | 同两个文件（`v7.0` 中都在，ABI 选择相同） | 套件根 `tools/testing/selftests`（`rb:255` 一节） |
| glibc 的 syscall 号来源 | `glibc-2.42` 的 `sysdeps/unix/sysv/linux/aarch64/arch-syscall.h`（323 个 `__NR_`） | `glibc-2.44` 的同一文件 | `glibc-2.43` 的同一文件 | — |
| POSIX.1-2024 特性宏 | glibc 2.42 没有 | glibc 2.44 有 `__USE_XOPEN2K24` | glibc 2.43 有 `__USE_XOPEN2K24` | — |
| 与 D1 推荐的 LX-2 的配合 | 兼容运行时按所选 UAPI 实现 Linux 调用；Linux 矩阵所用的“固定版本的 Linux 用户态库”（[`scope:346`][ts]）取 glibc 2.42，与原生 glibc 同版本，两条路径的头文件差异只来自 sysdeps（推断） | 同 UA-1，版本较新，冻结后到 0.5 之间的差距较小（推断） | Linux 用户态库与一个现行发行版一致，可直接取该发行版的包作 Linux 路径的测试输入（推断） | — |
| 与探测的关系 | 探测的 glibc sysroot 是 2.42（带 Ubuntu 补丁），`linux-libc-dev` 是 6.17，只供编译 | 探测不覆盖 2.44 | 探测不覆盖 2.43 | — |
| 对已排任务的影响 | 无判据变化 | 第 1、2 项的 glibc 版本随之改为 2.44 | 第 1、2 项改为 2.43；`krepi/0.1/F01/T07` 的输入随之改 | — |

## shell 与基础工具名单（D2）

“基础工具”指与 shell 一起交互运行的工具（管道、重定向、环境与作业控制所用），不含设备本机的编译工具链（开工记录读法第 6 条，[`scope:330`][ts]）。

### 三个候选与名单

- **SH-1**（推荐，GNU）：名单为 bash 5.3（加官方补丁至 `bash53-020`）、coreutils 9.12、grep 3.12、sed 4.10、gawk 5.4.1、findutils 4.11.0、diffutils 3.12，`/bin/sh` 由 bash 提供。
- **SH-2**（BusyBox）：名单为 BusyBox 1.38.0 按 `make defconfig` 构建的多调用二进制，shell 为其中的 `ash`，工具为该配置启用的 applet。applet 集合由版本与该配置确定，本提案没有逐个列出：读出它要下载源码包并运行配置（`git.busybox.net` 在核对日不提供只读浏览，GitHub 上的镜像标签止于 `1_36_1`），这不在本提案的核对方式之内（开工记录 :60、停止条件第 4 项）。
- **SH-3**（dash 加 toybox）：名单为 dash 0.5.13.5（`/bin/sh`）与 toybox 0.8.15 按 `make defconfig` 构建的多调用二进制；命令集合同样由版本与配置确定，没有逐个列出。

### shell 与基础工具名单的比较

| 方面 | SH-1 | SH-2 | SH-3 | 原型树审计参照 |
| --- | --- | --- | --- | --- |
| 精确版本与来源 | `ftp.gnu.org/gnu/` 的发布包：`bash-5.3.tar.gz`（2025-07-30）与 `bash-5.3-patches/` 至 `bash53-020`；`coreutils-9.12.tar.xz`（2026-09-14）、`grep-3.12.tar.xz`（2025-04-10）、`sed-4.10.tar.xz`（2026-04-21）、`gawk-5.4.1.tar.xz`（2026-07-09）、`findutils-4.11.0.tar.xz`（2026-07-11）、`diffutils-3.12.tar.xz`（2025-04-08），都是核对日各包的最新版 | `busybox.net/downloads/busybox-1.38.0.tar.bz2`（2026-05-13），核对日的最新版 | dash 标签 `v0.5.13.5`（`git.kernel.org/pub/scm/utils/dash/dash.git`，`037bbdfd330017c368caf6242f977974123239b5`）；`landley.net/toybox/downloads/toybox-0.8.15.tar.gz`（2026-10-06） | bash 5.3，`bash-5.3`，`b8c60bc9`（`rb:351`、`:359`）；coreutils 9.7，`v9.7`，`8e075ff8`（`rb:390`、`:398`） |
| 名单 | 7 个包的全部程序 | 1 个包，applet 集合由 `defconfig` 决定 | 2 个包，toybox 的命令集合由 `defconfig` 决定 | 只列 bash 与 coreutils |
| 作业控制 | bash 的作业控制 | `ash` 的作业控制由配置项决定（推断：`defconfig` 打开） | dash 支持 `set -m` 作业控制（推断） | — |
| GNU 扩展的使用者 | 是第 2 项 GX-3 的具名使用者之一；GNU 选项与长选项齐全 | GNU 选项与长选项不全（推断） | toybox 的选项以 POSIX 与常用 Linux 选项为准（推断） | — |
| 测试套件（`krepi/0.1/F01/T07` D2） | bash `tests/`（`make tests`）、coreutils `tests/`（`make check`）（`rb:351`、`:390` 两节）；grep `tests/`、sed `testsuite/`、gawk `test/`、findutils `tests/` 与 `find/testsuite`、`xargs/testsuite`、diffutils `tests/`（推断，未核对） | `testsuite/`（推断，未核对） | toybox `tests/`（`0.8.15` 中 128 项，`gh api repos/landley/toybox`）；dash 在 `v0.5.13.5` 的顶层没有测试目录 | bash 与 coreutils 的 `tests` |
| 与 0.4「终端、shell 与本机工具链」（[`scope:330`][ts]） | 该条目的“冻结清单选定的 shell 与基础工具”即本名单 | 同 | 同 | — |

## 上游测试套件（D2）

### 三个候选

- **UT-1**：LTP `20250130`（提交 `a7c31dff7edc089a32e990765e12952cc4d7666a`）。即审计参照。
- **UT-2**（推荐）：LTP `20260930`（提交 `2279d708c817db657611a30c427c7d06c4360049`，2026-10-01 发布，核对日的最新版），加第 3 项所选 glibc 的 `make check`、bash 与 coreutils（第 4 项 SH-1 的版本）自带的测试。
- **UT-3**：只用组件自带的测试（glibc、newlib、bash、coreutils 与第 4 项所选工具各自的套件），不用 LTP。

### 上游测试套件的比较

| 方面 | UT-1 | UT-2 | UT-3 | 原型树审计参照 |
| --- | --- | --- | --- | --- |
| 精确版本 | 见上（`gh api repos/linux-test-project/ltp` 核对标签） | 见上；组件的版本随第 3、4 项 | 随第 3、4 项与 OD-K04 | ltp 20250130，`a7c31dff`（`rb:302`、`:311`） |
| 测试 ID 的命名规则（`krepi/0.1/F01/T07` D2） | `runtest/<文件>:<tag>`（`runtest/` 下 68 项，`runtest/syscalls` 有 1,456 条）；`testcases/open_posix_testsuite/conformance/interfaces/<接口>/<n>-<m>.c`（190 个接口目录，另有 1 个 `Makefile`） | LTP 同 UT-1 的两种规则（`runtest/` 下 66 项，接口目录 190 个）；glibc 为 `make check` 的 `tests.sum` 中的 `<子目录>/<测试名>`（推断）；bash 为 `tests/run-<名>`、coreutils 为 `tests/<目录>/<名>.sh`（都是推断） | 只有组件的规则，同 UT-2 的后三种 | 套件根 `runtest` 与 `testcases/open_posix_testsuite`（`rb:302` 一节） |
| 原生 POSIX 的覆盖 | open POSIX 测试套件按接口分目录，可与清单逐行匹配 | 同 UT-1，用例较新 | 没有按接口组织的一致性用例，匹配不到的行标“无上游测试，需自写”（[`plan:246`][plan]）会多（推断） | — |
| Linux 兼容的覆盖 | `runtest/syscalls`；20250130 早于 Linux 6.18（2025-11-30）的发布，较新 syscall 的用例少（推断） | 同，发布晚于 Linux 6.18（推断：覆盖其新增的 syscall） | 不覆盖 Linux syscall | — |
| GNU 扩展与工具的覆盖 | 无 | glibc、bash、coreutils 自带的测试 | 同 UT-2 | — |
| 对已排任务的影响 | 无判据变化 | 无判据变化 | `krepi/0.1/F01/T07` D2 的“无上游测试”行增多，写测试的工作移到 0.4、0.5 的实现条目（推断） | — |

## OD-K04（D2）

OD-K04 问“0.2 的线程运行时继续建在 newlib 上，还是直接做静态 glibc”（[`st:151`][st]）。目标全集写出了两种做法与代价：“0.2 的线程运行时仍建在 newlib 上，换来 R04 与并行作业提前……另一种做法是在 0.2 直接做静态 glibc，代价是 R04 推迟”（[`scope:358`][ts]）。两者并存在 0.4 本来就要做（[`scope:328`][ts] 的“newlib 与 glibc 的并存与选择规则”），所以本节只列两个候选。OD-K04 只决定 0.2，不改 0.1 的范围（开工记录 :174）。

### 两个候选

- **OK-1**（推荐）：0.2「线程化运行时、熵与挂钟」（[`scope:284`][ts]）在 0.1 的初始线程 newlib（`krepi/0.1/F05/T00`）之上加 pthread、锁与每线程状态；glibc 仍在 0.4「glibc 与动态装载」（[`scope:328`][ts]）。
- **OK-2**：0.2 直接交付静态 glibc：原生 sysdeps 的静态部分与 NPTL、静态 TLS；newlib 停在 0.1 的初始线程剖面。

### OD-K04 的比较

探测结果引自探测记录（[`progress/history/krepi/2026-11-09-f01-t02-batch2.md`][rec]@`337fb42`）的结果表与落点。

| 方面 | OK-1 | OK-2 | 原型树审计参照 |
| --- | --- | --- | --- |
| 精确版本 | newlib 4.6.0.20260123（探测中按原型树配方重建，与原型树的产物逐字节相同） | glibc 2.42（`glibc-2.42`，`d2097651cc57834dbfcaa102ddfacae0d86cfb66`）；第 3 项改选时随之改为 2.44 或 2.43 | newlib 4.6.0.20260123（`rb:11`），角色写“Native libc port candidate” |
| R04 是否推迟（[`scope:358`][ts]） | 不推迟 | 推迟 | — |
| 对 `krepi/0.1/F05/T00` 的影响（[`st:151`][st]、[`plan:343`][plan]） | 无：0.1 按 newlib 搬运静态运行时，0.2 在其上扩展 | 0.1 不变（OD-K04 不改 0.1）；0.2 另建 glibc 的 C、C++ 与 Rust sysroot，0.1 的 newlib sysroot 不再扩展（推断） | — |
| 0.4 中 newlib 的去留（[`scope:328`][ts]） | newlib 与 glibc 并存，“newlib 只保留给最小静态剖面并写明停止扩展的条件”照旧 | newlib 只留 0.1 的初始线程剖面，0.4 的选择规则只需写这一剖面（推断） | — |
| DR30（[`scope:184`][ts]、[`scope:460`][ts]） | NPTL 需要的原生原语在 0.2「线程、等待、上调与用户拷贝」交付，glibc 在 0.4 使用它们（现行落点） | glibc 移植的静态部分提前到 0.2，DR30 的头文件替换与 stat、statvfs、rlimit 差异也在 0.2 处理 | — |
| 探测：libc/POSIX 与 pthread 缺口 | newlib 一侧：MicroPython 最小移植 0 与 0（只缺 `_read`、`_write` 两个移植层钩子）；Lean 第二层 145 与 49；CPython 238 与 37。去重后 libc/POSIX 310 个、pthread 56 个；其中 51 个是 glibc 头文件带来的写法，26 个在 newlib 有对应的名字（按名字对照，推断；如 `__ctype_b_loc` 与 `_ctype_` 的 ABI 不同）。CPython 按 Linux 主机配置、Lean 的归档是 Linux 构建，这些计数含只在 Linux 下用到的名字（如五个接口与 `inotify_*`），是上界（推断） | glibc 一侧三个样例都是 0 与 0（凡在 glibc 的 `libc.a`、`libm.a` 中有定义的名字都已解析）；余下的是编译器运行库（outline atomics、binary128 软浮点）与 glibc 自己的 `libc.a` 引用的 `_Unwind_*`。这是 Ubuntu 的 Linux glibc，含五个接口；原生层不提供它们（[`h1015:7`][h1015]），Lean 第二层的 `epoll_create1`、`epoll_ctl`、`epoll_pwait`、`eventfd` 与 CPython 的 `eventfd`、`eventfd_read`、`eventfd_write`、`timerfd_*`（4 个与 6 个）在两种做法下都是缺口。glibc 一侧闭合只说明符号面，`libc.a` 背后是 Linux syscall，原生 sysdeps 移植仍要做（推断） | — |
| 探测：C++、libuv、GMP | Lean 第一层的 C++ 在 glibc 一侧 101 个、newlib 一侧 97 个（多出的 4 个只由 glibc 的 `libc.a` 引用），libuv 65 个、GMP 39 个两侧相同；第二层加发布包的归档后两侧都为 0；libuv 与 GMP 在目标全集没有条目（KD-67、KD-68） | 同 OK-1；另需 0.2 就有 unwinder，因为 glibc 的取消、`backtrace` 与 stdio 清理引用 `_Unwind_*`（探测记录的落点，推断） | — |
| 对 0.2 首样例（[`scope:288`][ts]）的含义 | Lean 与 CPython 的首样例在 newlib 上要补的名字多（libc/POSIX 一行，Linux 构建下的上界），引擎与配置的选择（负责人 ADR）要计入这一代价；MicroPython 类的最小移植几乎不受影响（推断） | 在 Ubuntu 的 Linux glibc 上两种首样例的 libc 一侧都闭合，原生层不提供的五个接口的 4 个与 6 个引用除外（libc/POSIX 一行）；Lean 发布包的 `libuv.a` 是 Linux 构建（epoll、inotify、eventfd），两种做法下原生路径都要另行构建（推断） | — |
| Rust std 用哪一个 libc | newlib，0.2 加 pthread 后端（[`scope:284`][ts] 的“pthread 库与 Rust、C++ 线程后端”） | 0.2 起改用 glibc，`krepi/0.1/F05/T00` 搬运的 Rust target 补丁要在 0.2 改写（推断） | — |
| 对已排任务的影响 | 无判据变化 | 0.1 的任务行不变；目标全集 :284、:328、:357、:358、:402、:460 改写，R04 的时间点后移（护栏 1，ADR PR 的随附改动） | — |

## 对已排任务的影响

推荐组合下没有要改判据的任务行，0.1 不新增内核入口（D4 由 ADR 写明）。逐项：

- `krepi/0.1/F01/T07`（[`plan:246`][plan]）：D1 按第 1–3 项的接口索引来源机械生成清单，D2 按第 5 项的命名规则匹配测试 ID；选 GX-3 时要先做计划变更改写其 D1（GX 一节），选 UT-3 时“无上游测试”的行增多（推断）。
- `krepi/0.1/F05/T00`（[`plan:343`][plan]）：两种 OD-K04 做法下都不变。
- 目标全集 0.2「并行作业，Python 与 Lean 首样例」（[`scope:288`][ts]）：探测只用其旧记录候选作输入，不选引擎与版本；OD-K04 一节写出的代价是该条目负责人 ADR 的输入。
- 需要改写任务行判据的候选：GX-3（`krepi/0.1/F01/T07` D1，推断），选它时按开工记录停止条件第 3 项先做计划变更。OK-2 改变 0.2 的范围，按护栏 1 由 ADR PR 改写目标全集（下一节）。

## ADR 提交随附的改动

比较提案的“目标全集”一表把 :284、:357、:401、:459（即本文的 :284、:358、:402、:460）留给本提案（[`pxl:620`][pxl]），开工记录另把 :327（本文 :328）的 newlib 去留列为视决定而改。下列改动作为负责人随 ADR 批准的随附改动进批 3 的 ADR PR，不是判据。

| 行 | 现行 | 推荐组合下的改法 | 其他候选下 |
| --- | --- | --- | --- |
| [`scope:284`][ts] | 前提栏“OD-K04（建在 newlib 上还是直接做静态 glibc；决定前不实例化）” | 改为“`krepi/0.1/F01/T02` 的 ADR（建在 newlib 上，链接）” | OK-2：内容栏改为静态 glibc（原生 sysdeps 的静态部分、NPTL、静态 TLS）并加 unwinder，前提栏写 ADR 的链接 |
| [`scope:358`][ts] | “这项由负责人决定（OD-K04）” | 删去“另一种做法……R04 推迟”与末句，写“负责人已决定（ADR 链接）” | OK-2：整条改写为“0.2 直接做静态 glibc，R04 推迟”，并写 R04 的新落点 |
| [`scope:402`][ts] | CAP-22 行的待决定栏“OD-K04” | 改为“—” | 同 |
| [`scope:460`][ts] | DR30 行的待决定栏“OD-K04” | 改为“—”，落点不变 | OK-2：落点改为“0.2「线程化运行时、熵与挂钟」（静态 glibc）；0.4「glibc 与动态装载」（rtld 与动态部分）” |
| [`scope:328`][ts] | “newlib 只保留给最小静态剖面并写明停止扩展的条件” | 不改，前提栏加 ADR 的链接 | OK-2：改为“newlib 只保留 0.1 的初始线程剖面” |
| [`scope:357`][ts] | “POSIX、glibc 与动态装载集中在 0.4” | 只核对，一致 | OK-2：改为“静态 glibc 在 0.2，POSIX 语义与动态装载在 0.4” |
| [`scope:330`][ts] | “冻结清单选定的 shell 与基础工具” | 补“（SH-1：bash 5.3 与 GNU 工具，ADR 链接）” | SH-2、SH-3：写对应的名单 |

状态页在 ADR 合并时：“待负责人决定”删去 OD-K04（[`st:151`][st]）与本批登记的五项一行，删除情况写进决策记录；[`st:48`][st]、[`st:82`][st] 的“涉及 OD-K04”随之改写。负责人按停止条件第 7 项推迟某项时，该行保留并改写“决定前的处理”。

## 不在本提案

照抄任务行（[`plan:245`][plan]）：基线冻结清单（`krepi/0.1/F01/T07`）；进程生命周期契约（`krepi/0.1/F04/T08`）；接口实现与测试（目标全集 0.4「原生 POSIX/GNU」、0.5「Linux 兼容」）；网络与 TLS 库选型（目标全集 0.4「网络与 TLS」）；本机工具链选型（目标全集 0.4「终端、shell 与本机工具链」）；Pi 5 上的 syscall 与 RSS 测量（目标全集 0.2「并行作业，Python 与 Lean 首样例」）；在设备上构建 Lake 工程（目标全集 0.4「Lean 与形式化工作台」）。另按开工记录：

- D1 的五项与 AB-5、OM-6（批 1 的比较提案）；
- 0.1 的 newlib 静态运行时（`krepi/0.1/F05/T00`）；线程运行时、pthread 与 TLS 的实现（OD-K04 只决定建在哪一个 libc 上）；
- glibc 原生移植与动态装载，PTY、termios 与 shell 的运行（0.4）；
- 0.2 的 Python 引擎与版本、Lean 版本（[`scope:288`][ts] 的负责人 ADR）；样例在 QEMU、Pi 5 或主机上的运行；
- 组件来源与许可登记，上游测试套件的下载、构建与运行（不做）；
- C++ 与 Go 运行时的提供者（ADR-0009 已决定），桌面框架；
- 2026-10-15 记录的其余四项选择与 2026-10-13 的优先级继承决定的去向（KD-58，负责人）。

## 参考文献

本次打开并核对过原文的来源（核对日期 2026-11-09）：

- [POSIX-unistd-2024] The Open Group Base Specifications Issue 8, IEEE Std 1003.1-2024, `<unistd.h>`（“For implementations conforming to POSIX.1-2024, the value shall be 202405L.”；`_POSIX_DEVICE_CONTROL` [DC]；_POSIX_MONOTONIC_CLOCK：“This symbol shall always be set to the value 202405L.”；变更历史 Issue 7 一节：“The _POSIX_TRACE* constants from the Trace option are marked obsolescent.”；Issue 8 一节：“Austin Group Defects 1330 and 1595 are applied, removing obsolescent interfaces”）。https://pubs.opengroup.org/onlinepubs/9799919799/basedefs/unistd.h.html
- [POSIX-idx-2024] 同上，System Interfaces 索引。https://pubs.opengroup.org/onlinepubs/9799919799/idx/functions.html
- [POSIX-unistd-2017] The Open Group Base Specifications Issue 7, 2018 edition, IEEE Std 1003.1-2017, `<unistd.h>`。https://pubs.opengroup.org/onlinepubs/9699919799/basedefs/unistd.h.html
- [POSIX-idx-2017] 同上，System Interfaces 索引。https://pubs.opengroup.org/onlinepubs/9699919799/idx/functions.html
- [glibc] glibc 源码，标签 `glibc-2.42`、`glibc-2.43`、`glibc-2.44`，经 `sourceware.org/git` 的 `blob_plain` 只读取得：`sysdeps/unix/sysv/linux/aarch64/libc.abilist`、`libm.abilist`、`arch-syscall.h`，`sysdeps/unix/sysv/linux/Versions`、`sysdeps/unix/sysv/linux/bits/posix_opt.h`，`posix/unistd.h`、`include/features.h`；aarch64 的 `bits/environments.h` 取自探测所用的 Ubuntu 2.42-0ubuntu3.1 头文件。https://sourceware.org/git/?p=glibc.git
- [Linux] Linux 内核源码：stable 仓库的标签（`git ls-remote`）；`v6.18` 与 `v7.0` 的 `arch/arm64/tools/syscall_64.tbl`、`arch/arm64/kernel/Makefile.syscalls`、`include/uapi/asm-generic/unistd.h`，经只读的 `gh api repos/torvalds/linux/contents/<路径>?ref=<标签>` 取得。https://git.kernel.org/pub/scm/linux/kernel/git/stable/linux.git
- [kernel.org] kernel.org 的发布列表 `releases.json`（longterm：6.18.62、6.12.116 等；7.0 不在其中）。https://www.kernel.org/releases.json
- [Ubuntu] Launchpad API：`questing`（25.10）的三个 arm64 包的 `binaryFileUrls`，`resolute`（26.04）的 `glibc` 与 `linux` 源码包版本。https://api.launchpad.net/devel/ubuntu
- [GNU] `ftp.gnu.org/gnu/` 的 bash、coreutils、grep、sed、gawk、findutils、diffutils 目录与 `bash/bash-5.3-patches/`。https://ftp.gnu.org/gnu/
- [BusyBox] BusyBox 下载目录；`git.busybox.net/busybox/` 在核对日返回 404，`gh api repos/mirror/busybox/tags` 的最新标签为 `1_36_1`。https://busybox.net/downloads/
- [toybox] toybox 下载目录与 `gh api repos/landley/toybox`（标签 `0.8.15` 的 `tests/`）。https://landley.net/toybox/downloads/
- [dash] dash 仓库，标签 `v0.5.13.5` 的目录。https://git.kernel.org/pub/scm/utils/dash/dash.git
- [LTP] Linux Test Project，`gh api repos/linux-test-project/ltp`（发布、标签 `20250130` 与 `20260930`、`runtest/` 与 `testcases/open_posix_testsuite/conformance/interfaces/`）。https://github.com/linux-test-project/ltp

[plan]: ../../plans/krepi-0.1.md
[ts]: ../../plans/krepi-target-scope.md
[kp]: ../../plans/krepi.md
[st]: ../../progress/projects/krepi-0.1.md
[sr]: ../../progress/history/krepi/2026-11-08-f01-t02-start.md
[rec]: ../../progress/history/krepi/2026-11-09-f01-t02-batch2.md
[pxl]: krepi-process-posix-linux.md
[a07]: ../decisions/0007-userspace-standard-libraries.md
[a09]: ../decisions/0009-native-runtime-providers.md
[h1013]: ../../archive/progress/history/system/2026-10-13-glibc-native-configuration.md
[h1015]: ../../archive/progress/history/system/2026-10-15-glibc-linux-layer-decisions.md

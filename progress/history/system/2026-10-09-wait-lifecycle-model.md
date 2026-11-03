# 有界串行等待生命周期模型

日期：2026-10-09（America/Los_Angeles）。对应 [执行切片 1a](../../../plans/archive/system.md#研究吸收后的执行切片)，属于 `system/M05/T05` / E01 的主机串行基线。声明范围 PASS；任务仍 IN PROGRESS / QUALIFIED，E01 整体不关闭。

## 顺序与实现

执行顺序已由 build `6cb0cd3` 记录：1a 模型及原生机制比对 → 1b 共用等待控制器/取消/准入及 EL0 集成 → 优先 T08 严格总账的同步预算转借；T06 可按其前置独立推进，T07 共享缓冲随后接入。M08/T00 所有权/锁序和 M07/T00、M14/T00 的真实运行时依赖审计提前开展，未把审计记作执行通过。E03/E04 的撤权/失效确认/引用排空与 E05/E06 的真实负载优化分别保留验收门。

- system 提交：`cda7563083d3ed3eb7a4bd5dbceedc93e4f5a10f`，`test(waits): compare bounded lifecycles with native mechanisms`；前置 `8c145c7`，沿用 `feat/user-monotonic-clock`。
- `src/verification/waits/` 分开值级模型、原生适配器、调度回放和测试；仅由 `cfg(test)` 编入主机库测试，没有新 crate、第三方依赖或固件执行所有者。
- 初始条件为 native 等待已登记、ObjectPool 线程已 quiesce、旧 scheduler dispatch 尚未结清；IPC peer 已收到 call 并持 reply token。登记和实际 CPU 返回不是枚举动作。
- 一逻辑 CPU、两个单线程进程、一个有效等待、每类一个等待槽；采样时间为 1/10，截止时间为 10。交付动作集合为 Charge/Block/Publish/Cancel/Close/Advance/Poll/Deliver；死亡集合为 Charge/Block/Cancel/Close/Advance/Poll/Die/Abandon。
- Block 必须在 Charge 后；Deliver 需要已结算且阻塞的活线程及保留完成；Die 要求结算，Abandon 要求线程死亡。违反所有者前提的排列在原生回放前排除；不能据此声称固件已强制全部前提。
- 合法排列逐步调用真实 notification、IPC、join、ObjectPool 与 BudgetScheduler，核对保留结果、记录数、线程/队列状态、CPU ticks、wake 次数和通知位；独立核对对象引用与进程等待预约，终态排空全部测试对象/登记/退出记录。
- 保留原生语义差异：notification/IPC 的已到截止等待先过期；已发布退出的 join 可在新观察者截止后立即取到。单独覆盖九种前后等待类型组合的旧收据拒绝、早唤醒/重复唤醒拒绝及观察值变异敏感性；不提供统一的用户取消接口。
- system 英文技术说明和运行入口为 `docs/wait-lifecycle.md`、`scripts/check_wait_model.py`；Python 使用所属 `.venv`。

## 验证结果

| 验证 | 结果 |
| --- | --- |
| 有界枚举 | 两个 8! 动作排列集 × 三类等待，共 241,920 个候选排列；24,300 个满足前提的轨迹原生回放，194,400 次状态转换比对 PASS |
| Rust 主机 | 602 PASS，包含六项新增模型/原生比对测试；五项本地固件夹具默认忽略后另行执行 |
| 固件夹具 | 显式固定 source DTB 和 overlay，5 PASS；Rust 实际总计 607 项 |
| Python 收据 | 8 PASS；缺字段/重复/版本错误、身份错误、时间倒退、覆盖不足、事件乱序、未排空和重复唤醒等负例被拒绝 |
| 格式和 lint | fmt、主机/virt/Pi 5 GPIO 目标 Clippy、whitespace PASS |
| 文档 | 28 份 Markdown、199 个相对链接（含 14 个锚点）PASS |
| 固件构建 | virt 与 Pi 5 cache-on/RP1 GPIO 均 PASS；两个 ELF 分别与 `8c145c7` 最终验证的对应 ELF 逐字节相同 |
| 本轮 QEMU/硬件 | NOT RUN；本次仅主机验证代码及文档，未写卡、未打开实机串口，没有新增运行或栈结论 |

| 等待族 | 终态路径 | 原生轨迹 | 检查步数 | 模型状态 | 模型转移边 | 结果种类 |
| --- | --- | --- | --- | --- | --- | --- |
| Notification | deliver | 6,420 | 51,360 | 95 | 362 | 4 |
| Notification | abandon | 1,680 | 13,440 | 72 | 228 | 3 |
| IPC | deliver | 6,420 | 51,360 | 77 | 302 | 4 |
| IPC | abandon | 1,680 | 13,440 | 72 | 228 | 3 |
| Join | deliver | 6,420 | 51,360 | 77 | 302 | 4 |
| Join | abandon | 1,680 | 13,440 | 74 | 233 | 3 |

每族交付覆盖 Success、TimedOut、Cancelled、PeerClosed；死亡集合没有 Publish，所以只覆盖三类非成功结果。覆盖计数来自所有合法轨迹，原始日志仅额外序列化六条代表轨迹的 48 个样本事件，不能把它写成 24,300 条完整输出日志。失败会输出完整动作顺序；状态失配还输出预期/实际观察。

## 精确收据

以下路径相对 Repository 盘上的 `casxi-system`；原始测试、源码、日志和 ELF 留在 system。

- 汇总：`artifacts/wait-lifecycle-validation/20261010T055635Z/acceptance.json`，SHA-256 `a635e269d3ba9724ca99b850052581ec07df77bedc89f39588540946b03fcfee`。
- 验证：`artifacts/wait-lifecycle-validation/20261010T055635Z/validation.json`，SHA-256 `cc5c1839429056680c5b28240f9bb9881be7fc35dd5ed1de1da8755f87d34a67`；420 个源文件在验证前后及提交后内容一致，所有步骤原始日志摘要已回读。
- 模型：`artifacts/wait-model/20261010T055749Z-ef36ff4a/summary.json`，SHA-256 `35e1267c73691648b3476fe49892ad2d4327ff81ec46025736241eeec1eb889c`；同目录 `native.log` SHA-256 `97e62e5cfe37c330d127b825e8b0368f51c054ca3843cc3340671dd437a6f601`。编译器为 rustc 1.99.0 (`b940084d7`)，主机为 `aarch64-apple-darwin`。
- 构建与文档：验证目录内 `virt.elf`、`pi5.elf` 和 `documentation.json`；virt SHA-256 `16ef6fcfbb95e8a241f8a37c879c6624b2a69c02d12e96d03661c9ba57ce6cc0`，Pi 5 SHA-256 `e1a480b9868e5928cb435633643229ac0e467eeab6f24f1d3e6f4719318fe22d`。前置身份见 [等待容量记录](2026-10-09-wait-capacity.md)。
- 初次收据 `artifacts/wait-model/20261010T054911Z-2c3721fc/summary.json` 保留 FAILED；六项原生测试本身 exit=0，但 Python 校验器把线程初始代次误写为 1，实际为 2，因此拒绝身份。已修正校验预期并加身份负例后另生成上述 PASS 收据，没有覆盖原失败。

## 限制与下一步

这是串行机制的有界差分检查，不是 TLA+/Verus 或整核 refinement 证明，不覆盖任意长度序列、公平性/活性、所有非法调用或一般准入。测试所有者不调用生产 wait controller、execution::Manager 的实际页/ASID 后端、EL0、IRQ 或双核/弱内存；没有并发等待和容量耗尽枚举。旧组件的权限/配额测试仍保留各自范围。

进入 1b：先冻结跨类型等待身份与所有权/发布规则，在共用控制器中接入受权取消/准入和结算后交付，再增加实际 EL0 混合等待、迟到取消、退出/耗尽及页/ASID/域基线回归；相应新状态扩展本模型。此时才评估 T05 的适用关闭门，不将本轮主机测试当作共用控制器已实现。

本轮无 Linear 或远端写入；没有改变 CAS 并行分支及当前已装卡的 `2272924` BAR/SYSINFO 镜像，独立 `55dbb7f` GPIO 冻结包仍待硬件验收。

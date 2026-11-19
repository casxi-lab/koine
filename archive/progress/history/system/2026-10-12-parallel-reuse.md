# ASID 换绑与替换域执行

日期：2026-10-12（America/Los_Angeles）。system/M08/T03 的实际换绑子范围；整体 IN PROGRESS / QUALIFIED。

system 本地提交 `6887c59c5a4a165bb7e6948a47a4f7ce7221804a`，1,001 个 Git 文件与冻结验收输入逐项一致。四个旧域执行、结算并完成全核失效回收后，在另一物理窗口构造四个替换域：数值 ASID 相同、租约代次递增，私有页表／数据／用户栈／内核栈与所有旧区域不重叠。旧线程／进程句柄仍拒绝，新域在全部接纳 CPU 上实际执行并再次完整回收。

CPU0 的唯一初始化工作包在共享事务外清零和建表，保持永久根和私有前台栈，完成写入者屏障后才在短事务内绑定原生身份、完整上下文和预算。复用原有父／类别账本，不因新线程准入重置累计消费；分派门保持关闭直到全部替换域发布。第二次终止、确认、排空、scrub 和释放走相同回收机制。

## 验证与范围

- 977 Rust PASS，6 项既有 ignored；675 Python PASS。结果协议新增六项测试，拒绝错序、缺失／重复记录、旧身份、物理别名、计费重置、未结算及错误迁移计数。
- 新复用模式 18 次 QEMU：1／2／4 核、single／multi TCG，各三次独立启动。72 个替换域和 72 个换绑记录均通过；替换代次回收有 168 次逐核确认及 672 次旧地址实际故障，释放累计 25,952,256 字节。
- 另有迁移六次、旧回收六次、捕获后转借服务取消竞争四次模拟回归。全部 34 次 SMP 启动中的首代回收共 96 个域、224 次确认、896 次实际故障、96 次缺失确认保留，释放累计 34,603,008 字节。第二代的确认／回收单列在上一项，不重复计为首代。
- 一次 cached C++／CRT 模拟启动、两轮回归通过；最终共 35 次模拟启动。最初单次四核探索运行单独保留，不加入最终计数。
- 格式、主机／测试／目标 lint、空白、142 项静态、176 文件／881 处 unsafe／汇编覆盖通过。SMP 直接栈链最大启动 59,200、次核 20,208、异常 9,280+304；cached 启动 60,544、异常 9,120+304 字节。限定栈 QUALIFIED，完整最坏界 NOT_PROVEN。

这是受信固定四域完整退出后的替换执行，未关闭任意并发程序准入、同进程多线程、共享映射撤权和完整服务终态竞争。初始化失败／取消／重试仍由主机所有权用例覆盖；本模式的原生初始化路径成功。QEMU 不提供 Pi 5 四核、硬件弱内存或性能结论。本批无 TFTP、继电器或 Pi 5 操作；T03、T04 与 E04 整体继续开放。

## 收据

聚合 system `artifacts/parallel-reuse-validation/20261013T001714.058393Z/summary.json`，SHA-256 `ac2cf8f604ed637ce1d2cf4ff7fbc63968929a8f994d99ad42e8702d070df9e1`。同目录 `sources.json` SHA-256 `fc8d275e0b8fa1d5f2fe2ec33500c53aadd30359124acea99337fdc1dfc87289`；`commit-acceptance.json` 校验 1,001 个提交文件，保留源 ELF 和构建记录副本。

| 结果 | system 下的路径 |
| --- | --- |
| 18 次复用 | `artifacts/qemu-parallel/20261013T001316.011291Z/summary.json` |
| 迁移回归 | `artifacts/qemu-parallel/20261013T001431.022094Z/summary.json` |
| 回收回归 | `artifacts/qemu-parallel/20261013T001439.275543Z/summary.json` |
| 取消竞争回归 | `artifacts/qemu-parallel/20261013T001527.942698Z/summary.json` |
| cached C++／CRT | `artifacts/qemu-cpp-std/20261013T001618.685262Z-physical-cached/summary.json` |

SMP 源 ELF `0db0507d51acc4840ce3744080599d61bc06b19550c3dca39c2e52acc2845b11`；cached 源 ELF `ae4ffaa56a8567ac2219a0924542e022ef69982d39f2a44ec45c15e234b961ed`。仅本地提交，未合并或推送。后续按 [当前推进顺序](../../../plans/archive/system.md#当前推进顺序) 聚焦审计／运行时／多核；E03 与 E05/E06 暂缓。

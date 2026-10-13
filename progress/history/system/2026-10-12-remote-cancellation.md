# 运行中任务的跨核取消

日期：2026-10-12（America/Los_Angeles）。system 本地提交 `a3e1b38bd988c7da27065f90326c967736645db7`，分支 `feat/runtime-foundations`。M08/T02 固定域远端运行取消子范围 PASS，任务保持 IN PROGRESS / QUALIFIED。未合并、推送或修改 Linear。

CPU1 的真实 EL0 定时异常先发布运行凭据并继续非协作循环。CPU0 在短事务内关闭准入，核对 CPU 引用、活动槽、页和预算仍保留，再发布不可重用的完整身份通知并发 SGI。目标在非定时中断、外层截止之前捕获完整寄存器；返回永久页表/前台栈后才接受实际停止、结清全部耗时并进入 Terminal。

这一夹具故意延长目标的运行窗口以区分 SGI 停止与定时抢占，仍把完整耗时记入原父账本；不代表一般应用可绕过时间片。旧请求保持可见，结算后又发送两次可合并提示。保留的普通任务随后在 CPU1 的真实异常处检查旧请求，拒绝身份不匹配并正常结束。没有回收任何域、ASID 或 backing。

## 验证和制品绑定

- Rust 905 PASS / 6 忽略，Python 608 PASS，host/目标 lint、格式、325 个本地文档链接和空白检查通过。
- 31 次 QEMU 启动 PASS：取消模式 2/4 核 × 两种 TCG × 三轮共 12 次；正常四域迁移 1/2/4 核同矩阵共 18 次；缓存单核 CRT 一次、两周期。
- 取消矩阵 `artifacts/qemu-parallel/20261012T091930.112214Z/summary.json`；正常矩阵 `artifacts/qemu-parallel/20261012T092015.382947Z/summary.json`；CRT `artifacts/qemu-crt/20261012T092303.658730Z-physical-cached/summary.json`。
- 122 项静态状态、151 个 unsafe/汇编文件、745 处词法清单通过；parallel_admission=DENIED 不变。
- 限定栈链：次核 12,128/16,704、异常 6,432/10,256（向量另计 304）、主入口 56,624/61,072 字节。限定复核 QUALIFIED，整体最坏界 NOT_PROVEN。

聚合 `artifacts/parallel-cancel-validation/20261012T092415.827246Z/summary.json`，SHA-256 `ea1aad8d587880426bad5c68f7ced904cc56b3531dd5ca4ca09d7e4908e3db12`。相邻 acceptance 核对 866 个提交文件逐字节一致和干净工作区，SHA-256 `1c61c8db7b282084d5c5a40d6aedc6d324e91d8502ad7f47c048010237a830f6`。

## 边界

目标只验一次运行中取消、实际停止/结算和另一线程的旧请求拒绝。进入前和捕获后取消目前仍是元数据检查；一般可复用取消队列、IPC/取消/唤醒竞争、分级预算/转借、控制/后台容量继续开放。停止不等于跨核失效确认和引用排空；T03/T04 仍未验收。

本次没有更改 TFTP 或电源状态，也没有上板验证新的取消配置；Pi 5 四核及新源绑定硬件状态均 NOT RUN，最后实机基线仍见 [固定域分派 CPU0 回归](2026-10-12-parallel-dispatch.md)。继续与 M07 的授权 I/O、标准库切片及 E07 审计并行推进。

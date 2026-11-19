# M05 首个 EL0 设备授权验收

system 提交 `2af230952a72a405e5b62ab159ac2052cb4ee951` 完成 `system/M05/T10` 的 QEMU virt 单核软件范围，分支 `feat/microkernel-integration`；尚未合并或推送。

## 实现范围

独立 Rust EL0 PL031 驱动实际读写设备寄存器、设置闹钟并清中断。固定可信诊断引导器复用 T09 的固定段映射后端；不是生产服务监督器。内核只管理白名单 Device 页、GIC 路由、复制的 IRQ epoch/sequence 状态与原生等待。固定映射为 Device-nGnRnE、EL0 RW/PXN/UXN、非全局；大小/地址/权限不得由未授权请求扩张。

IRQ 捕获前屏蔽电平源，每次最多一个待投递事件；主控制器在旧执行计费结束后信号原生 notification。重新使能须匹配已消费序号；旧 epoch、重复提交及未排空事件均拒绝。撤权先停 IRQ/清复制状态，再撤映射并 TLBI，最后排空等待和引用。设备 pending 清理由新 EL0 驱动和 GIC 屏蔽顺序共同完成，不宣称硬件携带软件 epoch。Pi 5 和 physical-entry QEMU 明确返回 UNAVAILABLE，不沿用 virt 地址和路由；DMA/SMP/远程 IRQ 尚未实现。

## 软件验证

收据：system `artifacts/devices-validation/20261010T093516Z/acceptance.json`；SHA-256 `d38707ca2d4c5af24d9495f310481fd6d0ddae5d8b177338fbc5080468c9c80c`，逐文件绑定 507 个已提交源文件。

679 Rust 主机、5 固件夹具、453 Python、主机/全部用户镜像/目标 lint、六种内核构建与原串口回归、有界原生等待模型通过。五次完整 QEMU 启动均通过既有门；其中三次 virt 启动、六轮真实设备负载共创建/销毁 24 对域，12 次设备 IRQ 投递、6 次原生阻塞/唤醒，6 次带 pending IRQ 强杀并丢弃旧事件，6 次撤权，12 次精确越界/撤权后 translation fault，882 次拒绝请求。两个 physical-entry 启动各核对 UNAVAILABLE，没有算作设备通过。

首次真实设备 IRQ 暴露旧异常返回路径只接受定时器 IRQ 的检查；已扩展为一个定时器或已授权设备捕获，并保留未知/伪中断检查。最终全功能回归通过后，汇总中的 virt 栈工具因使用 Pi 5 入口名而失败；单独修正私有审查入口，用完全相同源文件和 ELF 重建汇总，逐日志校验复用已通过项并保留原失败收据。

Pi 5 启动直接链 55,856/60,336 字节，virt 为 55,824/60,304；异常 6,112/9,920 加 304 字节异常帧。选定控制器直接链最大 56,672；设备 EL0 直接链 304/352 字节，用户栈 4KiB。限定栈复核 QUALIFIED，清单 REVIEW_REQUIRED、最坏界 NOT_PROVEN。

## 后续

T10 记 COMPLETE / PASS，限以上 QEMU virt 实际 EL0 设备范围；M05 仍 IN PROGRESS。继续 T11 的真实客户/服务联合生命周期、队列通知耦合、实验 SDK、追踪和测量入口；之后统一验证新 Pi 5 镜像。新实机仍 NOT RUN，本次未写卡、未操作串口、未同步 Linear。

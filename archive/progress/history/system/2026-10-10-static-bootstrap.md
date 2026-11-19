# M05 EL0 root 与静态装载验收

system 提交 `40608b504e8a42a58c0ba1b70384bae4ae1ee8b6` 完成 `system/M05/T09` 的有界单核软件范围，分支 `feat/microkernel-integration`；尚未合并或推送。

## 实现

同一 Cargo 包中单独链接 Rust root/service 镜像。生成器冻结只读 bundle 和 root 固定段坐标，内核构建验证源文件/包哈希；EL1 只按固定坐标启动 root。实际 EL0 root 读取只读 BootInfo，在用户态解析受限静态 ELF，再通过 typed Spawner capability 提交至多四段的标量装载事务。EL1 独立核对范围、对齐、截断、算术溢出、重叠、权限及 RX 入口；不解析 ELF 头/节/符号/重定位。

RX/RO 映射只读 bundle 页，RW/NX 拷入独立清零页，不安装可写代码别名；发布前清理至 PoU 并失效本地指令缓存。BootInfo 的直接映射也为 RO。事务绑定真实线程和原权限，逐次重验；错误、旧 ID、撤权和未授权请求不能发布映射。root 保留控制命名空间/预算，普通服务归普通额度；创建失败回滚，退出和 capability 排空后回收。

## 验证

收据：system `artifacts/bootstrap-validation/20261010T090257Z/acceptance.json`；SHA-256 `f57bb1eb5b671dc718ec774e7a7cacaedc803e586f2cb20c834a5ebbfee6a12e`，逐文件绑定 499 个已提交源文件。

674 Rust 主机、5 显式固件夹具、444 Python 测试通过；root/service/主机/目标 lint、六种内核构建、原串口回归和有界原生等待模型通过。五次完整 QEMU 启动、十轮 root 运行，共创建/销毁 40 对进程线程，实际启动 30 个子服务，拒绝 50 个坏 ELF 和 90 个权限/事务/映射请求；20 次精确 RX 写入或 RW 执行权限故障。2,084 次实际系统调用包含等待子进程退出的轮询，数量不是性能承诺。每轮随后重跑共享等待、资源计数、新鲜串口回显和 IRQ 进展。

Pi 5 启动直接栈链 55,856/60,336 字节，异常 6,128/9,936 加 304 字节异常帧；选择的控制器直接链最大 56,672 字节。独立 root 链 1,008/1,040，service 32/80 字节，分别使用 4KiB 用户栈。限定复核 QUALIFIED，清单 REVIEW_REQUIRED、最坏界 NOT_PROVEN；未证明间接调用、递归、IRQ 重叠和完整切换上界。

## 范围

T09 为 COMPLETE / PASS，M05 仍 IN PROGRESS。当前是有界静态引导，没有文件系统、动态装载、Linux ABI 或完整运行时；SMP/跨核缓存发布仍另验。继续 T10 真实 QEMU EL0 设备授权与 IRQ，再完成 T11 联合生命周期、通知耦合和测量。新 Pi 5 镜像及 16MiB DTB 布局实机仍 NOT RUN；本次未写卡、未操作串口，未同步 Linear。

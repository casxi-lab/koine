# GIC 本核接口与共享路由权限

日期：2026-10-11（America/Los_Angeles）。system 本地提交 `f542559a661c85f504e430e0779cd46f1e31c5b7`，分支 `feat/runtime-foundations`。M08/T01 的 GIC 权限拆分子范围通过；持续内核仍为 CPU0，次核准入、共享调度与确认后回收仍开放。没有合并、推送或 Linear 修改。

## 实现与范围

物理中断适配器持有不可复制、不可跨线程传递／共享的 Local 与 Routing。Local 仅操作本核 banked IRQ／CPU interface，本核关闭不再关闭全局 distributor；Routing 独占 SPI 配置、屏蔽与排空，每次访问校验 CPU 身份和 IRQ 屏蔽。不可变 Fabric 供固定映射次核 attach。设备 lease、epoch、捕获／EOI 和隔离要求保留。

实际源码的类型编译检查七例 PASS：Fabric 可复制／共享，Local 和 Routing 各自拒绝 Copy／Send／Sync。首次测试夹具错误解析相邻 local.rs，保留 `artifacts/gic-authority/20261012T061722.793006Z/summary.json`；修正模块目录后 `artifacts/gic-authority/20261012T062020.718591Z/summary.json` PASS。没有修改运行断言或放宽编译拒绝条件。

## 软件与提交核对

聚合 `artifacts/gic-owner-validation/20261012T064410.500613Z/summary.json`，SHA-256 `9f28a0d2c1bdea98693fe9767b852b7bdd865ae6c7815a9d25c2564ffe395c3e`，completed_checks=PASS，整体 QUALIFIED。相邻 acceptance 核对 840 个提交文件与冻结输入一致、工作区干净，SHA-256 `706a3029923138672bef91196ef23ae75981551b707330b29e1cbfb7dd64ebb8`。聚合脚本首次使用相对路径失败，修正路径规范化后聚合成功；不构成固件失败，也没有重跑通过的测试。

- 883 Rust PASS／6 忽略，591 Python PASS；主机、Pi 5、SMP 探针 lint，格式、308 本地链接、空白检查 PASS。
- 100 项静态状态，141 个 unsafe／汇编文件、699 处；词法清单 parallel_admission=DENIED。
- 39 次 QEMU 启动 PASS：36 次有限固定映射 SMP（1／2／4 核、两种 TCG、三种失败），三种完整内核配置各一次 CRT、各两轮运行时回归。
- 限定直接栈链：缓存通用入口 56,016/60,512、Pi 5 入口 55,840/60,336、异常 5,312/9,136 字节，另计 304 字节向量帧。64 KiB 主栈／16 KiB 异常栈；整体最坏界 NOT_PROVEN。

## Pi 5 六次冷启动

冻结包 `artifacts/pi5-kernel-boot/20261012T062700Z-28d9e787`，bundle SHA-256 `9d2ffb387b932cf159d9f9751af4d7452ec31bbc95a936bc90ee2e279ed80e41`；ELF `80fe462c411a535c08f212addce17f62139963ff254af5747c0fdd007a255998`；镜像 `30e0fd49c343efd4c39125aeaa1ab489dc8c873ddd9bcdefd7c68eed7f4f8354`，2,195,464 字节；build-id `3f3b6e9cea602ed42d08a277ff0923faec9300e2`。

矩阵 `artifacts/pi5-gic-owner-matrix/20261012T063546.710305Z/summary.json` PASS，SHA-256 `b4ee5004625e7cfda65ac902fff2022a8de3c297095fb6081c4d7107fec81612`。三次 CRT 冷启动各两轮；三次真实 RP1 GPIO／中断、lease 交接、隔离及 UART／等待回归。串口身份、独占、精确 TFTP 回读、输入新鲜性和源码稳定性均通过，均先 PORT_OPEN 再上电。

最后 session `artifacts/pi5-local-irq-hardware/20261012T064119Z-22250a8c`；OFF 收据 `artifacts/pi5-relay/20261012T064232Z-ab2b4350` 为 COMMAND_SENT，无电气反馈。TFTP 保留本候选；未发送 SD 请求、未改测试介质。不计 Pi 5 多核、真实 GUI 或应用并行验收。后续接入通用完整内核次核时，在跨核回收门前维持固定映射；Pi 5 SMC／Aff1 拓扑另行验证。

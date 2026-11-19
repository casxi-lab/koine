# 服务拓扑与恢复软件验收

日期：2026-10-10（America/Los_Angeles）。任务 `system/M06/T00`，按既定顺序在 M05 适用单核门之后实现；服务与业务策略位于 EL0。

## 实现与身份

System 提交 `70513d8c71c20843967b43430233b64a476fcb68`，分支 `feat/platform-services`。534 个已提交文件与源哈希逐项对应；未合并、未推送、未写卡。实现与英文接口文档位于 system `src/services/supervisor/`、`src/root/platform/`、`src/user/services/` 和 `docs/platform-services.md`。

- 依赖图、启动/就绪截止、实例 epoch、依赖失效、明确排空、有限指数退避与重试耗尽。
- App/Session/Job 权限句柄绑定调用者、服务代次和服务器保存的权限；父级关闭立即禁止子级新工作，原生工作与引用排空后按子到父顺序回收。
- 权限化原生端点与 Thread 句柄独立于服务名/epoch；EL0 静态装载器解析包内 ELF，EL1 只做标量映射准入、等待/调度、成本与资源回收。
- 请求号防重放、终态保留占额、已发出变更丢失回复时保留结果未知；不自动重放变更。
- 单独异步 worker 对应一个 Job；读取内核实际执行 ticks，增量归入同一调用者账本；结束/释放/域重建不会清零已消费成本。Job 超额后先停止、补录最终样本，再发布终态。
- 实际 EL0 验证服务死亡与重连、旧句柄/旧 epoch 拒绝、错误消息版本/权限拒绝、就绪超时两次重试，以及 supervisor 在未映射地址故障后的整组停止与回收。

## 验证

精确收据：system `artifacts/services-validation/20261010T110424Z/acceptance.json`，SHA-256 `110ac82fae071189f25bcb809020458ed5119b0de9ba2e3762f581465dee6d93`。收据、保留 runner/auditor、逐步日志、冻结 ELF 与反汇编归 system。

| 检查 | 结果 |
| --- | --- |
| Rust 主机测试 | 699 PASS |
| 显式固件夹具 | 5 PASS |
| Python 校验器/负例 | 471 PASS |
| 格式、主机/目标 lint 与用户程序 lint | PASS |
| virt、physical cache-on/off、Pi 5 base/cache-on/GPIO/BAR 共七种构建 | PASS |
| 完整模拟回归 | 3 次 virt、1 次 physical cache-on、1 次 physical cache-off；各两轮，共十轮服务门 PASS |
| 新服务累计 | 90 个域创建并回收；1,810 次 SVC；90 次借预算全部归还；130 对阻塞/唤醒；66 次抢占 |
| pseudo-TTY 串口运输 | cache-on/off 各一次，原 channel 全链 PASS；新服务门独立使用 QEMU 管道执行，不误记为串口运输覆盖 |
| 新 Pi 5 候选运行 | NOT RUN；板上仍是已验 M05 包 |

限定栈检查为 QUALIFIED，最坏上界 NOT_PROVEN。Pi 5 启动直接链 55,856/60,336 字节，异常链 6,112/9,920 字节另加 304 字节异常帧；新增控制器最大直接链 56,672 字节。EL0 platform 直接链 1,600/1,648 字节，在 4KiB 用户栈内。间接调用、递归、IRQ 重叠及切栈最坏界不能从这些数字推得。

开发探针曾发现 supervisor 已死后继续通过其调用者身份关闭权限，触发清理断言；修正为保留的内核命名空间管理入口，先关闭死 root 的权限再回收子域。失败探针 `artifacts/services-probe/20261010T105057.873254Z/` 保留 FAILED，不继承后续结果。接收脚本参数和私有审计正则问题也已修正，最终收据绑定修正后的源文件并逐份重验。

## 边界与后续

T00 为 COMPLETE / PASS（适用单核软件功能范围），栈审查另为 QUALIFIED，Pi 5 新运行 NOT RUN。监督者与客户端在本次固定集成中合并为一个受信 EL0 root；已实现权限/范围注册表不等于一般应用会话 RPC、完整 Job/PAL 或用户态标准库。Supervisor 的易失账本丢失后采用 fail-stop 整组清理，不宣称持久业务恢复。

下一步 T01 文件服务，然后 T02 流/时间/随机、T03 Pi 5 驱动、T04 持久存储和 T05 更新/恢复。用户已确认具备 GPIO17/GPIO27 验收所需的 1kΩ 电阻和跳线；尚未通知接线。GPIO、DMA、实际存储 flush/掉电、SMP 和完整物理性能保持各自独立门。

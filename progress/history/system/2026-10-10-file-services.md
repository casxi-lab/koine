# EL0 文件服务软件验收

日期：2026-10-10（America/Los_Angeles）。任务 `system/M06/T01`，继续既定 T00→T01→T02→T03→T04→T05 顺序。

System 分支 `feat/platform-services`，提交 `3b6fcf52ea0c6ff80d3ef8f3d3fa26180f97b6df`；551 个版本化文件与验收源哈希逐项核对。未合并、推送或写卡。实现与英文接口文档位于 system `src/services/fs`、`src/services/rpc`、`src/root/files`、`src/root/platform/files.rs` 和 `docs/file-service.md`。

## 实现范围

- 独立 EL0 文件服务通过真实原生端点处理文件请求；EL0 解析只读包和装载目录，EL1 只验证映射/权限和原生寿命。
- 授权目录、调用者/代次绑定的句柄、只读 bundle、每调用者私有有界 tmpfs；open/create/stat/readdir/read/write/seek/truncate/rename/close 与 unlink/存储等级查询。
- 路径逃逸拒绝、短读写/EOF、稀疏零填充、文件/字节/句柄配额；原子替换保留旧打开引用及其额度，失败不半发布。
- 明确编码的版本化 RPC、单调用者保留结果、防重复变更执行、分帧阶段取消；已执行请求不能被报告为已撤销。
- 服务停止、旧代次失效、清空易失 tmpfs 和恢复只读包；完整原生等待/借预算/对象/页回收。

## 验证与收据

收据：system `artifacts/files-validation/20261010T112904Z/acceptance.json`；SHA-256 `9b63de29edcc90dae333faf2db042b2298b13c25ae701acc2d15fe0833d5a1b4`。逐步日志、冻结 ELF、反汇编及 runner/auditor 留在 system。

| 检查 | 结果 |
| --- | --- |
| Rust 主机、显式固件夹具、Python | 717 / 5 / 475 PASS |
| 格式、主机/目标/用户程序 lint | PASS |
| virt、physical cache-on/off、Pi 5 base/cache-on/GPIO/BAR 七种构建 | PASS |
| 完整模拟回归 | 3 次 virt、1 次 physical cache-on、1 次 physical cache-off；各两轮，新文件服务十轮 PASS |
| 新文件服务累计 | 30 个域创建并回收；660 次业务请求、140 次预期拒绝；29,100 次 SVC；5,770 次借预算全部归还，5,940 对阻塞/唤醒 |
| pseudo-TTY | cache-on/off 原 channel 全链 PASS；文件和监督门由独立 QEMU 管道测试覆盖 |
| 新 Pi 5 运行 | NOT RUN；板上仍是已验 M05 镜像 |

限定栈检查 QUALIFIED，最坏上界 NOT_PROVEN。Pi 5 启动直接链 55,824/60,304 字节，异常链 6,112/9,920 字节另加 304 字节帧；新控制器最大直接链 56,640 字节。EL0 platform 为 2,800/2,848 字节、files 为 1,216 字节，均在 4KiB 用户栈内。间接调用、递归、IRQ 重叠和切栈仍不属于最坏界证明。

## 边界与后续

T01 为 COMPLETE / PASS（适用单核软件范围）。固定集成只运行一个实际客户端，多调用者隔离由主机测试覆盖；不宣称并发/SMP。支持单层授权目录、不支持目录层级和符号链接。当前每文件 128 字节、每次 I/O 64 字节，只读包两文件；这些是显式集成限额，不是最终应用存储能力。CRC 只检错、不认证。tmpfs 服务重启后丢失，结果丢失仍保留“未知”语义，未提供持久保存或 durable commit。

继续 T02 标准流/时间/随机，然后 T03 Pi 5 驱动、T04 真实持久存储/掉电、T05 更新恢复。M06 保持开放。

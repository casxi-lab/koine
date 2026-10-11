# SD 持久快照实现与实机验证

日期：2026-10-11（America/Los_Angeles）。归属 `system/M06/T04`，固定快照格式与 SD PIO 写入子范围；完整持久文件命名空间、VirtIO 和 T05 尚未完成。

## 快照库

system `1b4f9f7515deaea76318ad26e553e7d99e8c28f6` 实现两个槽位的固定格式：失效非活动头→写载荷→提交新头，各阶段分别经过设备完成屏障。恢复核对版本、卷身份、几何、代次、头与数据 CRC；不把损坏自动格式化。保存使用预期代次和操作身份，发布后失败报告结果未知，发布前取消保留旧版本。

主机独立库收据为 `artifacts/snapshot-validation/20261011T122725Z/acceptance.json`，SHA-256 `39fceb2146baf75378520d121725289189af4b6a0ff2debdf131bbe40dd6a866`。790 Rust 通过，6 项固件夹具不属于该独立库门；包括 704 个撕裂写/部分 flush 组合、取消、损坏和读取错误。该结果不代表真实介质耐久。

## EL0 SD 写入候选

system `ff34f2c8dbc2127d961a627748c4a453845c2595` 新增独立 `casxi-storage`、复制 RPC、CID/GPT 精确绑定、64 MiB 区间授权及受限 CMD24 PIO。SCR/扩展寄存器确认缓存不存在或关闭后，写入才以传输完成、DAT0 和 CMD13 就绪为完成条件；不支持缓存开启卡，不冒充 CMD49 flush。普通 SD 命令、快照、恢复和格式策略全部在 EL0；EL1 保留寄存器白名单、区间/FIFO 上限、独占 owner、撤权和停止/隔离。

软件收据 `artifacts/storage-validation/20261011T125513Z/acceptance.json`，SHA-256 `d4a9ebb2048284694a494e6ba8c8e74a4576dfba122cc3c706ce88cbae45e031`，绑定 655 个已提交文件。802 Rust、6 固件夹具、515 Python、13 种构建、5 次 QEMU/10 轮回归及 2 次 pseudo-TTY 通过。QEMU 明确报告 Pi 5 存储不可用；普通存储策略未链接到 EL1。

限定栈 QUALIFIED、最坏界 NOT_PROVEN。Pi 5 启动直接链 55,872/60,368，异常 6,112/9,936 加 304 字节入口，服务控制器最大 56,656；EL0 存储 3,824/3,872 字节，位于 4 KiB 分配内。该静态检查不能证明最坏路径。

## 首次启动停止与修正

候选 build-id `821c9c30cd73faee82956f4d81b967ea15a724f5`，包 `artifacts/pi5-kernel-boot/20261011T130648Z-67b4190b`。实机 `artifacts/pi5-storage-hardware/20261011T130703Z-e47e2c04` 在启动阶段 FAILED：完整镜像末端到 `0x286000`，从入口 `0x80000` 起占 `0x206000` 字节，超过缓存初始化内旧的 2 MiB 遍历上限，触发 `src/arch/aarch64/cache.rs:40` 的边界检查。

串口尚未到 `CASXI_READY`，未进入存储服务，也未向测试区写入。自动流程发送 OFF，收据 `artifacts/pi5-relay/20261011T130753Z-bc0f8234/summary.json`；无触点或电压反馈。TFTP 仍保留该失败候选，下一次上电必须由后续修正候选的验证流程发布后执行。

修正将缓存维护范围约束到实际平台链接窗口，并仍只遍历完整私有镜像：Pi 5 `0x80000..0x1000000`，generic virt `0x40200000..0x48000000`。新增跨 2 MiB、完整窗口、错入口、溢出及跨 DTB 拒绝测试。修正后的软件和实机结果另行记录；旧失败不改写为通过。

## 修正候选与实机快照验收

system `7ad1f07636d5a2e9ac86308879604abb198a6af9` 固定启动缓存边界。软件收据 `artifacts/storage-validation/20261011T130949Z/acceptance.json`，SHA-256 `bc784bf3687814ec11b7bb88989b46103cf9633bb05bff5b7e5f862bbc3a72c1`：803 Rust、6 固件夹具、515 Python、13 种构建、5 次 QEMU/10 轮完整负载和 2 次 pseudo-TTY PASS，绑定 655 个已提交源文件。限定直接栈数值与前一候选相同，仍 QUALIFIED / 最坏界 NOT_PROVEN。

精确制品为 `artifacts/pi5-kernel-boot/20261011T131924Z-9831010a`，build-id `d4c4640625f7a56bc38e936e53c2343d4fa9ffcb`；发布到 TFTP generation `d4c4640625f7a56bc38e936e53c2343d4fa9ffcb-4293798e7424`。三个独立只读冷启动先核对 CID、GPT、容量、SCR 与扩展性能寄存器；卡支持缓存但缓存/flush/CQE 均关闭，三个请求 `media_writes=0`。收据 `artifacts/pi5-storage-hardware-validation/20261011T132341Z-probe/acceptance.json`，SHA-256 `c07bf6aa8aef9b871b29e30f483879a052ae95d6300797417f068a3775c67bde`。

随后 11 次独立冷启动验证实际写入与恢复，收据 `artifacts/pi5-storage-hardware-validation/20261011T134155Z-recovery/acceptance.json`，SHA-256 `040803736b0aa2b321dbb90484a54371c05ddd3919effaad173ae8b1f7866bb2`。同一已提交镜像和固定场景、原始串口、继电器顺序、网络启动、卡身份、源文件与制品哈希交叉核对通过；每次上电前串口就绪，断电间隔至少 10 秒。

- 初始化、64 字节随机挑战载荷保存、服务重新创建和读取一致。
- 五个取消位置：提交头前保留旧代次；提交头发布后完成提交，不承诺撤销。
- 六处实际继电器断电：非活动头失效后、载荷写完后、载荷完成屏障后、提交头发布后、最终屏障后、PIO FIFO 只写 64/128 个字时。每处均在后续独立冷启动读取预期旧/新代次与完整载荷；不把尚未提交的数据暴露为新版本。
- 半 FIFO 写入时故意触发 EL0 data abort：原生撤权、控制器停止和永久隔离通过；同次启动再次申请返回 UNAVAILABLE，IRQ/串口继续进展。下一冷启动完整恢复旧版本。
- 24 个正常返回/故障收敛请求共创建/回收 48 个进程，24 次 claim/release、1 次 containment，1,158 次同步预算借还，free 基线均为 8,583,012,352 字节。六次直接断电场景没有伪造停电后的资源回收报告。完成报告计入 20 次 CMD24；该计数不包含被断电截断的六个请求。

合计 14 次冷启动、28 轮既有完整内核/UART/RP1 回归。最终测试区为 CASXIS01 第 6 代、64 字节诊断载荷；精确状态留在同一验收目录的 `media-state.json`，原 `identified-media.json` 保持不可变。只改写登记 LBA 4096 起 131,072 扇区的授权区间；不再把原 exFAT 暂存文件系统视为可用。维护卡未使用。

最终 OFF 收据 `artifacts/pi5-relay/20261011T134138Z-220a9da6/summary.json`，状态 COMMAND_SENT；无触点或电压反馈。该限定结果证明这张卡的缓存关闭 PIO 路径和固定快照恢复，不证明启用缓存的 SD 卡、DMA、多核或整个文件系统的耐久性。

## 剩余验收

继续 T04 持久文件命名空间和真实 QEMU VirtIO 块后端，覆盖实际服务的文件保存/重启、满盘/损坏及取消/缓冲引用排空；随后才推进 T05 的更新权限、版本化包/文档验证、中断更新恢复和保存→停算→关机协议。网络发布不等于系统更新实现，T04 与 M06 均未结案。

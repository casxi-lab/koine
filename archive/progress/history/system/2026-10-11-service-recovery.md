# 服务更新与关机恢复联合验收

日期：2026-10-11（America/Los_Angeles）。归属 `system/M06/T05`，按 [恢复契约](../../../../docs/architecture/system-recovery.md) 在 [持久文件与块服务](2026-10-11-persistent-files.md) 之后实施。有界单核范围 COMPLETE / PASS；T00–T05 已按既定顺序完成，M06 聚合为 COMPLETE / QUALIFIED，限定栈仍 QUALIFIED、最坏界 NOT_PROVEN。当前状态以 [System 项目页](../../archive/system.md) 为准。

## 实现与身份

system `87cd5c1d6b3692464d77baf1378a297ded986ea6` 实现独立 EL0 恢复监督者、两个实际静态 ELF 版本、版本化包/文档解析、持久 A/B 选择、健康挑战、失败回退及保存→停算→文件/块服务排空。更新者 principal 2 与应用 principal 1 使用不同目录及 IPC badge；应用不能写选择状态或取得块设备和原生装载权限。候选通过健康响应之前旧 confirmed 版本始终可选，未确认 trial 在重新准入应用前持久回退。

system `70a042a11a8f069cadd44d5a3f1135c78e53c98e` 修正主机恢复请求的串口分段并增加真实伪终端回归；内核和全部 EL0 ELF 与 `87cd5c1` 逐字节一致。私有 400 字节请求按 128/128/128/16 字节发送，遵守原串口发送上限。EL1 仍只承担机制、有界传输及原生资源收据，普通更新和文件策略在 EL0。受信 root 故障仍是组失败边界，不承诺透明重启未知操作。

## 软件门与复用边界

最终收据 `artifacts/recovery-validation/20261011T164341Z/acceptance.json`，SHA-256 `283452c6f1d6ecb5975382c7be127c26f04ae20dea2a371e4e0396411e3e5631`，绑定 700 个已提交源文件。829 Rust、6 显式固件夹具、523 Python、14 种构建配置及相关 lint 通过；五次既有 QEMU/十轮回归、两次 pseudo-TTY 与原生等待模型通过。

初始完整软件门位于 `artifacts/recovery-validation/20261011T161743Z/acceptance.json`，绑定 `87cd5c1`。后续只有两个主机测试文件变化；最终门重新运行全部 Python 和恢复模拟，并按源文件/日志/制品 SHA 保留相同 native 构建及无关回归。收据明确记载复用来源，不把原生构建说成又重跑一次。

- 持久文件回归：`artifacts/qemu-persistent/20261011T163109.312500Z/summary.json`，SHA-256 `1405eea78c07926bda81bd17099f74e4d5ee19b0095ace3bac2ba325ff4a8fad`；15 次真实 VirtIO 块启动，另一次 icount 启动执行两轮原有完整回归。
- 新恢复矩阵：`artifacts/qemu-recovery/20261011T164447.723833Z/summary.json`，SHA-256 `c190ee106bd371b0093e4b4e09fbe6a865035d9e65d89857a192e6f3b9399ae3`；26 次真实 VirtIO 块启动和五处中断，另一次 icount 启动执行两轮完整回归。真实 ELF 切换/回退、文档字节、损坏/未知输入、保存失败不允许 power-ready、服务重建和原生回收通过。
- QEMU 块 I/O 使用宿主计时；固定调度夹具继续使用 icount，两者不混为真实性能结果。临时 16 MiB 虚拟介质位于 `/private/tmp`，验后核对最终副本并删除临时文件，其他源码/构建/产物仍在 Repository 盘。

Pi 5 启动直接栈链 55,872/60,368 字节；异常链 6,112/9,936 加 304 字节入口；控制器最大 56,656。EL0 recovery 2,272/2,320、managed 1,920/1,968、files 1,824、storage 3,840/3,888、volume 2,320/2,368、VirtIO 3,088/3,136 字节。选定直接链在各自分配内；间接调用、递归、IRQ 重叠和切栈的完整最坏界未证明。

## Pi 5 实机门

精确包 `artifacts/pi5-kernel-boot/20261011T163003Z-a486ce34`，build-id `44c5ff158b3d5deebb4e6497486fefdb058e2efc`，ELF SHA-256 `e9df70c6c610db42122d58549dae543d06b0a7e778c9e7d01bf2d20120f6eac5`。聚合收据 `artifacts/pi5-recovery-hardware-validation/20261011T165936Z-recovery/acceptance.json`，SHA-256 `32b974bfcd298cce24f4baf78d934d6b421d2c8aec70b37a7e706606611c9f42`；矩阵 `artifacts/pi5-recovery-matrix/20261011T164943Z/matrix.json`。

同一候选八次独立网络冷启动、十六轮既有完整回归，每次都经过 UART/RP1 交接及设备 IRQ 门。Pi 5 8GB、27W/主动散热、GPIO17—1kΩ—GPIO27 保持原样。CPU 缓存开启；SD 写缓存关闭、PIO、无 Pi 5 DMA。EEPROM `2026-09-25 / 1accd665` 与 BL31 `v2.6-241-g36761b276` 按原始日志核对，本轮没有改写固件。

| 冷启动 | 验证与结束方式 | `artifacts/pi5-recovery-hardware/` 下的会话 |
| --- | --- | --- |
| 1 | 初始化、候选健康失败回退、无效包及保存失败拒绝；旧版本继续运行 | `20261011T164943Z-af42db55` |
| 2 | 候选 staged 持久化后切电 | `20261011T165100Z-9fada93e` |
| 3 | 确认旧版本恢复；trial 持久化后切电 | `20261011T165212Z-24113c16` |
| 4 | 未确认 trial 回退到旧版本；新版本 confirmed 后切电 | `20261011T165325Z-ab6f8f94` |
| 5 | 确认实际版本 2；文档修订 2 保存完成后切电 | `20261011T165440Z-eaef032b` |
| 6 | 完整恢复文档修订 2；修订 3 保存且停止计算后切电 | `20261011T165552Z-994147ad` |
| 7 | 完整恢复修订 3；保存修订 4、停算、排空后正常切电 | `20261011T165703Z-2152c291` |
| 8 | 完整恢复版本 2 与修订 4；再次正常关机并切电 | `20261011T165813Z-3de7485a` |

共 20 个请求，其中 15 个有完成收据、5 个在预定边界切断。只对完成请求核对回收：63 次创建/63 次销毁、16 次设备 claim/16 次 release、9,067 次预算借还，9,165 次阻塞等于 9,150 次唤醒加 15 次已撤销等待。完成请求报告 31 次介质写入，不将切断请求伪造为完整回收。每次完成后的 free 基线均为 8,582,836,224 字节。

独立审计从原始 UART 重算包分段、新鲜 nonce、实际 ELF 修订、文档 CRC/完整字节、SD owner 代次、CID/GPT/授权区间、资源账本、IRQ 进展和继电器时序；所有源码及冻结脚本/日志身份再次核对。每次采集先于 ON，OFF 至少十秒；正常关机仅在保存、停算、排空和原生 power-ready 后切电。预登记注入分别在 staged、trial、confirmed、saved、stopped 边界等待并切电，不冒充正常关机。

## 介质与结束状态

只使用已登记备用卡的 LBA 4096、131072 扇区（64 MiB）范围。身份收据 `artifacts/pi5-sdio-hardware-validation/20261011T121802Z/identified-media.json` 保留原文；维护卡未使用。快照封套为 CASXIS01，内部文件命名空间 CASXIFS1，原 exFAT 暂存格式已不可用。

最终持久程序修订 2、文档修订 4，文档 SHA-256 `3b0e8861d69bf1d80f908ccca831d40d56de8d696fc869bedae3df3a60592466`；完整字节与最后会话在 `artifacts/pi5-recovery-hardware-validation/20261011T165936Z-recovery/media-state.json`，该状态文件 SHA-256 `a6590494ef4366cf522405489381931f05aac5b6d04224eec92a37f62fedec47`。

TFTP 当前为 `releases/44c5ff158b3d5deebb4e6497486fefdb058e2efc-7781fdce9765`，七个公开启动文件与冻结包一致。最后 OFF 收据 `artifacts/pi5-relay/20261011T165923Z-de153ee0/summary.json`，SHA-256 `16a538fdef5cce33054eae8a41ef5fb6e71e7ed325f4a8756cb4ec637e39ccc5`，发送时间 `2026-10-11T16:59:23.740511+00:00`。UART/继电器端口已释放。继电器没有触点/电压反馈，因此结论是命令已发送，并有独立冷启动恢复佐证；不把命令回执当电气测量。

## 保留的失败与诊断

- `artifacts/qemu-recovery/20261011T154704.430867Z`、`20261011T154939.913836Z`、`20261011T155354.928515Z` 的失败保留。末次事件明确为 VirtIO FLUSH 超过两秒截止；未放宽驱动截止。后续使用独立临时块文件后通过，不推定外置盘任意宿主负载均满足时限。
- 开发 checker 曾出现跨行匹配和收到半行即解析完成的问题，改为完整换行及逐前缀负例；快速拒绝也不能假定第一次查询时定时器已前进，现按原截止有界观察进展。候选死亡后新发往已死端点的调用不被当作在途 PEER_CLOSED；在途健康调用和真正回收检查保留。
- `artifacts/qemu-recovery/20261011T160002.657361Z` 出现原生 `scheduler.stop` panic；原错误枚举未输出，根因未定位。只补充失败诊断，没有改计费规则；后续 `artifacts/qemu-recovery-diagnostic/20261011T160927.876643Z` 独立查询 40 次及 `artifacts/qemu-recovery/20261011T161231.367612Z` 开发矩阵、最终完整矩阵通过，不能称为根因修复，也不能归因为已证明的时钟问题。M01 原宿主计时倒退调查保持开放。
- 首次实机 `artifacts/pi5-recovery-hardware/20261011T163635Z-ab450e4e/session.json` FAIL：128 字节 binding 发出后，主机试图单次发送 272 字节，超过既有上限。固件只收到 128/400 字节并 INPUT_TIMEOUT，未进入恢复应用或写 SD；内核回归已经通过。修正后重新执行全部八个场景，旧失败保留。
- 第一次主机分段复验 `artifacts/recovery-validation/20261011T164116Z/validation.json` FAILED：伪终端测试未并发读取，触发发送排空超时。测试增加有界并发读取和完整二进制/属性恢复检查后，全量 523 项及模拟复验通过。

## 关闭范围与后续

M06 的六项既定单核基础服务门结案。本次批准包只选择不可变引导 catalog 中的两个真实 ELF，文档上限 128 字节；不是通用包管理器、任意新代码安装、签名分发、内核/EEPROM 更新或产品恢复介质。CAP-18、R05/R06 整机恢复与长期使用保持各自未验收范围。稳定通用应用服务协议、三语言标准库、完整文件系统/兼容环境、SMP、Pi 5 DMA、缓存开启 SD 卡、真实性能和 GUI/真实运行时不由本门推定完成。

后续按 [既定顺序](../../../plans/archive/system.md#依赖与实施顺序) 先做 `system/M07/T00` 工具链/完整依赖与 `system/M14/T00` 引擎审计，同时补齐 `system/M08/T00` 所有权/锁序/跨核发布契约，分别进入 CRT/标准库切片和通用 SMP；最终再联合真实 CAS/UI。M04/T07 板级诊断仍开放。实现与协调记录仅本地提交，没有合并、推送或同步 Linear。

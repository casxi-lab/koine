# 持久存储测试介质准备

日期：2026-10-11（America/Los_Angeles）。范围为 `system/M06/T04` 的专用介质准备；实际 Pi 5 SD、VirtIO、固定持久格式和掉电恢复未验收。

## 授权与身份

用户确认另有可清空的备用 microSD，随后明确要求先准备卡、装回 Pi 5 后由代理自行推进。Raspberry Pi OS Lite 维护卡排除；已授权 TFTP 发布与仅控制本板 USB-C 的继电器自动开关继续有效。

原始只读登记为 system 的 `artifacts/storage-media/20261011T084459Z/identity.json`。操作前重新核对 63,281,561,600 字节容量、512 字节扇区、USB 读卡器 `05e3:0764` / 序列号 `000000002964` / 位置 `0x01240000` 和四个原始分区 UUID，同时排除 Repository 实体盘。盘号只作为本次解析出的操作入口，不作为长期身份。

## 主机准备结果

system `23b18ad` 提供离线 GPT/身份/高低地址样本生成器及七项主机测试；这些测试 PASS，不等于原始布局已写到卡上。`a66802e` 定义通过宿主管理接口准备的临时数据卷准入方式。实现文档为 `docs/storage-media.md`。

首次管理员进程无法写 Repository 日志目录；复制固定文件和本项目虚拟环境到私有临时目录后，第二次管理员认证成功，但打开 `/dev/rdisk4` 仍返回 `Operation not permitted`。`raw-attempt-failed.json` 明确 `written=[]`：未执行任何原始扇区写入。未更改系统隐私或访问控制设置。

随后使用 macOS 磁盘管理接口成功建立 GPT、单个 `CASXI_TEST` exFAT 数据卷和零 EFI 系统分区。写入 `CASXI-MEDIA.json` 与 1 MiB `READBACK.bin`；两文件重新打开逐字节比较、分区表检查、只读 exFAT 检查以及检查后的再次文件摘要核对均 PASS。最后安全弹出，外部实体磁盘清单中目标消失。临时提权副本经归档核对后删除。

实际卡绑定来自 `managed-binding.json`，不能使用同目录未应用的 `manifest.json`：

- GPT 分区 UUID：`28036A52-2B91-4DAB-A919-52DB1F5BD9D3`，Basic Data 类型；起始 LBA 40、123,596,720 个扇区。
- fixture UUID：`17f8a145-4b38-4319-8c4f-3a4a8c47cca8`；exFAT 卷 UUID：`C9AAEDF6-8D39-32D3-915F-9AC12187C55E`。
- 后续写入上限：绝对 LBA 4096 起、131,072 个扇区（64 MiB），当前尚未初始化。初始化后不再把原 exFAT 文件系统视为有效；GPT 身份继续保留。
- SD CID 尚不可通过 USB 读卡器取得；Pi 5 必须先以只读路径核对 CID/CSD、容量及主备 GPT，再绑定初始化和写入权限。不是自动格式化未知介质。

私有目录：`artifacts/storage-media/20261011T111100Z-prepared/`。`managed-preparation.json` 为 `PREPARED_VERIFIED_EJECTED`，SHA-256 `ff6acbf45ce545baa4d83d124377567b468d4685afa97316db71fa9424da6637`。`managed-partition.log`、`verifyDisk.log`、`verifyVolume.log`、失败记录、原身份、源文件摘要及 handoff 分别保留；主机文件回读不作为原始扇区或实机耐久证据。

用户已确认卡装回 Pi 5、保持断电，GPIO17→1kΩ→GPIO27 保持不变。最后 OFF 为 `artifacts/pi5-relay/20261011T112558Z-3de1ebf2/summary.json`，只有命令发送收据，没有电气反馈。实际硬件夹具现包含这张测试卡，后续不能复用无卡断言；精确网络镜像及存储身份必须各自验证。

# 共用原生启动与内存授权

日期：2026-10-12（America/Los_Angeles）。system 本地提交 `293cc6abcffeb00f070bb146d7d33bc43745ec15`，分支 `feat/runtime-foundations`。M07/T01 的共用原生启动与授权内存子范围 PASS；完整 T01–T02、完整审计及 SMP 继续 IN PROGRESS / QUALIFIED。未合并、推送或修改 Linear。

## 实现与边界

CRT 与服务控制器共用停止态参数页复制、Memory grant、私有页映射／撤销和退出关闭。每次调用短暂借用对象、域、能力与 VM 注册表，返回内核永久根后处理，借用不跨 EL0 执行。仍为序列控制器，相关 CPU 必须停止；此重用不构成共享地址空间或 SMP 接入。

服务监督者可用原生启动接口配置不可变参数页、私有内存授权和接收端点。独立 Rust no_std 文件客户端检查参数、零初始化 RW/NX 页、真实文件 RPC 后的内存保持、无权映射拒绝和旧撤销收据拒绝。先提交一次不可读的参数页，在域分配后失败并完整回滚，再启动有效客户端。原生专用的监督者入口放在独立模块，普通服务没有无用入口。

文件收据 v3 保留 86 次请求、16 次服务拒绝、两次服务替换，要求六个任务创建／销毁（包含未发布回滚）、一次参数拒绝、一次堆映射／撤销、两次内存拒绝，恰好一条被排空的 abandoned wait。关闭后的能力、内存注册表、对象、页表、ASID、物理页和预算均恢复基线。客户端仍是 no_std；尚未执行 C stdio 或其他语言的标准库 I/O。

## 验证

- 最终 918 Rust PASS／6 忽略、609 Python PASS，主机和目标 lint、格式、330 个本地文档路径及空白检查通过。没有新增主机用例；新增启动／堆场景通过真实原生文件工作负载验收。
- 33 次最终模拟启动 PASS：缓存文件三次、无缓存和常规文件各一次，缓存 CRT 一次，每次两周期；完整存储前置一次及管理更新／保存恢复 26 次。
- 同一 Pi 5 候选四次网络冷启动 PASS：一次 CRT 两周期、三次 RP1／GPIO IRQ／UART／标准流／文件联合组。新原生文件场景实际六周期；未访问实卡、未做 Pi 5 四核、性能比较或 GUI 验收。
- 123 项静态定义、153 文件／751 处 unsafe 和汇编词法绑定通过，不能据此授权并行。内核限定直接链最大 60,560 字节，异常链最大 9,120（另计向量 304）；file-client 1,952、files 1,952、platform 3,296、volume 2,544、recovery 2,880，均在各自 4,096 字节用户栈内。限定栈 QUALIFIED，完整最坏界 NOT_PROVEN。

首次严格目标 lint 发现原生方法被两个普通监督者编译但未使用；已拆到独立模块并重新运行最终检查。失败日志与此前通过的运行保留，不混入最终源版本的 33 次模拟计数。

## 精确身份

聚合 `artifacts/native-launch-validation/20261012T112854.876108Z/summary.json`，SHA-256 `cc45660a4b98622ec97939b10f4dd6d6613e7abba57de162e128c55199c4b723`；相邻 `commit-acceptance.json` 校对 884 个提交文件，SHA-256 `58baa09da691d1bbd1361a1de6223f739702ab7f86be931e8bf55472d20d323b`。

实机矩阵 `artifacts/pi5-native-launch-regression/20261012T112407.825089Z/summary.json`，SHA-256 `05926db96fdc1c36fc4d3375a675fd81a29add002589bb6eedd3a68f14f69fa7`。冻结包 `artifacts/pi5-kernel-boot/20261012T112405Z-2c00062a`，bundle SHA-256 `7595b757ba652cfd2bfff8cbe4b36bcac9e7faa01fcefb1109e3587783dd2705`；ELF `b9c6fed82345351b6642ecab9ac95d0f70b35cfe1db8ea7e37da64754158e7b0`，build-id `4bd0f22caf67142c069f35113926450c6e5fe61f`；镜像 `d7bcbbc64b31f2178653336ea046dbed9988ed5df3bde30080771f69dbb25ee9`，2,240,520 字节。

最后会话 `artifacts/pi5-local-irq-hardware/20261012T112730Z-f9674119` PASS；OFF 指令收据 `artifacts/pi5-relay/20261012T112838Z-5c83e082`。继电器没有电气反馈，TFTP 保留此候选。固定包创建时的 NOT_RUN 不被覆写，实机接受状态由矩阵单独绑定。

## 下一实现范围

接 C errno／stdio、标准流以及正常退出的 atexit／析构／缓冲清理；用可观测的文件结果区分 main 返回、exit 与立即退出。随后完善一般入口、独立 SDK/sysroot 和真实 Rust std/C++/Go 切片。E07 完整语义审计、多核调度剩余竞争、跨核回收、Pi 5 四核以及真实 CAS/UI 的 E05/E06 保持独立验收。

# 原生 C 标准流与退出

日期：2026-10-12（America/Los_Angeles）。system 本地提交 `d551c3b27c9834164993aebc40ffbba37e3d9518`，分支 `feat/runtime-foundations`。M07/T01–T02 的初始线程 C stdio 子范围 PASS；完整 T01/T02、依赖语义审计及 SMP 仍为 IN PROGRESS / QUALIFIED。未合并、推送或修改 Linear。

## 实现与边界

真实 newlib C 程序现在通过独立 EL0 文件服务和会话流服务进行 I/O。初始化先建立 TLS、Memory 授权和经根监督者认证的服务／通知授权，再运行构造函数。C shim 使用安装的 newlib 头文件及实际 errno／文件标志，Rust 只持有私有描述符和 RPC 状态，不解释 FILE 或重入结构。

新增有界原生装载配置：512 KiB 不可变窗口、受权私有数据及计费的 16 KiB RW/NX 初始栈，两侧 guard 不映射；原服务配置保持独立。完整段计划在分配前拒绝混用配置、W+X 或越界。启动解析函数在调用应用前返回，避免把其大帧保留到 stdio 调用期间。C 程序实际写读 12 KiB 栈数组并检查地址范围。

标准输入使用有身份的保留完成与明确释放确认，通知只提示重新查询。取消与完成竞争保留胜出结果；释放失败不发布字节或启动下一次读取。输出通过 64 字节有界环及短写／背压处理，丢失传输回复不重试。通知接收线程已结束时，服务解除该唤醒目标，保留会话输出供所有者读取。

实际 C 检查覆盖整数 snprintf 及截断、缓冲文件写入、seek／EOF／clearerr、errno、stdin EOF、128 字节 stderr，以及错误方向／只读写入／标准流 seek 拒绝。main 正常返回和 exit 均得到精确 CMBAD 回调／析构输出并由 C 库刷新；_Exit 得到空的缓冲输出。监督者特意在应用死亡后读取正常输出，再在接收阻塞态停止服务并排空资源。三种程序与两种服务都独立拥有地址空间。

构建收据绑定 20 个实际强符号来自 newlib libc，配置头文件、编译器、链接图、目标库及 sysroot 配方。C sysroot 本身仍为既有初始线程配置。非独占创建／截断和 append 不支持；POSIX 元数据、PID／信号明确失败。没有完整 libc、通用应用入口、Rust std、C++ 或 Go 验收。

## 验证

- 927 Rust PASS／6 忽略、614 Python PASS；14 项新增主机用例覆盖装载／栈规则、流完成竞争和收据拒绝。格式、主机／用户态／Pi 5 lint、336 个本地文档路径及空白检查通过。
- 最终 33 次模拟启动 PASS：缓存 stdio 三次、无缓存／常规 stdio 各一次、缓存 CRT 一次，每次两周期；存储前置一次和恢复场景 26 次。
- 同一冻结镜像五次 Pi 5 网络冷启动 PASS：stdio 三次共六周期、18 次 C 程序执行；CRT 一次；RP1／GPIO IRQ／UART／标准流／文件联合组一次。页、对象、等待、能力、ASID、堆与预算均按收据恢复。未访问实卡，未验证 Pi 5 四核、性能比较或真实 GUI。
- 文件收据更新为 v4：三个服务实例均先进入 receive 再停止，恰好三条被排空的等待，不依赖调度时机。stdio 每周期恰好六条服务等待被排空。
- 127 项静态、156 文件／784 处 unsafe 与汇编绑定通过，不能据此授权并行。Pi 5 内核限定直接链最大 60,560 字节，异常 9,120 加向量 304；C 程序 13,744／16,384，监督者 1,712／4,096，流服务 336／4,096。限定栈 QUALIFIED，完整最坏界 NOT_PROVEN。

首次实机在流服务异常退出处失败。随后加入应用先结束、再读取其输出的确定性模拟场景，复现向死亡接收者发通知返回 INVALID_STATE 的路径；修正后上述最终回归通过。链接顺序、不可变窗口容量及严格 lint 的早期失败日志保留。第一次聚合误收录自身仍在写入的输出日志，已标记 SUPERSEDED；最终聚合排除该日志并保存生产脚本，原始测试结果未变。

## 精确身份

聚合 `artifacts/native-stdio-validation/20261012T131128.662625Z/summary.json`，SHA-256 `5db18df825b318a826fc481396519217ff4a1e5b6cc091b823e3d3531fc08998`；相邻 `commit-acceptance.json` 逐个核对 894 个提交 blob，SHA-256 `50fe4f21391954118be32c7b610fca26b42cb3e0945591bdc1effbce2b63698d`。

实机矩阵 `artifacts/pi5-stdio-regression/20261012T130324.114591Z/summary.json`，SHA-256 `db0e80eed6b7d4b477312b25b38e03ef9e8aa1c5102856fd11a1b220b3e5254f`。冻结包 `artifacts/pi5-kernel-boot/20261012T130239Z-3a65f12d`，bundle SHA-256 `d1afd79443cf3e0b38bc5d0a1503531007c23c6c6a12dffa1c4902f31cb47e27`；ELF `663bad0af24e3bdc2e61b60a83ef6fe5a8e241360009a1a7890dfdca869695f5`，build-id `cd6b510becda808ea372a0c49507894a7ff26e03`；镜像 `e2046c9844998631648b0c9230a947e6242743f10a8857e1eeebfef498d7859b`，2,363,400 字节。

最后会话 `artifacts/pi5-local-irq-hardware/20261012T130817Z-57aeb37d` PASS；OFF 指令收据 `artifacts/pi5-relay/20261012T130932Z-8970fe20`。继电器无电气状态反馈，TFTP 保留此候选。冻结包创建时的 NOT_RUN 保留；实机接受状态由独立矩阵绑定。

## 继续顺序

先补齐真实配置、平台接口／测试关系和传递许可输入的语义审计，再完成一般入口与独立 SDK/sysroot 和真实 Rust std/C++/Go 切片。SMP 保持固定映射门，继续 IPC／取消／唤醒竞争、跨核确认回收和 Pi 5 四核；真实 CAS/UI 接入后执行 E05/E06。单个 C 切片不关闭这些任务。

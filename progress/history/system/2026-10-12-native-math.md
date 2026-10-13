# C 数学库与浮点环境

日期：2026-10-12（America/Los_Angeles）。system 本地提交 `7f9107adf62294f6ff9464f977fe01e8d0e861cb`，分支 `feat/runtime-foundations`。M07/T02 的所选 C 数学函数及初始线程环境子范围 PASS；完整 M07/T01–T02 保持 IN PROGRESS / QUALIFIED。未合并、推送或修改 Linear。

普通 EL0 C 消费者实际调用固定 newlib 的 21 个数学/浮点环境入口。31 个有限 binary64 向量由独立 Decimal 算法在 100/180 位精度生成；另验有符号零、分解/取整、定义域/极点/溢出/下溢错误。两个进程保留不同舍入模式、异常标志和 TLS errno，经历真实定时抢占及主动让出后仍一致，最终正常析构并回收。

## 链接来源与重建

初次仅添加 libm 归档时，Rust compiler-builtins 的弱符号仍提供部分数学入口，消费者退出断言失败；未记录具体失败算例，不作推断。随后整体强制装入 libm 遇到上游 `frexpl` 重复成员，构建失败。最终按实际强符号提取 17 个未修改对象，仅此归档强制装入，其余 libm 延迟链接；链接映射逐入口核对来源，缓存绑定对象、映射和编译输入。Python 名称遮蔽的中间失败也保留。

两次独立提取/重建的选定归档逐字节一致，SHA-256 `32635010bb16f0310a883054f2f52dbe0c8fc0f1ff5426cb881c45ffb164c553`。这是所选归档的一致性，不新增完整编译器或全量 sysroot 的封闭性结论。原 newlib sysroot 双次重建见 [初始 C 库](2026-10-11-native-libc.md)。

## 验证和收据

- Rust 905 PASS / 6 忽略、Python 609 PASS；主机及目标 lint、格式、326 个本地文档链接和空白检查通过。
- 本轮软件矩阵 15 次 QEMU 启动 PASS：缓存 CRT 三次、无缓存及常规各一次，每次两周期；正常跨核分派六次、运行中取消四次。修正后的先行缓存检查另保留，不重复计入矩阵。
- 同一 Pi 5 镜像四次独立 TFTP 冷启动 PASS：三次 CRT、共六周期；一次 RP1 GPIO/IRQ、租约交接/故障隔离及 UART/等待回归。无 SD 请求，无 Pi 5 SMP 验收。
- 静态/unsafe 词法清单 122 项、151 文件、745 处通过，parallel_admission=DENIED 保持其原范围。内核直接栈链最大 60,560 字节，异常链 9,120 字节（向量另计 304）；原生应用直接链 2,368/4,096 字节。限定栈 QUALIFIED，完整最坏界 NOT_PROVEN。

聚合 `artifacts/libm-validation/20261012T095905.565939Z/summary.json`，SHA-256 `dbfc82e91b0af2be47b4bfcf9d8caf5bf831d7076ab39244e9cec7727b5f51e7`；相邻 `commit-acceptance.json` 核对 871 个提交文件与验收输入一致，SHA-256 `9f38d7a271d4ebcc56c2c705c54a12332174b97e7c154195debdf29404ed6143`。

实机矩阵 `artifacts/pi5-libm-regression/20261012T095442.203828Z/summary.json`，SHA-256 `af21f1d8441918948a68a5b3a9f60b103a01649a46f74f7f4ba97ffaff8b5593`。冻结 bundle `artifacts/pi5-kernel-boot/20261012T095440Z-a085109d`，SHA-256 `511c4c2da7ff4b1b45023a9ed3f1b7d612810d2e2d0d41ddaf68c400943c1ed4`。ELF `e127f9c3c9acca2d718c5cbd1f8fc86fec7b66a7d3541ffdbbaf18a2d08b754a`，build-id `79d7727bf58696b7d70fd704199ace6ef1b0c679`，镜像 `ac15164f2551e869015607fbc2c3cef02b2950c65bcc584f41cd1e215fd91564`，2,215,944 字节。TFTP 当前保留该候选；结束 OFF 指令已发送，继电器没有电气状态反馈。

## 尚缺范围

有限算例不证明 libm 全域正确舍入；其他数学接口、float/long double/complex、同进程多线程及信号另验。C 格式化/文件/标准流、Rust std、C++ 和 Go 的真实目标切片，以及一般入口、完整 SDK/sysroot、完整依赖语义审计继续开放。后续先打通共用授权 I/O 与现有 EL0 服务，再把语言适配接到真实往返；SMP、E05/E06 和真实显示/输入的门保持独立。

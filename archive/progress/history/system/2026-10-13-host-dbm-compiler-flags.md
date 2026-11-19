# 宿主 DBM 提供库与原生 C 编译参数

日期：2026-10-13（America/Los_Angeles）。接续[宿主配置与 CA 数据](2026-10-13-tool-selection-ca-data.md)，按[有限审阅范围](../../../plans/archive/system.md#t00-审阅粒度与有限交付)交付实际平台配置和接口责任。M07/T00、M14/T00 保持 IN PROGRESS / QUALIFIED；M08/T00 已启用本地实现范围保持 COMPLETE / PASS；E03、E05/E06 暂缓。

## 已完成的交接

| 范围 | 本批完成 | 后续责任 |
| --- | --- | --- |
| M07/T00：Perl DBM／crypt | 保留全部 47 个 Linux XS 候选；DB_File 选择 BDB 5.3.28+dfsg2，GDBM／NDBM／ODBM 选择 GDBM 1.24 及 compat，crypt 选择 libxcrypt 4.4.38。复用现有来源锁的 orig 归档，明确空补丁列表；固定五条头文件／ABI／链接关系、私有搜索路径、MakeMaker 覆盖和相关测试入口 | 实际受控构建、生成头文件、链接器／加载器结果及原生接口测试 NOT_RUN。Texinfo 已选择测试中的 Data::Compare／Test::Deep 来源与实际执行依赖、所选代码材料的许可归属仍 AUDIT_OPEN |
| M14/T00：Lean C 编译参数 | 固定 cc 1.2.17 与 bundled zstd 所用 release 参数、默认／继承／显式／环境覆盖顺序，以及 target／sysroot／Cortex-A76／AAPCS64／PIC 约束；覆盖交叉与设备本地两个 HOST 模式 | SDK 准入实现、真实探测、编译与目标测试 SPECIFIED_NOT_RUN；未解决的平台提供者、生成表来源及适用测试依赖继续具名保留 |
| M07/T00、M14/T00：审阅范围 | CPython provider、Lean 和父契约统一为：深入自研／修改移植代码及相关平台、ABI／FFI、unsafe、并发、所有权和错误路径；固定上游通用算法与适用测试属于明确的信任依赖。未选中的测试／dev／CI 不自动递归成为前置 | 完整必需配置、依赖、来源／许可和平台接口测试对应仍须完成；不能用信任边界隐去未知项，也不宣称上游全部正确或完整生态已验收 |

Perl 选择的主机库与 CPython 目标 GDBM 1.26 分别记录；Debian 已打补丁的 seed 二进制不作为未打补丁源码构建的 ABI 证据。路径／环境检查只核对规定的归一化值，不证明真正使用了对应头文件、库或加载路径。

cc 的可选参数探针会编译并链接，但不执行目标程序；成功要求退出码为零且 stderr 为空。上游调用者可在探测失败或出错后直接省略参数，因此所规定的准入必须识别损坏 SDK／CRT／链接器，不能把环境失败当作普通“不支持参数”。必需 ABI 参数通过明确的 CFLAGS 传入，两种 HOST 的实际执行均未运行。已有声明依赖图和静态配置推导直接复用，不重新逐函数审查通用算法。

## 验证与发布

- 617 项相关工具测试 PASS：CPython provider 17、Lean 472、宿主工具 39、seed 50、target 8、engine 31。没有用数量推算整体完成度。
- 实际来源核验 PASS：宿主工具 204 个既有／新增配置成员、25 个 DBM／crypt 提供库成员，以及 seed 的 1,142 个来源成员；Lean 的 47 份固定归档及父契约通过。OCI 镜像字节本批未重扫，image_bytes=NOT_CHECKED。
- 1,295 个仓库输入在验证前后保持一致，并与提交中的 Git blob 逐项对应；文档本地链接和空白检查通过。独立复核检查实际提供库选择、标志顺序、探针及错误处理，八个子范围文件与冻结回执一致。
- 本批没有内核、架构、固件、形式化或 Cargo 源码变化；没有新增 QEMU、Pi 5 或原生运行结论。此前完整 Python 套件的两项形式化适配错误仍未解决，本批未重跑完整套件，不授予完整形式化验收。
- CPython provider 保持九项 AUDIT_OPEN 和 SQLite 扩展测试 SPECIFIED_NOT_RUN。标准库持久映射和检查器保持原样：40 个已深审映射、249 个必需未映射模块；[分层状态提案](2026-10-13-provider-selection-fixture.md)仍未应用。

system 提交 `323eeed259c3bbba3b27b541b0a949b4645a2d5c` 已推送 `origin/docs/audit-closure`，远端回读一致，工作区干净。本批没有新增 main 合并。以下路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/audit-host-flags-integration/20261013T214258.249362Z/summary.json` | `12d940383f790ce65154448a4c4a0f02f01d90fcac2cb56b588fc7a4c896102b` |
| 同目录 `commit-binding.json` | `14fecd739f4ab9c6b339011551b49dbbd6f5d7c0d6cbdb088cffb1b0f93b1500` |
| 同目录 `host-sources.json` | `1031b6822eef6150876473143783658b52c5c1d31cf895ef0b17ef7723da004e` |
| 同目录 `lean-source/summary.json` | `34de4d7ee2bcc10e14900f11a936a3ae3fd00a29975081b5caea2838a83d33e9` |

## 下一条依赖

优先补齐 Texinfo 已选测试的两个实际提供者及执行依赖身份，继而按有限交付表处理尚未明确的配置、来源／许可及平台接口。已明确的 Perl 选择和 Lean 参数／失败规则交给后续构建实现复用，不因尚未执行而重开源码选型，也不引入这些提供者自身的全部测试或开发生态。完整运行时／SMP 实现仍按现有顺序，在适用 T00 审计完成后继续。

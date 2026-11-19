# System 复制协议与原生提供库审计

日期：2026-10-13（America/Los_Angeles）。继续按[审计关闭后先合并源码](../../../plans/archive/system.md#本阶段收敛与关闭检查)执行。**M08/T00 当前已启用本地源码 COMPLETE / PASS；M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED。** 完整 CPython 生态保持必需，E03、E05/E06 暂缓。前批见[依赖配置、所有权与测试来源审计](2026-10-13-provider-ownership-audits.md)。

## 本批关闭的有限缺口

- M07/T00：补入固定 tempfile／fastrand／cfg_aliases 的本地源码、许可、接口和测试关系。临时路径创建与清理、非密码随机数、条件配置生成分别定义；test_set_len_file 的内存分支和 jobserver 的删除后建 FIFO 路径窗口有明确限制。完整 rustix／libc／nix／std、独立测试依赖和外部改编来源仍待审查。
- M14/T00：新增 copy／copyreg／types／_types 四模块及完整 SimpleNamespace 提供者；新增 16 组语义，现为 **29 模块、112 组语义、314 个来源，260 个必需模块未映射**。回调副作用、失败后的部分 memo／注册表、可变 slot 缓存和原生类型所有权对应到具体源和测试。其余类型／解释器／线程提供者仍开放，未执行上游测试。
- M14/T00：补入生产 zstd-sys 的六组构建／稳定 FFI 契约，区分声明布局、流式错误后的 reset／退役、字典所有权、分配和线程配置。固定成员库存与完整函数体审查分开：未审完整 C 算法、实际编译器／SDK、深层许可／测试来源和未启用配置仍为 AUDIT_OPEN。Lean 子审计现有 1187 来源、125 家族、121 测试记录和 92 项发现。
- M14/T00：Tomli extras 的 321 个复制成员已对应到两个固定 toml-test 版本。219 个 TOML 输入逐字节一致；102 个 JSON oracle 仅接受已审的数组／类型表示与九处等价标量拼写变换。56 个本地 extras 单独绑定。两个原始 COPYING 一致，独立 MIT 通知须随复制数据保留；这不声称证明原作者实际复制命令、完整测试运行器依赖或整体分发许可。

## 验证与范围

冻结后的 **1,555 项本仓 Python 工具测试、五组实际来源核验、文档链接及空白检查 PASS**；1,161 个输入与最终提交的 Git blob 逐一绑定。新增拒绝检查覆盖来源／成员漂移、许可遗漏、测试对应和语义约束削弱。映射与摘要保护记录一致性，不代替源码语义论证，也不等于原生能力通过。

没有执行下载的上游源码或目标程序，没有新增 Rust／QEMU／Pi 5 运行验收。相对并发审计基线 `e9e2dfd` 的内核运行时代码未变。仅本地提交，未合并 main、推送、更新 Linear 或操作硬件。

本地提交：

- `50aa363adf4a48a5a70ab58e710946959083380c`：docs(runtime): bind temporary resource and alias contracts。
- `dcd1ef79a2c900ffaaa66ca71db65303ef16a33c`：docs(python): bind copied extras data and notice origins。
- `7a84da27d58ce94666b74a95fd7abd4410509e38`：docs(engine): map copy protocols and native compression FFI。

以下收据相对 `casxi-system`：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/upstream-audit-integration/20261013T174745.273681Z/summary.json` | `f56a561cff769bc351fec143e8687a38c70882a9b3f884b5971061b0d7806eb0` |
| `artifacts/upstream-audit-integration/20261013T174745.273681Z/commit-binding.json` | `d6225f0955b4af4071184e2c8ec858cc739e7c65e5db23360a84d18f173805b6` |

## 剩余工作与合并门

M07/T00 继续补全传递提供者、有效生成配置、嵌套许可和接口／测试关系；M14/T00 继续补全剩余 CPython 模块、解释器 PAL、原生 C 提供者及包构建链。已定义且归属明确的后续执行验收可以保留 NOT_RUN；未知依赖、配置或语义不能改名为后续实现而关闭。

三个 T00 全部关闭后，先复核分支和适用测试、合并源码，再恢复 M07/T01–T02 与 M08/T01–T04；本批不改变这一顺序。

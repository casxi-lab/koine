# M07/T00、M14/T00 剩余审计收敛

工作状态：IN PROGRESS；验证结果：QUALIFIED。用户要求优先收敛这两个 T00，并在每批适用验证后提交推送。本文只登记实际完成的批次；任务关闭条件仍以 [System 计划](../../../plans/system.md#本阶段收敛与关闭检查) 为准。

## Hurd 来源分类修正

- system 提交 `89f23c5471baff0b440c684b4555c818a9d05f84` 已推送至 `docs/audit-closure` 并回读一致。
- 原分类仅排除 `sysdeps/mach/`，漏排 `sysdeps/hurd/` 和顶层 `hurd/`。修正后，三个 System V IPC 包装头归回 Hurd，三个头的外部调用者清单移除 Hurd 私有代码；公共 IPC 头仍选自 `sysvipc/`。
- 128 个头名、58 个通用候选、31 个直接系统调用位点与 67 个关键词出现次数不变。存在 Hurd 对应文件的通用候选从 18 改为 21，其中新增三项是内部包装而非 ABI 覆盖，不能据此判定公共头需要替换。
- 适用的四组回归共 **76 项 PASS**：Linux 层清单、glibc stub、glibc 原生配置、engine target contract。新增反例覆盖三个 Hurd 根、只被 Hurd 引用的头、IPC 包装和相似但不属于 Hurd 的路径。
- 固定 glibc/CPython 源归档重算 `SOURCE_INPUTS_VERIFIED`；最终内容收据为 system 相对路径 `artifacts/glibc-linux-layer-dispositions/20261016T013141.384604Z/summary.json`，SHA-256 `13c15d3ca6481cf1361af0a9e65e3131f125564021026291cc7c5d360065b4cf`。
- 文档/JSON 对应、相对链接、空白与受保护内核范围检查 PASS。没有原生构建、运行或新的完整形式化验收。

## 剩余范围

M07/T00、M14/T00 均未关闭。下一批核对 58 个候选头在计划 sysdeps 搜索顺序下的实际选中来源、空占位与本机 ABI 需求，再继续运行时和 Python 配置、来源/许可证及测试对应。存在同名文件不等于可复用；未来运行义务也不能承接尚未确定的接口或依赖。

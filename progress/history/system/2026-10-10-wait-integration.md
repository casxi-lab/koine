# T05 合并与远端基线

日期：2026-10-10（America/Los_Angeles）。范围：用户授权将 T05 合并至 main 并推送，再推进 T08。

- system：`main` 从 `88eba41` 快进至 `4d9ac9f535c0465b21d1a9053061c6151aa95475`，GitHub `refs/heads/main` 回读为同一提交。
- build：`main` 从 `14159db` 快进至 `3230ee70e3cde5f8e9856c32ce9dda5f3954b721`，GitHub `refs/heads/main` 回读为同一提交；本记录为其后的协调补记。
- 两次合并均无冲突或源码树变化，没有改写历史。system 的 438 个 Git 跟踪文件逐个 SHA-256 与最终 T05 验收清单一致；build 文档检查为 88 篇、526 个链接、23 个锚点，全部通过。
- [T05 软件验收](2026-10-09-shared-waits.md)的范围保持不变；合并/推送不新增硬件、SMP、最坏栈界或性能证据。
- 后续实现分支为 `feat/synchronous-budget`，协调分支为 `docs/system-synchronous-budget`。按[执行顺序](../../../plans/archive/system.md#研究吸收后的执行切片)推进 `system/M05/T08`；新实现单独验证和提交。

本次未操作 SD、串口或 Linear，也没有合入其他 CAS 工作分支。

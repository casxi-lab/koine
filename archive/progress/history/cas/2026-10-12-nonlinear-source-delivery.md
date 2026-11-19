# 2026-10-12 非线性功能源码交付

用户批准“推送并合并”后，核对 Repository 挂载身份、两个独立工作树、远端 main 和本地验收来源，再执行普通 PR 合并。此前的 [本地综合验收](2026-10-12-nonlinear-modeling-acceptance.md) 保留其当时“未推送/合并”的事实，本记录补充后续源码交付。

## CAS 实现

- 功能分支 `feat/nonlinear-modeling` 推送来源为 `da8a9af6cd6404537314cd772216eebd8fef107e`，含 F32–F40 的三个实现提交；基点 `8705d9665d3c6ed416fe438cd6d3f018dfb6b0c9` 未前移，无源码整合改动。
- [CAS PR #7](https://github.com/erthoaers/casxi-cas/pull/7) 于 `2026-10-12T19:27:54Z` 合并，远端 `main` 回读为 `d87d2bc5b4a7f00fad993b150cde5775557deebc`。
- 已核对实现提交可从远端 main 到达；二者 Git tree 均为 `bb427ff6f842f7dc35c91a1152187c6a102c79b8`，完整 diff 为空。原验收的 506 文件、84 个功能/参考门及 `commit-binding.json` 继续绑定同一源码，未重复生成数学验收结果。
- 包保持 `0.4.0-dev.1`。本次没有创建 tag、Release、crates 包或提升 RC。

源码合并时 PR 的 [自身基线观测](https://github.com/erthoaers/casxi-cas/actions/runs/38297695213) 为 IN PROGRESS，合并触发的 [main 观测](https://github.com/erthoaers/casxi-cas/actions/runs/38297822569) 为 PENDING；后续结果以各 run 为准。远端 main 当时未配置 required status checks，本次使用正常 merge，未绕过保护或改变 CI。这里确认本地功能验收及源码交付，不把尚未完成的远端观测记录成 PASS，也不将观测当作 0.4 性能成熟或发布资格。

## 协调记录

功能验收记录来源为 `74077b4371b6a3657a27110f9943c272830af950`。已将远端 `main@38c51456c063ef4aebf889d9315631daee640811` 的九个 System/形式化提交整合至本分支，整合提交 `7d30fed1eb3b5aa2459b707f5a8f8ea74abe00ac`。唯一冲突在 `progress/WORKSPACE.md` 的相邻两行：保留本轮 CAS 入口和 main 的最新 System 来源；其他任务的内容按 main 保留。

本记录和当前状态由 [build PR #6](https://github.com/erthoaers/casxi-build/pull/6) 交付，最终合并提交与时间以该 PR 的远端合并记录为准。文档更新后运行本仓 `.venv/bin/python scripts/check-docs.py`、`git diff --check` 和暂存差异检查；PR 当时没有远端检查任务。功能与性能主线的验收范围、原始收据及其他工作树不因源码交付改变。

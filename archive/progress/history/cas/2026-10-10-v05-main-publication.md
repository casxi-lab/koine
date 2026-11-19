# 2026-10-10：v0.5 主线合并与远端核对

用户批准“先合并推送”后，核对迁移盘 UUID、两个工作区的未提交状态及 origin，先 fetch，再分别集成组件源码与协调记录。

## CAS 源码

`casxi-cas/main` 从 `9e9b161dcedac25a46da5b17b85a0b6439c5fb2d` 快进至 `dfe60be1997c74572d4622a8acd93c26a51c4f46`，纳入 M15–M27 的 13 个提交，包版本 0.5.0。主线没有分叉或代码冲突，不创建额外实现提交。

使用 atomic push 同时更新既有 origin 的 `main` 与 `feat/algebra-advancement`；随后 `git ls-remote` 回读两者均为 `dfe60be1997c74572d4622a8acd93c26a51c4f46`。远端为 `https://github.com/erthoaers/casxi-cas.git`。

合并前重新核对 [v0.5 验收](2026-10-10-advanced-functions-v05.md) 的收据及全部 262 个文件摘要，与已验收提交逐文件相同。50 步、debug/release 各 283 Rust / 311 PTY / 3816 参考请求的原收据继续适用；没有源码变动，因此未重复执行整套数学测试。原始记录中的“尚未合并/仅本地”保留为当时事实，当前主线身份以本记录和项目页为准。

## 协调记录集成

协调合并使用 `casxi-build/main@1d30d6c4950723ec4e4f0250aedcefd018c0a08f` 与 CAS 记录分支 `e5933e311ba984b3c1f65d5806a9dde2d60c27bf`。双方只在 `progress/WORKSPACE.md` 冲突：保留 main 的系统/协调入口，补充独立 CAS 协调入口并更新 CAS 核对提交。系统进度、计划、架构和研究记录保持 main 内容；本次差异限定为 CAS 验收/项目记录与工作区索引。

合并后的文档链接、状态/任务和暂存差异检查通过后提交。既有 CAS 与协调主题分支保留，功能工作区回到对应主题分支；性能和系统任务的 checkout 不切换、不重置。Git 合并推送没有改变主机/系统/真机验收范围，也不代表已创建 GitHub Release 或执行性能候选采用。

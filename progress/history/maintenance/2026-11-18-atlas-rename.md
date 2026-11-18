---
kind: maintenance
date: 2026-11-18
prs: [koine#474, koine#476]
merges: [koine@8b3db6bc, koine@4d5d455d]
---

# 2026-11-18：工具 casxi-atlas 改名为 atlas

- 日期/时区：2026-11-17 至 2026-11-18（America/Los_Angeles）；下文的 UTC 时间取自命令输出与收据，日期都是 2026-11-18。
- 依据：负责人 06:20–07:17 UTC 经提问的答复与 09:23 对第 18 步的答复（下表）。改名方案、复核与答复摘要在项目组工件目录 `artifacts/doc-governance-2026-11-17/atlas-rename/`（`plan-draft.md`、`review.md`、`owner-answers.md`，不入库），第 18 步之前逐字的问题与答复记在 homelab-build 专项 `casxi-atlas` 的 `logs/2026-11-18-01-rename.md`（homelab-build #135，合并为 `85002af8`）。按方案，koine 一侧作为负责人决定的维护项办理：不对应任何任务行，不占活动位，不计入任何任务的预算（同 P0）。
- 执行：代理在负责人本机执行；koine 一侧的 worktree 为 `worktrees/koine/atlas-rename`（K1）与 `worktrees/koine/atlas-rename-record`（K2，本记录）。
- 工作状态：COMPLETE（切换与负责人验收：homelab #202 已合并，负责人第 18 步答复“都成功了”）。K3、24 小时日志查看与清理未做，见文末。

## 负责人的决定

| 事项 | 负责人的答复 | 内容 |
| --- | --- | --- |
| 起因 | “连基础设施一起改” | 工具 casxi-atlas 全面改名为 atlas，域名、登录、Tunnel、镜像、GCP、launchd、钥匙串与 web 应用一并改；推荐项“只改文档与界面 (Recommended)”未选 |
| D1 新名称 | “公网内网都改 (Recommended)” | 公网 `atlas.erthoaers.com`，内网 `atlas.lab.erthoaers.com`；命名空间、authentik 组 `atlas-viewers`、镜像路径 `atlas/atlas` 等由此推出 |
| D2 切换方式 | “一次切换 (Recommended)” | homelab 只开 1 个 PR，公网证书只重签一次；中断不超过 60 分钟，合并 30 分钟后新名称仍不可用就整体回退 |
| D3 旧名称 | “不跳转 (Recommended)” | 旧名称不跳转到新名称 |
| D11 批准 | “全部一次批准 (Recommended)” | 全部对外步骤一次批准，含新读取密钥、新上传令牌与钥匙串写入；任一检查或安全门不过就停下 |
| D5、D6 GCP 与凭据 | “新建一套并轮换凭据 (Recommended)” | 新建 GAR `atlas`、`atlas-publisher`、`atlas-reader`、pool `atlas-ci` 与 provider `github-atlas`，两份凭据都轮换；旧的一套在清理时删除 |
| D9 保留期 | “验收后即清理，7 天后删备份 (Recommended)” | 验收后（约 T0+1 天）删旧读取密钥、旧命名空间、旧 authentik 对象与旧钥匙串条目，此后只能向前修复；T0+7 天删旧 ACME 记录、旧 Longhorn 卷与 NAS 备份；T0+30 天删旧 GAR 仓库 |
| D8 homelab-build | “先关 M02，再开 M03 (Recommended)” | 只涉及 homelab-build 的记录 |
| 其余 | “全部按推荐 (Recommended)” | D4 新建 authentik 的组、provider 与应用；D7 homelab-build 专项 ID 保留 `casxi-atlas`，开 M03“atlas（原 casxi-atlas）”；D10 krepi 推送前检索模式加 `erthoaers[.]`；界面名 atlas；推送程序的状态目录 `mv` 到 `artifacts/atlas-pusher` |
| 第 18 步验收 | “都成功了” | 09:18 请负责人在 Mac 与手机上以新名称登录、删除旧 web 应用后重新添加，并把两种登录方式（新标签页、本窗口）各试一次；09:23 的答复表示这几项都可用 |

## koine 的改动

| PR | 内容 |
| --- | --- |
| `koine#474`（`koine@8b3db6bc`，06:48:30） | 现行文档把协调仓库称为 koine、工具称为 atlas；基础设施的名称（域名、镜像、launchd、钥匙串）、仓库键与“原 casxi-atlas”的说明照旧，留给改名本身 |
| `koine#476`（K1，`koine@4d5d455d`，08:45:22） | `atlas/` 与镜像工作流改用新名称：环境变量 `ATLAS_*`、镜像 `atlas/atlas`、npm 包名、存储键、界面名、推送程序的默认服务器 `https://atlas.lab.erthoaers.com`、钥匙串条目 `atlas-upload`、状态目录 `artifacts/atlas-pusher` 与 launchd 模板 `atlas-pusher.plist`；另加两项回退（没有 `atlas-upload` 时读 `casxi-atlas-upload`；只有旧状态目录时用旧目录），由 K3 删除。合并前一刻（08:45:16–19）镜像工作流的 Actions 变量 `GAR_REPOSITORY`、`GCP_IMAGE_PUBLISHER`、`GCP_WIF_PROVIDER` 改指新的一套；main 上的运行 44269726825 发布 `atlas/atlas@sha256:dc3ed506…` |
| 本记录所在的 PR（K2） | 本记录；[krepi 交付计划](../../../plans/krepi.md) “文档语言与角度”一条的检索模式加 `erthoaers[.]`（D10） |

## 在别处办理的对外步骤

由 homelab-build 专项 `casxi-atlas` 的 M03（步骤 10–14）记录，M03 的记录尚未写成；收据在 homelab-build 的 worktree `casxi-atlas-m03`（分支 `work/casxi-atlas-m03`）的 `progress/workstreams/casxi-atlas/private/m03/`，被忽略、不入库。要点：

- GCP（08:32–08:34）：新建上述一套；新读取密钥 `96b0deb4…`、新上传令牌，封存进 homelab。
- 切换之前：09:04:05 Cloudflare 新 ACME 委派；09:04:33 停旧 launchd 代理 `casxi-atlas-pusher`；09:05:41 删旧公网记录。
- homelab #202（H1）在 T0 = 09:05:45 合并为 `bab16da`：命名空间、Flux 叶子 `app-atlas`、authentik、Gateway、证书与检查器改用新名称；09:09:36 全部 Kustomization 就绪。
- 切换之后：09:12:06 `erthoaers` 加入 authentik 组 `atlas-viewers`，删去两条旧路由；09:12:47 写入钥匙串条目 `atlas-upload`，09:13:24 启用新 launchd 代理 `atlas-pusher`，09:15:20 新卷上有了第一个数据包；Cloudflare 09:16:01 边缘规则、09:16:25 Tunnel 第 7 版、09:17:09 新公网记录。
- 验收：09:17:51 公网 16 项全部 PASS；内网未登录得到登录跳转，错误令牌上传得到 401；旧名称自 T0 停止服务，约 12 分钟后新名称全部可用，没有触发回退。旧内网名得到 Gateway 的 404；旧公网名在权威服务器 `chin`、`hassan` 上为 NOERROR、无记录，不是方案第 17 步写的 NXDOMAIN，因为旧 ACME 委派仍在，第 25 步删除。

## D10：推送前的检索模式

- 新模式为 `casxi-(system|cas|build|atlas)|krepi-h[i]l|kt[e]ma|ky[m]a|ko[i]ne|erthoaers[/]|erthoaers[.]`（不区分大小写）。`erthoaers[.]` 匹配 `erthoaers.com` 下的全部主机名，包括 `atlas.erthoaers.com` 与 `atlas.lab.erthoaers.com`；方括号的写法使模式文字本身不被匹配，同其余各项。只写 `atlas` 太泛，不能作为模式（方案 D10）。
- koine 中照抄这一模式的现行位置只有 krepi 交付计划的这一条；ADR-0054、`plans/krepi-id-migration.md` 与历史记录中的模式是当时的记录，不改。
- 新模式是旧模式的超集，判据不放宽；合并后各线的推送前检索按新模式做，已关闭任务记录中的检索照当时的模式读，不补检。
- 按新模式在要做这一检索的七个仓库（已公开的 krepi、kalyx、kosmo、kyto 与尚未公开的 kamp、krino、kyklo）`origin/main` 的树上检索（`git grep -E -i`）都是 0 处，提交说明与作者、提交者信息也是 0 处：krepi `6a15f41`、kalyx `146cb00`、kosmo `1079b26`、kyto `2ae223e`、kamp `a613a89`、krino `91e00a4`、kyklo `c4e1e65`（本机 `origin/main` 与远端一致）。

## 仍写旧名称的现行文字

在仓库根的现行文档中（不含历史记录、ADR、提案、研究与归档）检索旧主机名、`casxi-atlas-pusher` 与 `casxi-atlas-upload`：0 处。其余写 casxi-atlas 的现行文字（26 行）是仓库键、已归档仓库的真名与迁移之前的 PR、homelab-build 的专项 ID、旧 checkout 的路径、私有仓库名单与“原 casxi-atlas”的说明，都不描述现行的基础设施，不改。`atlas/` 中剩 15 行，都是 K1 的两项回退及其说明与测试（`atlas/deploy/README.md`、`atlas_pusher/__main__.py`、`atlas_pusher/pusher.py`、`tests/test_pusher.py`），随 K3 删除。

## 余下的事项

- **K3**（方案第 24 步，清理阶段）：`refactor(atlas): drop the casxi-atlas fallbacks`，删去两项回退及其测试。镜像工作流注释中的“homelab-build casxi-atlas Step 3”（变量现由 M03 的新一套设置）可随 K3 一并改：改该文件会触发镜像发布，所以不放在本记录的 PR 中。
- **第 19 步**：24 小时日志查看。authentik 的请求日志只在 kubelet 的轮转文件中（约 66 小时），不在 Loki，须在 2026-11-21 之前查看。
- **验收后的清理**（第 20–23 步，约 2026-11-19）：旧钥匙串条目、旧命名空间、旧 authentik 对象、旧读取密钥、旧 GCP 账号与旧身份池；此后只能向前修复。
- **T0+7 天**（第 25–26 步，2026-11-25）：旧 ACME 记录、旧 Longhorn 卷及其快照与 NAS 备份。
- **T0+30 天**（第 27 步，2026-12-18）：GAR 仓库 `casxi-atlas`。
- **告知**（方案第 30 步）：本记录的 PR 合并后告知各线检索模式已改；告知 koine 各会话工具已改名，仓库键 `casxi-atlas` 仍用于并入之前的引用。
- 旧 checkout `repos/casxi-atlas` 与相关工件目录按磁盘清理规定另行处理，[工作区](../../WORKSPACE.md) 中的一行到那时再改。

---
kind: adr
date: 2026-12-15
status: accepted
projects: [koine]
relations:
  - {type: revises, adr: ADR-0076, part: "决策 4 的“位置”一条、决策 9 中卷持有权威数据与第二道备份的两句、决策 25 中的“atlas 卷的备份核对”、决策 27 对 ADR-0042 决策 18 的补充与“不采纳的方案”中的“Postgres（pg-shared）”；另有关系一节补充 ADR-0042 决策 18 的一条、决策 9 的“卷丢失”、决策 22 表中决策 3 一行的“卷的备份核对”与后果一节的“卷的性质改变”"}
  - {type: supplements, adr: ADR-0042, part: "决策 18"}
  - {type: consistent-with, adr: ADR-0072, part: "决策 14"}
concludes: [OD-D557, OD-D558, OD-D559, OD-D560, OD-D562, OD-D563, OD-D565, OD-D566]
basis: [progress/history/koine/2026-12-15-a05-t05-plan-change.md]
---

# ADR-0098：koine 台账的存储改为 homelab 的 PostgreSQL（pg-shared）

- 日期：2026-12-15（America/Los_Angeles）；负责人的决定作于 2026-12-15。
- 编号：0098。写作时 main（`6943214f`，koine#1276 的合并提交）上最大的编号是 0097（kyto 的 koine#1276，派单时在途、写作中合并）；开着的 koine#1277、origin 的分支、本机各 koine worktree 与本地分支中没有占用 0098 的草稿（2026-12-15 查）。检查脚本要求编号连续，开 PR 与合并前再查一次，先合并者取号；被占时本 ADR 顺延，同一 PR 替换全部引用。
- 状态：已采纳（负责人 2026-12-15 以 OD-D565 批准，依据 7；经负责人批准后合并）。标“负责人已定”的各条直接来自依据中的回答；标“规则推出”的各条由回答或现行规则推出，所依的写在标签里；标“设计定”的是写作或照复核 1 改正时自定、没有单独提问的写法，负责人以 OD-D565 一并批准（依据 7）。
- 后续变更：2026-12-15 [ADR-0100](0100-koine-check-parallel-jobs.md) 决策 5 改变决策 6 中“CI 的作业 `check`”的读法：自 `koine/0.3/A04/T04` 合并起读作工作流 `check` 中运行用到 PostgreSQL 的测试的作业（`deploy` 与 vitest 各片），service 容器装在这些作业中。正文不改。
- 依据：下文 `art:` 指项目组工件目录中的 `doc-governance-2026-11-17/koine-03/`（不入库）；时刻为 UTC。
  1. 前因（不登号的回答，照 [“登不登号”](../governance/metadata.md#负责人的回答文件) 一条）：`art:owner-answers-koine-20261215T0845Z.json`（SHA-256 `503f501bf02ec50f2555575ceffb6f9cd27ccf4c8ca4fa8e36fe6debef093527`），盘点 no 37、no 47（部署事项 4、7）由项目会话办理；`art:owner-answers-koine-20261215T0853Z.json`（SHA-256 `4a4857a97b353bc80ba5ddd77bea9381603446fc53eb5253f39f9ad543d11294`），影子期满的 2026-12-15T12:15:48Z 即切换的时刻。
  2. OD-D557–OD-D559（`art:owner-answers-koine-20261215T1028Z.json`，SHA-256 `4a771d04aacdbaa6ffefde63a0625c1dbdd15b89fbeceffc04d9e0b8377f519e`，`answered_before` 10:28:00Z）：部署事项 7 的计时重建在 atlas 卷上写入只有约 140–320 事件/秒、预计超过 30 分钟时，负责人说“用的是 longhorn 做 pod 的卷？那很慢很慢的，正式切换别用了，改用别的 storageclass”；项目会话以问题工具问四题，都选推荐项：OD-D557（第 1、2 题）新建 local-path 存储类 `atlas-local-nvme`（Retain）、停服原样拷贝；OD-D558（第 3 题）第二道备份只留 `ledger` 分支；OD-D559（第 4 题）批 2 等新卷上的演练记下。随即被 OD-D560 取代，都不执行（决策 12）。
  3. OD-D560（`art:owner-answers-koine-20261215T1036Z.json`，SHA-256 `09dae0505ce727a1ee5354293ff79e8a4cbdee59f69e0d7481fb1da176b79a67`，`answered_before` 10:37:00Z）：负责人叫停新建存储类，问为什么用 sqlite 而不用 homelab 现成的 postgresql、postgresql 为什么要出站；项目会话答（文件的 `context`）：ADR-0076 决策 4 定 sqlite3 于 atlas Pod，备选“Postgres（pg-shared）”因“多一个数据库驱动与出站策略”被否，当时没有比较写入性能与备份；“出站”指 atlas 命名空间 `default-deny` 下 Pod 的 egress，连同集群 databases 命名空间的 pg-shared 要 atlas 一侧两条 egress、pg-shared 一侧一条 ingress 与 PGO 的库和用户，同 forgejo、paperless、self-website。负责人随后说：“我同意改为 postgresql，做计划变更，然后做新的 atlas PR，影子期不重算，完成后按原定计划切换”。文件的读法四条：存储改为 pg-shared；先计划变更、再新的 atlas PR；影子期照原定 2026-12-15T12:15:48Z 已满、不重新起算；完成后照原定计划（`koine/0.3/C01/T00` 批 2）切换。它取代 OD-D557–OD-D559。
  4. 实测（`art:c01-t00/ext37-47/run-47/`）：50 万 1 条事件的分支，在 atlas 卷（Longhorn `standard-rwo`，3 副本 HDD，v1 引擎）上的第二个服务进程中重建，10:05:16Z 起，`real` 2,000.59 秒（`out/s7/rebuild.err`，SHA-256 `fd83cf2fcf3336ef62b424919c1ef27b8150819a1dc914e77c950ce7290495c6`），重建前后投影摘要相同（`out/s7/rebuild.json`，SHA-256 `963851cfc7404ed151957bec8b37cdf513b2b19c710c530b7d8e37800f1ae485`）；每分钟一行的读数中写入由约 318 降到 140–230 事件/秒，服务端 CPU 0.05–0.25 核（`out/s7/progress.log`，SHA-256 `5ad148bc9fa3aa94c7fe74b40d5d0e7aeb61ffe989cd2a9a26ae71eb182a02ef`）。同一样本在 Mac 回环上 `rebuildMs` 258,164（`bench/bench.json`，SHA-256 `6545d8bfc733da7c3c0c860d81af7272446684c6329bfc9682a0b3f15610cd75`）。
  5. 读数（只读）：homelab@`6d8e22e2`（读时 main 已到 `5d024f6f`，其间的 homelab#237 只改 atlas 的配额，所读文件不变）的 `infrastructure/databases/pg-shared/postgrescluster.yaml`：PGO，PostgreSQL 17，3 副本，`synchronous_mode_strict`、`synchronous_commit: on`，数据在 `postgresql-local-nvme`；pgBackRest 两个仓库，repo1 在 NAS、repo2 在 GCS，各保留 14 天；租户 forgejo、authentik、paperless、self-website（后者有 website、websitereader 两个用户）各为 PGO 的用户与库（`CONNECTION LIMIT`，合计 80，`max_connections` 100），客户端 `hostssl` 与 scram-sha-256；同目录 `network-policy.yaml` 逐个租户放行 5432。`apps/home/atlas/network-policy.yaml` 只放两条 ingress，注释写 “The server makes no outbound connection at all”。homelab-build main `a68fd43a` 的 `docs/en/workstreams/postgresql/04-backup-recovery.md`：异地 RPO 的目标不超过 10 分钟，库的 RTO 候选为 20 GiB 以内 120 分钟。
  6. OD-D561–OD-D564（`art:owner-answers-koine-20261215T1701Z.json`，SHA-256 `8491e56e43ab87a152ab462d8eb62c28ccd531cdbaca2f05a4c571fbd32b77da`，`answered_before` 17:01:47Z）：写作之后项目会话以问题工具问四题，都选推荐项：OD-D562（第 2 题）本地与 CI 只用 PostgreSQL、缺时报错（另两项为“另留 SQLite 作本地后端”“只用 PostgreSQL，缺时跳过”），即决策 6；OD-D563（第 3 题）迁移用现有的重建、两次核对（另两项为“一次性搬运工具”“两者都做”），即决策 7；OD-D561（第 1 题，台账专有的止损第 (1) 条计入新任务、超过 24 个）与 OD-D564（第 4 题，`koine/0.3/C01/T00` 批 2 的切换演练查出的维护记录可达）改计划与规则，记入计划变更记录，与本 ADR 无关。
  7. OD-D565、OD-D566（`art:owner-answers-koine-20261215T1820Z.json`，SHA-256 `89ccf673a43f222c26d613b648e7c42e54937f18af3531d39db8bcfe5213ba03`，`answered_before` 18:20:58Z）：复核 1 之后项目会话以问题工具问三题，都选推荐项：OD-D565（第 1 题）“批准，含各处设计定”，批准本 ADR 与计划变更中的设计定，含复核 1 提出的两条（`koine/0.3/A04/T03` 的 D3 只加读法、不改 OD-D285 的“只读当前阶段”；读连接与超时），照复核意见改完、核对 1 与 CI 都过之后由项目会话合并（另两项为“改完给我再看”“不批准”）；OD-D566（第 2 题）“加门槛，不超过 30 分钟才切换”，即决策 10（另一项为“只记下用时”）；第 3 题是开工时的一项操作授权，不登号：`koine/0.3/A05/T05` 开工时由项目会话以 Homebrew 装 `postgresql@17`，不需要 sudo、不设开机自启，测试实例按需起停（另两项为“我自己装”“本地用已有的 16”），见决策 6。
- 关系：
  - **修订 [ADR-0076](0076-koine-ledger-task-board.md) 决策 4 的“位置”一条、决策 9 中卷持有权威数据与第二道备份的两句、决策 25 中的“atlas 卷的备份核对”、决策 27 中的补充一项（见下一条），与“不采纳的方案”中的“Postgres（pg-shared）”**（逐条见决策 13，另有四处提到卷的句子读作台账库）。正文不改，注记随本 PR 加在 ADR-0076 页首。
  - **补充 [ADR-0042](0042-document-metadata.md) 决策 18。** 台账的权威数据在 pg-shared 的台账库中（决策 1、8），ADR-0076 决策 27 中“atlas 卷从此持有权威数据”的补充随上一条改写；不要求注记。
  - **与 [ADR-0072](0072-koine-atlas-control-console.md) 决策 14 一致。** 服务端的数据库驱动照精确锁定、带哈希的现成包（决策 5）；推送程序仍只用标准库。
- 基线：koine@`6943214f`（main）；homelab 与 homelab-build 的读数见依据 5。不改实现仓库，不改 `atlas/` 的代码（代码由 `koine/0.3/A05/T05` 写）。
- 公开性：私有的 koine 仓库；台账与 pg-shared 只在 koine 与 homelab 中。

## 背景

1. **现状。** 台账在 atlas Pod 内的一个 sqlite3 文件中（WAL、`synchronous=FULL`、单个写线程），服务端只用 Python 标准库（[ADR-0076](0076-koine-ledger-task-board.md) 决策 4，`koine@6943214f:docs/decisions/0076-koine-ledger-task-board.md:97`）；atlas 卷持有权威数据，`ledger` 分支是主要的异地副本，Longhorn 的备份是第二道（决策 9，`:111`；OD-D431 照现状，卷每晚备份到 NAS，`gcs-offsite` 不覆盖它）；RTO 为重建服务 ≤30 分钟。镜像以 `python:3.13-slim` 按摘要钉住（`koine@6943214f:atlas/deploy/Dockerfile:15`），atlas 命名空间 `default-deny`，Pod 不出站。
2. **写入的瓶颈。** 服务端每个事件一个事务，重建模式也是（`koine@6943214f:atlas/deploy/atlas_server/ledger.py:1004–1009`），每次提交一次 `fsync`；Longhorn 的 `fsync` 经网络到各副本。50 万事件的重建在 Mac 回环上 258 秒，在 atlas 卷上 2,000.59 秒，超过 RTO（依据 4）。[DD-216](../../progress/projects/koine-0.3.md#发现登记) 早已指出卷上的用时没有证据，并建议超出时改为重建模式一个请求一个事务。
3. **pg-shared。** homelab 现成的共享 PostgreSQL（依据 5）：同步复制的三副本在本地 NVMe 上，pgBackRest 备份到 NAS 与 GCS；新租户的做法已有四例：PGO 的用户与库、认证规则、pg-shared 一侧的 ingress、客户端一侧 DNS 与 5432 的 egress、凭据的 Secret 与客户端 CA。
4. **为什么推翻 ADR-0076 的否决。** “不采纳的方案”中“Postgres（pg-shared）”的理由是“多一个数据库驱动与出站策略”（`koine@6943214f:docs/decisions/0076-koine-ledger-task-board.md:217`），只算了代价，没有比较写入性能与备份（依据 3 中项目会话的答复）。现在：出站只到同集群的 pg-shared，是两条 egress 与一条 ingress，与四个现有租户同一做法；驱动是一个精确锁定、带哈希的包，照 koine 交付计划“工具的写法”与 ADR-0072 决策 14 本应如此；卷上的写入实测超过 RTO（背景 2）；pg-shared 另有卷没有的同步副本与两处备份。负责人据此定改（依据 3）。

## 决策

### 存储

1. **台账存于 pg-shared（负责人已定，依据 3）。** 服务端的台账模块改用 pg-shared 中 koine 专用的一个库与一个用户；事件表与投影、递增不复用的 seq、`prev` 与 `hash` 的链、`expect`、幂等的 `id`、长轮询、租约、启动时的形式与链的核对、`--ledger-init` 才建新链，语义都不变（ADR-0076 决策 4 的“事件”“三种模式”“判定只有一套”三条不改）；投影的代码不改，只换存储。atlas 卷回到只存派生的数据（站点与数据包）。
2. **单写者与事务（设计定）。** 一个写线程、一条写连接；第二个服务进程不能同时写同一个库（如 PostgreSQL 的会话级 advisory lock，由 `koine/0.3/A05/T05` 定）；seq 由写者照链头加一给出，不用序列对象（序列在回滚时跳号，与“递增、不复用”和链的连续不合）；正常模式照现状逐事件提交，拒绝之前的事件保留；重建模式一个请求一个事务（DD-216 的建议）；提交的结果不明时重读链头再答，不重复写入；读用独立的连接，各连接设超时，等同步复制超时按结果不明处理（细则见 `koine/0.3/A05/T05` 的 D2）。
3. **库不可达时（设计定）。** 台账的路径答 `503`，页面与数据包照常，服务端重连；启动时连不上或库里没有事件表都不建新链，同 `--ledger-init` 的现行规则。台账代理照“homelab 不可达”入队（ADR-0076 后果一节）。
4. **连接与凭据（设计定，照现有租户的做法，依据 5）。** `hostssl`、scram-sha-256，TLS 校验服务端证书与主机名，CA 用 pg-shared 给客户端的 CA；用户名、口令与 CA 由挂载的文件读，不进命令行、环境变量与日志；连接上限在 pg-shared 的分配之内：所需的条数由 `koine/0.3/A05/T05` 写进部署事项第 4 项，`CONNECTION LIMIT` 的数值由 homelab-build 定。
5. **驱动与锁定（规则推出：koine 交付计划“工具的写法”、ADR-0072 决策 14；所选的包为设计定）。** 服务端不再只用 Python 标准库：PostgreSQL 驱动用精确锁定、带哈希的现成包，镜像与 CI 以 `--require-hashes` 装同一个锁定文件，不手写协议；推荐 psycopg 3 的二进制 wheel（OD-D565 一并认可）；推送程序仍只用标准库，台账代理不变。
6. **本地与 CI（负责人已定，OD-D562，依据 6；“或 127.0.0.1”为复核 1 中 4 的改法，OD-D565 一并批准；本机的安装为依据 7 第 3 题）。** PostgreSQL 是唯一的存储，不另留 SQLite 后端：Python 主机测试、`ledger:bench` 与 `atlas/ledger/local-server.ts` 经连接串用一个临时的 PostgreSQL；CI 的作业 `check` 与 `atlas-image.yml` 用按摘要钉住的 PostgreSQL 17 service 容器；Mac 上在临时目录起一个只听本机（短路径的 Unix socket 或 127.0.0.1）的实例，PostgreSQL 17 由项目会话以 Homebrew 安装（`postgresql@17`，不设开机自启）；缺 PostgreSQL 时报用法错误，不跳过测试。
7. **迁移（负责人已定，OD-D563，依据 6）。** 用现有的重建（台账代理旁的 `ledger-rebuild.mjs`，`atlas/deploy/README.md` 的 Rebuilding the ledger 一节）从 `ledger` 分支与台账代理的镜像把事件写进新库，seq 与 hash 不变：迁移之前对旧服务 `--check` 为 `same`，迁移之后对新服务 `--check` 为 `same`，链头与投影摘要相同；旧的 sqlite3 文件留作证据；不另写一次性的搬运工具。

### 备份、恢复目标与部署

8. **备份与恢复目标（由决策 1 推出；第二道的写法为设计定）。** 台账库从此持有权威数据，atlas 卷不再持有；`ledger` 分支仍是主要的异地副本，第二道是 pg-shared 的同步副本与 pgBackRest（NAS 与 GCS），不再是 Longhorn 的卷备份；RPO（本机产生的事件为 0，正常导出滞后 ≤30 秒）与 RTO（从 `ledger` 分支重建服务 ≤30 分钟）不变；重建的演练（部署事项 7）在台账库中另建一个 schema（或另一个由 PGO 建的库）计时，用时与条数记在 homelab-build，演练之后删去（schema 用 `DROP SCHEMA … CASCADE`；库要由超级用户手工删，PGO 不删库）。
9. **部署事项（规则推出：ADR-0076 决策 25 照用）。** pg-shared 的库与用户、认证规则中该用户的一条 `hostssl`（scram-sha-256）、库的属主与建表权限（同现有租户的 tenant SQL）、凭据的 Secret、两侧的网络策略（atlas 一侧到 pg-shared 5432 与 DNS 的 egress，pg-shared 一侧来自 atlas 的 ingress）、新库上的 `--ledger-init` 与备份核对、迁移与新存储上的演练，是 `koine/0.3/C01/T00`–`koine/0.3/C01/T04` 判据的外部前提，在 homelab 与 homelab-build 中经负责人批准办理，不是 koine 的判据；部署事项清单由 `koine/0.3/A05/T05` 照此改写。atlas 网络策略的注释随 homelab 的 PR 改。

### 计划与切换

10. **先计划变更，再新的 atlas PR，然后照原定切换（负责人已定，依据 3；30 分钟的门槛负责人已定，OD-D566，依据 7；任务的编号、规模与位次为设计定）。** 本 ADR 随计划变更新建 `koine/0.3/A05/T05`（M，≤2 个 `atlas/` 的 PR）；`koine/0.3/C01/T00` 批 2 的切换 PR 等它 COMPLETE、镜像重钉、homelab 侧就绪、迁移完成与新存储上部署事项 7 的演练记下、用时不超过 30 分钟（超过时停下另议，切换 PR 不合并；OD-D566），见 [0.3 阶段计划](../../plans/koine-0.3.md#依赖) 的前提表；`koine/0.3/C01/T00` 的判据不改。
11. **影子期不重算（负责人已定，依据 3）。** koine 的影子期照原定于 2026-12-15T12:15:48Z 已满，不因存储更换重新起算；影子与日报照常，直到切换。
12. **OD-D557–OD-D559 不执行（负责人已定，依据 3）。** 不新建存储类、不迁卷、不撤卷的备份；它们所针对的事项由决策 1、7、8 与 `koine/0.3/A05/T05` 照 PostgreSQL 重写。
13. **ADR-0076 的逐条去留（由决策 1–9 推出）。**
    - 决策 4 的“位置”一条：台账模块仍在 atlas 服务端，存储改为决策 1–5；“服务端仍只用 Python 标准库”改为决策 5。
    - 决策 9：“atlas 卷从此持有权威数据……Longhorn 的备份为第二道”与“卷的注释、部署说明与 `gcs-offsite` 是否覆盖 atlas 卷”改为决策 8；对账、重建与 RPO、RTO 的数值不改。
    - 决策 25：“atlas 卷的备份核对”读作决策 9 所列的台账库各项。
    - 决策 27：对 ADR-0042 决策 18 的补充改为“台账库持有权威数据”，备份核对与恢复演练照旧在 homelab-build 与阶段门中做。
    - “不采纳的方案”中的“Postgres（pg-shared）”：改为采纳，理由见背景 4；同一条的其余三项不改。
    - 关系一节“补充 ADR-0042 决策 18”一条、决策 9 的“卷丢失”、决策 22 表中决策 3 一行的“卷的备份核对”与后果一节“卷的性质改变”：读作台账库（决策 1、8）。
    - 其余各条不改。

## 不采纳的方案

- **新建 `atlas-local-nvme` 存储类、停服原样拷贝、第二道只留 `ledger` 分支、批 2 等新卷上的演练（OD-D557–OD-D559 所选，依据 2）。** 负责人随即改为 PostgreSQL（依据 3）；四题的其他选项（用现有的 `local-path-nvme` 或 `postgresql-local-nvme`、从 `ledger` 分支重建、另加每晚备份到 NAS、换完存储类就合并）同样不取。
- **留在 Longhorn 卷上，只把重建模式改为一个请求一个事务（DD-216 的建议）。** 负责人定换存储；一个请求一个事务在 PostgreSQL 上照做（决策 2）。
- **保留 SQLite 作本地与测试的后端（OD-D562 的另一项）。** 要两套存储层与一套双后端的契约测试，生产路径的锁、事务与重连只在 CI 的一半里测到；只省掉本地装 PostgreSQL。
- **PostgreSQL 为唯一存储，但本机没有时跳过测试（OD-D562 的另一项）。** 本地的检查会静默少测，与 CI 的作业 `check` 不再是同一组结果（[CONTRIBUTING.md](../../CONTRIBUTING.md#提交前检查)）。
- **一次性的搬运工具，或搬运与重建两者（OD-D563 的另两项）。** 搬运要新写、新测一个只用一次的工具；重建已有、经测（A05/T00 D5）并带核对，正是 RTO 的路径。
- **pg8000（纯 Python）、psycopg2 的二进制包、手写协议（驱动的另三项）。** pg8000 可行（纯 Python，少一个原生扩展），留作备选；psycopg2 的新功能已停在维护状态，新代码用它的后继 psycopg 3；手写协议违反“工具的写法”。
- **为台账另起一个 PostgreSQL。** 多一套高可用、备份与升级要维护；pg-shared 已配置四个租户。

## 未改变的事项

- ADR-0076 的其余决策：事件与投影的形状、三种模式、守卫只在 `atlas/shared`、服务端只核对形式且不验签（驱动不是加密依赖，“服务端验签”照旧不采纳）、台账代理是唯一的写入口、`ledger` 分支与导出、以 `ledger` 分支为准的对账与重建、RPO 与 RTO 的数值、切换次序与切换演练、台账专有的止损（第 (1) 条计入新任务、超过 24 个，OD-D561，见计划变更记录）。
- `koine/0.3/C01/T00` 的判据与分母，其他四个项目的切换任务与它们的前提（`koine/0.3/A05/T04`）。
- 台账代理与 `atlas/shared`：`koine/0.3/A05/T05` 不改它们与投影的代码时，台账代理不为它重装（部署事项 1 的读法，由该任务的 PR 写明）。
- 规则页不写存储：[文档元数据](../governance/metadata.md#台账) 的“台账”一节与 [跟踪约定](../governance/tracking.md#台账生效表) 只有列实施任务的两处，随 `koine/0.3/A05/T05` 的 PR 加它。

## 后果与取舍

- **收益。** 写入不再受 Longhorn 经网络的 `fsync` 所限；同步复制的三副本与 NAS、GCS 两处备份取代卷的每晚备份；atlas Pod 不再持有权威数据，可以随意重建与迁移；重建的计时有了新的、可重复的场地（台账库中另建的 schema 或库）。
- **服务端多一个依赖。** 驱动要锁定、跟进安全更新，镜像不再只有标准库；锁定文件的哈希随依赖更新经 PR 改。
- **Pod 要出站。** 到同集群 pg-shared 的 egress 与对端的 ingress、库与用户、Secret，homelab 多几项改动与负责人批准；pg-shared 维护或故障时台账路径 `503`、台账代理入队，与 homelab 不可达同一后果。
- **本地与 CI 要有 PostgreSQL。** Mac 上要装 PostgreSQL 17，CI 多一个 service 容器与它的启动用时，作业 `check` 的时限（20 分钟）要容得下。
- **切换推后。** koine 的切换（`koine/0.3/C01/T00` 批 2）等新任务与 homelab 侧，其后四个项目的切换随之推后；影子期不重算，期间影子与日报照常。

## 复核条件

- 台账库所在的 pg-shared 在 0.3 期间累计不可用超过 2 天，或其维护窗口挡住切换或试点。
- 驱动出现无法及时修补的安全问题，或镜像的依赖锁定无法复现。
- 新存储上部署事项 7 的演练超过 30 分钟（这时切换 PR 不合并，决策 10，OD-D566）。
- 台账代理的待发队列因库不可达积压超过 1 小时，累计 3 次（同台账专有止损第 (3) 条）。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

- **同一 PR。** 本 ADR、ADR-0076 页首的注记、[0.3 阶段计划](../../plans/koine-0.3.md)（新任务行、前提表、推进队列、依赖图与计数、预算、止损）、[koine 交付计划](../../plans/koine.md) 与 [目标全集](../../plans/koine-target-scope.md) 的计数与存储的说法、[0.3 阶段状态](../../progress/projects/koine-0.3.md)（任务行、“下一步”、已决定 OD-D557–OD-D566、DD-216）、[计划变更记录](../../progress/history/koine/2026-12-15-a05-t05-plan-change.md) 与 `progress/data/koine-0.3/` 中的附表；同一 PR 另按 OD-D564 新建 `koine/0.3/A04/T03`、登记 DD-369–DD-374（`koine/0.3/C01/T00` 批 2 的切换演练查出的缺口，与本 ADR 无关，见计划变更记录），并登记复核 1 查出的 DD-375（切片的次序）。只记录负责人的决定，按 TS-03 不计入任何预算；不开工任何任务，不授予任何 PASS。
- **合并之前。** 重查编号；1 名未参与编写的代理审查，改正时加 1 名核对；设计定的各处经负责人认可（OD-D565）；本 PR 改共享页面，开 PR 时告知各项目会话，合并前再告知；经负责人批准后合并（OD-D565：照复核 1 改完、核对 1 与 CI 都过之后由项目会话合并）。
- **合并之后。** `koine/0.3/A05/T05` 照推进队列开工；homelab 侧的事项照决策 9 在 homelab-build 中经负责人批准办理；迁移与演练在该任务合并、镜像重钉之后做，结果写进 `koine/0.3/C01/T00` 批 2 的记录。

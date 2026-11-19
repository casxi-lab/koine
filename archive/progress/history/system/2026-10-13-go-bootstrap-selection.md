# Go bootstrap 工具链选型

日期：2026-10-13（America/Los_Angeles）。接续[Rust 原生目标与标准库配置交接](2026-10-13-rust-native-configuration.md)，关闭 M07/T00 "必需配置与依赖图"中 Go bootstrap 精确身份这条缺边。保持[本阶段目标](../../../plans/archive/system.md#本阶段收敛与关闭检查)：M07/T00、M14/T00 继续 IN PROGRESS / QUALIFIED；M08/T00 当前已启用本地源范围 COMPLETE / PASS；E03、E05/E06 暂缓。

## 本批关闭的接口问题

- **选型规则**：固定 Go 1.27.1 源码的 `cmd/dist` 要求 bootstrap 为 `go1.24.6` 或更高；选 `go1.24.13`，即该最低版本线的最新补丁版，以官方 `linux-amd64`、`linux-arm64` 发布归档加同版本源码归档的形式，作为两台 Linux 构建宿主的外部二进制信任根。与 GCC 种子镜像和 Rust stage0 归档同一处理方式：不重建上游发布流程，不选 GCC 镜像的 Go 前端、不重建 `go1.4` 源码链，也不用 1.27.1 自举。
- **归档身份**：三份归档的 SHA-256 与大小已对照下载时的官方发布索引快照固定（索引本身无签名，只作下载时比对）。两份二进制归档各 14,179 个常规文件、源码归档 14,147 个，均无链接、单一 `go/` 根目录；`VERSION` 均为 `go1.24.13`（2026-02-03T20:02:30Z），`LICENSE`／`PATENTS` 与固定的 1.27.1 源码逐字节一致。
- **工具二进制**：每套架构 `bin/go`、`bin/gofmt` 与 `pkg/tool/` 下 18 个工具共 20 个 ELF 可执行文件，全部无程序解释器、无动态段，即静态链接，不依赖构建宿主的 C 库或加载器；机器码分别为 x86-64 与 AArch64。
- **跨归档一致性**：两份二进制归档共有 14,161 个成员，除 `bin/go`、`bin/gofmt` 外全部逐字节相同；源码归档的 14,147 个成员在两份二进制归档中全部原样存在，二进制归档多出的 32 个文件是 20 个工具、两个命令、5 个 `pkg/include` 汇编头和 7 个记录构建配置的生成 Go 文件。
- **构建宿主契约**：1.27.1 的 `make.bash` 以 `GOROOT` 指向 bootstrap 树、清空 `GOOS`／`GOARCH`／`GOEXPERIMENT`／`GOFLAGS` 运行 bootstrap `go`，记录其精确版本，并拒绝 bootstrap 树与工具链树相同；原生目标配置因此只作用于工具链构建而非 bootstrap。随附 `go.env` 默认开启模块代理、校验数据库与自动下载工具链，受控 bootstrap 以 `GOPROXY=off`、`GOSUMDB=off`、`GOTOOLCHAIN=local`、`GOENV=off`、空 `GOFLAGS` 覆盖，与 Go 配置记录固定的环境一致。该 bootstrap 自身要求 `go1.22.6` 以上构建，此链不再回溯。

Go 配置记录中 `bootstrap-identity` 义务由 AUDIT_OPEN 改为 SPECIFIED_NOT_RUN 并引用新记录，构建角色文字同步更新，审阅摘要重算；其 profile、环境、模式、图、套件与来源输入均未改动。父运行时契约新增 `go_bootstrap_review` 并按精确摘要引用四个新文件，`full-configured-graphs` 缺口不再列 Go bootstrap 身份；构建工具审计文档的相应句子改为指向新记录。

## 决策

2026-10-13 用户确认选型 go1.24.13；无其他变更。

## 验证与发布

22 条命令、723 项适用工具测试 PASS：bootstrap 选型 13、Go 配置 13、runtime target 10、glibc 15、Rust 19、LLVM 11、原生提供者 15、GNU 13、构建工具审计 51、seed 50、审计关闭 8、engine 33、Lean PAL 472。bootstrap `--sources` 实际流式读取三份归档与固定的 1.27.1 源码归档：核对摘要与大小、重算成员数与跨归档一致性、核对绑定成员字节与 ELF 事实、核对 21 处字面锚点；Go 配置 `--sources`、glibc／Rust／runtime target／GNU／engine／构建工具审计核验及 `git diff --check`、改动文档本地链接通过；父契约 profile／provider／requirement／upstream 输入段无变化；内核、架构、固件与形式化源码无变化。

1,327 个仓库输入与提交 Git blob 一致，工作区干净。system 提交 `4a868dac6d097c5c8a2f525a7a92a13e3106f765` 已推送 `origin/docs/audit-closure`，远端回读一致。归档与索引快照保存在 `work/runtime-audit/go-bootstrap-1.24.13/`，下载收据 `downloads.json` 的 SHA-256 为 `d3b02e3b09172cf91f7c1038c62479324b1b85bae3aa075025f2891df1a7b3a2`。本批无新 main 合并，未解包、未运行任何归档，也没有工具链构建、QEMU 或 Pi 5 执行。此前完整工具套件的两项形式化适配错误仍未解决，本批未重跑完整套件，`formal_acceptance=false`。

以下路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/go-bootstrap-integration/20261014T005240.401728Z/summary.json` | `65b586173368bdf0ee7db0e65d21fee198312f824a6b53604033e56b033631a5` |
| `artifacts/go-bootstrap-integration/20261014T005240.401728Z/commit-binding.json` | `ffdf5a091d97f688db3a91cb1e6fe1db33dc4c0a852e3ca0203602e4dc9c7c78` |
| `artifacts/go-bootstrap-selection/20261014T005241.627657Z/summary.json` | `b5ec20040f1cae72ffc0800bcb6dda4d15dff2a2c452873cfbbd9bdf57a17f14` |

## 剩余依赖与下一步

外部信任根已接受并固定摘要；在两台构建宿主上解包、记录 `go version` 输出、以其运行 1.27.1 的 `make.bash` 并绑定产物，以及随构建收据保留许可文件，均为 SPECIFIED_NOT_RUN。M07/T00 "必需配置与依赖图"的三条具名缺边（glibc 配置图、Rust 配置图、Go bootstrap 身份）至此都有源码绑定记录；该交付项剩余的是各记录内的逐项处置：Rust unix 实现内 1,725 处 OS 条件、glibc 359 个 ENOSYS 桩与内核 ABI 头文件、ABI 常量与配置选项决策、编译器 LLVM 源身份、libc ABI 核对方法，以及提供者记录的 helper 覆盖、OpenMP 互操作与许可归属。

M14/T00 不受本批影响。已明确的平台行为、适配责任与正反测试交给后续实现，实际生成物身份随构建取得；不重新逐函数审查成熟上游算法，不递归展开未选测试／开发／CI。

---
kind: governance
projects: [build]
---

# Linear 同步规则

本仓的计划、当前状态和历史证据是工程依据，Linear 只保存管理摘要。实体标识与最近实际回读见 [Linear 登记](../../progress/linear.md)，层级/命名/编号见 [跟踪约定](tracking.md)。本页是否冻结等 krepi 0.1 的 OD-K05（[ADR-0058](../decisions/0058-koine-architecture-split.md) 决策 10、14）：选停用时承接者是 [跟踪约定](tracking.md) 中写停用的一句，本页冻结并迁入归档；选恢复同步时本页仍为 active，由恢复同步的任务按 krepi 改写。

## 建立与维护

- Initiative 聚合 Project；对应工作实际开始时才建立 Project，不因仓库地图出现候选组件而预建 Project、Issue 或子 Initiative。
- Project 名为「casxi · 功能名称」，Git 仓库名称独立维护。重命名沿用原 ID，不建立重复项目。
- Milestone 属于一个 Project，Task 需要进入远程管理时再映射 Issue；本地计划新增任务不等于远程 Issue 已创建。
- 创建前读取所属 Initiative/Project 的已有对象并复用匹配条目。先仓库后 Linear，不把设计、构建、模拟或文档通过提升为硬件/整机验收。
- Scope 拆分时保留已完成证据与原 ID，登记旧新范围、任务迁移和待同步项；不能让旧 UUID 同时代表两个活动里程碑。
- Linear 的 Issue 统计百分比与工程验收结果独立，不为凑百分比创建空 Issue。

## 同步与回读

当前任务授权同步后，再核对仓库记录及远程对象。摘要包含实际范围、状态、限制和可访问的证据入口；避免复制机器路径、私有原始日志或不必要细节。无 Git 远程时只写仓库名称与相对入口，不编造 URL。

写入后回读名称、状态、摘要/描述、Project 关联、Milestone/Issue 归属与依赖。分页读取到 `hasNextPage=false`，记录实际数量、差异和未同步项，再更新登记页。描述中的 Markdown 正常化按语义核对。

未执行远程写入/回读时明确标为“本地待同步”；历史回读通过只证明当时状态，不作为当前远程一致性的证据。普通本地文档整理不会自动触发外部同步。

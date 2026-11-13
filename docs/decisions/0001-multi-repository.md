---
kind: adr
date: 2026-10-07
status: accepted
projects: [build]
---

# ADR-0001：独立仓库与施工协调仓库

- 日期：2026-10-07（America/Los_Angeles）
- 状态：ACCEPTED，依据用户本次明确选择。

2026-10-08 命名补充：项目正式采用 casxi，仓库前缀改为 `casxi-*`，见 [ADR-0002](0002-casxi-name.md)。下文保留原决策时的名称。

## 决策

Calculator 采用多个独立 Git 项目。先建立 calculator-build，保存施工图纸与进度协调；系统、CAS、图形界面、电子硬件、机械装配分别在工作开始时建仓。跨项目实际引用使用 Git submodule，测试用例随各自板块维护。

这项决定取代此前提出的顶层单一产品仓库/统一 Cargo workspace 方案。各独立软件仓库内部仍可按自身需要使用 Cargo workspace。

## 落实

- 仓库边界与建议名称见 [仓库地图](../governance/repositories.md)。
- 依赖固定到提交、保持无环；先提交子仓，再更新父仓指针，见 [依赖规则](../governance/submodules.md)。
- 参考 homelab-build 的职责划分，设计与执行记录分离；当前不照搬双语文档树或生产运维工具。
- 提交沿用现有项目的 Conventional Commits 和 72 字符限制，每个新仓库复制并启用版本化钩子。
- 远程托管、可见性、许可、器件选型及具体产品指标仍待对应工作确定。

## 影响

各项目可以独立演进和测试；跨仓库变更需要显式更新依赖并记录联合验证版本。规划仓库不会因文档完成而把未建立的实现仓库或未执行的真机测试标为完成。

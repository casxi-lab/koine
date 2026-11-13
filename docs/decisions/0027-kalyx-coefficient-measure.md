---
kind: adr
date: 2026-11-07
status: accepted
projects: [kalyx]
relations:
  - {type: revises, adr: ADR-0025, part: "② 的 trait 草图与 R-C6；确认 (1)、(5) 中“0.2、0.3 加必备方法（如 measure）”的时间"}
  - {type: applies, adr: ADR-0025, part: "复核条件"}
basis: [progress/history/kalyx/2026-11-07-f02-t00-stop.md, progress/history/kalyx/2026-11-07-f02-t00-start.md]
---

# ADR-0027：kalyx 系数域 trait 提前加入必备方法 measure

- 日期：2026-11-07（America/Los_Angeles）。
- 状态：已采纳（负责人 2026-11-07 在会话中选定；本 ADR 经负责人批准后合并）。对 kalyx 的使用者以 kalyx `docs/architecture.md` 与 numbers、polynomials 两份契约为准。
- 依据：`kalyx/0.1/F02/T00` 批 1 的 [停止记录](../../progress/history/kalyx/2026-11-07-f02-t00-stop.md)；[开工记录](../../progress/history/kalyx/2026-11-07-f02-t00-start.md) 的停止条件“必须给 trait 增加方法”。
- 关系：
  - 修订 [ADR-0025](0025-kalyx-foundation-interfaces.md) ② 的 trait 草图与 R-C6（0.1 交付的方法集）；
  - 把确认 (1)、(5) 中“0.2、0.3 加必备方法（如 `measure`）”的时间提前到 0.1；
  - R-C1–R-C5、R-C7、R-C8 与其余确认不变；
  - 按 ADR-0025 复核条件一节，修订写入本 ADR，ADR-0025 正文不改。
- 公开性：同 ADR-0025。由本 ADR 写成的 kalyx 文档不写 ADR 与规则编号。

## 背景

单变量多项式的项数经架构中的存储公式受 `max_nodes` 与 `max_storage_bytes` 约束，公式要用到每个系数的字节数 $\mathrm{rb}(c)$。所以加、乘、幂与求导这些共享算法，在建成每个结果之前都要取得系数的存储成本。

ADR-0025 ② 的 trait 没有这样的方法，实现只能经 `StorageCost::storage` 读取，所有运算都带上了 `K::Element: StorageCost` 约束。这有两个后果：`kalyx/0.1/F02/T00` D5 的“系数只经系数域 trait 访问”不成立；元素本身是多项式的父结构（ $K(t)$、以多项式环作系数）以后满足不了这个约束。

ADR-0025 已经预见到这个方法：确认 (1) 说 trait 封闭到 1.0，以便以后加入 `measure` 一类的必备方法而不破坏外部调用者；确认 (5) 写定 `measure` 的单位是 ③ R-X3 的（节点，逻辑字节）对 `Storage`，各域元素的公式由实现它的任务冻结。

## 决策

1. **新增必备方法。** `CoefficientRing` 增加

   ```rust
   fn measure(&self, a: &Self::Element) -> Storage;
   ```

   它返回元素按 ③ R-X3 的（节点，逻辑字节）成本，公式只依赖父结构与元素本身。它不计费，也不读上下文，与 `StorageCost` 相同；成本不能常数时间算出的元素，在建成时缓存成本，`measure` 只读出缓存。按 R-C7，它没有默认实现。
2. **有理数域 $\mathbb{Q}$ 的公式。** `Rationals` 的 `measure` 就是已冻结的有理数公式 $(1, \lvert n \rvert + \lvert d \rvert + 3)$。`Rational` 继续实现 `StorageCost`，这是数值模块自身的接口。
3. **共享算法。** 多项式的共享算法只经 `measure` 取系数成本，去掉 `K::Element: StorageCost` 约束。证据测试中的泛型辅助函数也只经 trait 比较系数，即用 `subtract` 加 `zero_test`，不用 `PartialEq`。
4. **以后的域。** 0.2 起加入的每个域都实现 `measure`，公式由实现该域的任务冻结，同 ADR-0025 确认 (5)。
5. **落点。** 在 `kalyx/0.1/F02/T00` 批 1 中实现。随该批的 PR 改写：kalyx `docs/architecture.md` 的 trait 草图、numbers 契约的 trait 一节、polynomials 契约。任务行与判据不变。

## 不采纳的方案

- **0.1 保留 `StorageCost` 约束，登记为偏差。** D5 要按偏差接受，0.2 加入 `measure` 时还要再改一次所有运算的签名，不采纳。

## 后果

- 代价：trait 多一个必备方法，以后每个域都要实现它。
- 收益：
  - D5 字面成立，多项式契约没有偏差；
  - 0.2 的 $K(t)$ 与以多项式作系数的环不必再改共享算法的签名。

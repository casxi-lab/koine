---
kind: adr
date: 2026-10-13
status: accepted
projects: [system, krepi]
relations:
  - {type: related, adr: ADR-0007}
---

# ADR-0009：原生运行时提供者与兼容配置分离

- 日期：2026-10-13
- 状态：采纳设计；依赖审计与移植验收独立
- 关联：[ADR-0007](0007-userspace-standard-libraries.md)、[标准库契约](../architecture/standard-library-support.md)、[Python 与形式化契约](../architecture/runtime-integration.md)

## 决定

初始线程配置、完整原生配置和 Linux/AArch64 兼容配置使用独立 target、CRT、sysroot、装载器身份与验收记录。初始 newlib 配置保留其有限用途。完整原生 C/POSIX/GNU 层选择 glibc 的 Casxi OS/sysdeps 移植，包含真实 NPTL、动态 TLS 与 rtld；不是将现有 Linux syscall 实现直接重命名。完整原生 Rust 使用 Casxi PAL，Go 使用实际 GOOS=casxi/arm64 编译器与 runtime 移植。

完整原生 C++ 采用 LLVM libc++/libc++abi/libunwind，C/C++ 编译器辅助由匹配的 compiler-rt 提供；Rust 保留与编译器匹配的 compiler-builtins。符号、分配器、TLS 与展开域必须统一核对，禁止把不同提供者的同名函数视为可互换。通用原子辅助的 pthread 后端必须接入真实比较后阻塞机制并验证跨 DSO 的唯一锁域；不能依赖无界自旋或假锁成功。

Linux 二进制兼容保留真实 Linux ABI、解释器路径和实际 GNU 运行库依赖；GNU libstdc++/libgcc_s 与原生 LLVM 库分开审计。原生使用 glibc 不赋予 Linux/manylinux 二进制或 wheel 身份。原生工具链名称必须通过真实编译器、配置脚本与包元数据移植落实。

完整 CPython 生态按 CAP-13 为必需目标，MicroPython 仅可提供附加轻量环境。解释器、标准库、pip/vendor/build backend、包与原生扩展分别建立配置、依赖、许可、接口和测试关系。

## 理由与约束

完整 POSIX/GNU、动态装载与通用生态需要一致的线程、TLS、取消、locale 与符号版本语义；继续扩充初始线程桩不能关闭完整目标。保留原生与 Linux 两套身份，便于分别验证 capability/PAL 与 Linux ABI，而不将源码可编译误认为二进制可运行。

glibc 移植、LLVM unwind 与 glibc cancellation 的集成、编译器 target、GCC 兼容库、配置后的传递依赖及逐项测试都需真实审计和实现。选择提供者不表示现有代码可直接构建或已获验收；版本、摘要、上游源锚点及精确配置由 system 的 runtime target contract 与源锁维护。缺少固定源、未核对语义或未映射测试属于审计缺口。

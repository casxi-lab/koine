# system/M20/T02 D3：`tests/` 剩余 Python 移交清单

- 基线：casxi-system main@`bcdc1acb36b34bf5c847f25219d7b68ee4290028`；分母：`git ls-files 'tests/*.py' 'tests/**/*.py'`，共 269 项，每项一个归属。
- 判据与分母见[开工记录](2026-11-01-m20-t02-start.md)，交付见[关闭记录](2026-11-01-m20-t02-close.md)。2026-11-01 按负责人决定由 JSON 改写为本表，内容不变。
- 方法：逐文件由一个代理按任务行判定归属并给出 file:line 证据，再由另一个代理独立复核同一块的每一项（269 项 0 处分歧）；随后两个独立评审按任务行与基线复核，按其意见改判 6 项（4 项改为待负责人裁定，2 项改归 system/M20/T04），证据只写基线上可查的事实。
- 证据中的行号以基线提交为准。

## 归属

| 归属 | 含义 | 项数 |
| --- | --- | --- |
| system/M20/T04 | Pi 5 与 RP1 套件及其导入闭包（运行器、协议与校验模块、板级串口）和这些模块的主机测试 | 47 |
| system/M20/T05（删除） | 共享 QEMU 运行器库，即形式化 feature 门运行的 tests/qemu_waits.py 的导入闭包在 tests/ 下的 21 个文件（闭包另含 scripts/qemu.py，属 system/M20/T03 清单），只测它们的主机测试，以及只为 tests/host 下各子包服务的包标记 | 38 |
| system/M20/T05（白名单） | 形式化门与构建链工具的测试（ADR-0013 决策 1、ADR-0015） | 22 |
| system/M20/T08 | tests/runtime 下 qualify.py 宿主驱动及同目录只为它们服务的宿主侧辅助文件（T08 D1 所列 tests/runtime 范围） | 47 |
| system/M17/T08 | 四个清单检查器（check-unsafe-inventory、check-kernel-state、check-elf、kernel_stack_inventory 与 review-kernel-stacks）的测试 | 5 |
| 随被测脚本 | 只测试或只服务一个 scripts/ 模块（或一个 scripts/ 包）的文件，去向随该脚本在 system/M20/T03 归属清单中的归属；“脚本”列写明路径 | 73 |
| 解释器内夹具（保留） | 在被测解释器内运行的夹具，保留并由 Rust 驱动启动（system/M20/T08 D1 标为保留） | 24 |
| 待负责人裁定 | 不属上列任一类；“证据”列写明理由，按项目页 OD-01 处置 | 13 |

## system/M20/T04

| 文件 | 证据 |
| --- | --- |
| `tests/host/services/__init__.py` | Empty marker of the six services host tests (e.g. test_channel_lifecycle.py:11 imports simulation.services.channel); outside the qemu_waits.py closure. |
| `tests/host/services/test_channel_lifecycle.py` | Host test of simulation/services/channel.py (import at test_channel_lifecycle.py:11), which the Pi 5 runner imports at pi5_kernel_hardware.py:17. |
| `tests/host/services/test_file_service.py` | Host test of simulation/services/files.py (import at test_file_service.py:10), held via streams.py:21 -&gt; uart_service.py:25 -&gt; rp1_service_workload.py:3. |
| `tests/host/services/test_platform_services.py` | Host test of simulation/services/platform_services.py (import at test_platform_services.py:10), held by files.py:21 in the Pi 5 RP1 chain. |
| `tests/host/services/test_session_streams.py` | Host test of simulation/services/streams.py (import at test_session_streams.py:10), held by uart_service.py:25 in the Pi 5 RP1 chain. |
| `tests/host/services/test_static_bootstrap.py` | Host test of simulation/services/bootstrap.py (import at test_static_bootstrap.py:11), held via qemu_devices.py:18 &lt;- channel.py:25 &lt;- pi5_kernel_hardware.py:17. |
| `tests/host/services/test_uart_service.py` | Host test of simulation/services/uart_service.py (import at test_uart_service.py:16), held by the RP1 workload at rp1_service_workload.py:3. |
| `tests/kernel_serial.py` | Board serial transport ('Bounded POSIX UART transport', kernel_serial.py:1) imported by Pi 5 runners pi5_kernel_hardware.py:15 and pi5_smp_hardware.py:16; T04 names the board serial transport. |
| `tests/pi5_kernel_hardware.py` | Pi 5 board runner ('Validate one integrated Pi 5 cold boot over an explicitly selected UART', pi5_kernel_hardware.py:2). |
| `tests/pi5_kernel_protocol.py` | Pi 5 cold-boot transcript validator (pi5_kernel_protocol.py:1) imported by pi5_kernel_hardware.py:16 and pi5_smp_hardware.py:17; T04 protocol module, outside the qemu_waits.py closure. |
| `tests/pi5_smp_hardware.py` | Pi 5 SMP board runner ('fixed-mapping Pi 5 four-CPU cold boot on an explicit UART', pi5_smp_hardware.py:2). |
| `tests/qemu_devices.py` | Layered suite imported only by simulation/services/channel.py:25 (Pi 5 services chain) and its own test; outside the qemu_waits.py closure. |
| `tests/qemu_kernel_smp.py` | Integrated SMP suite imported by the Pi 5 SMP runner at pi5_smp_hardware.py:18 and its own test; outside the qemu_waits.py closure. |
| `tests/qemu_lending.py` | Imported only by qemu_transfers.py:17 (Pi 5 services chain) and its own test; outside the qemu_waits.py closure. |
| `tests/qemu_sharing.py` | Imported by simulation/services/bootstrap.py:24 (Pi 5 services chain) and its own test; outside the qemu_waits.py closure. |
| `tests/qemu_smp.py` | SMP probe runner imported by pi5_smp_hardware.py:19 and qemu_kernel_smp.py:14; outside the qemu_waits.py closure. |
| `tests/qemu_transfers.py` | Imported by qemu_sharing.py:17 (Pi 5 services chain) and its own test; outside the qemu_waits.py closure. |
| `tests/rp1_gpio_protocol.py` | RP1 GPIO loopback validator imported by the Pi 5 protocol at pi5_kernel_protocol.py:87; outside the qemu_waits.py closure. |
| `tests/rp1_irq_protocol.py` | RP1 edge-interrupt checker imported by rp1_service_protocol.py:88 (RP1 suite); outside the qemu_waits.py closure. |
| `tests/rp1_link_protocol.py` | RP1 PCIe link transcript validator imported by pi5_kernel_protocol.py:76; outside the qemu_waits.py closure. |
| `tests/rp1_mmio_protocol.py` | RP1 BAR/SYSINFO validator imported by pi5_kernel_protocol.py:82 and rp1_gpio_protocol.py:4; outside the qemu_waits.py closure. |
| `tests/rp1_protocol.py` | RP1 read-only PCIe observation validator imported by pi5_kernel_protocol.py:71; outside the qemu_waits.py closure. |
| `tests/rp1_service_protocol.py` | RP1 service receipt validator imported by rp1_service_workload.py:8 and rp1_irq_protocol.py:7; outside the qemu_waits.py closure. |
| `tests/rp1_service_workload.py` | Hardware-only RP1 lease workload (rp1_service_workload.py:1) imported by test_rp1_service_progress.py:5; outside the qemu_waits.py closure. |
| `tests/simulation/__init__.py` | Empty package marker for simulation.services (imported e.g. at pi5_kernel_hardware.py:17); outside the qemu_waits.py closure. |
| `tests/simulation/services/__init__.py` | Empty package marker of the six service suites (imported e.g. at pi5_kernel_hardware.py:17); outside the qemu_waits.py closure. |
| `tests/simulation/services/bootstrap.py` | Imported by qemu_devices.py:18, held via channel.py:25 &lt;- pi5_kernel_hardware.py:17 (Pi 5 runner); outside the qemu_waits.py closure. |
| `tests/simulation/services/channel.py` | Imported by the Pi 5 runner at pi5_kernel_hardware.py:17 and by platform_services.py:21; outside the qemu_waits.py closure. |
| `tests/simulation/services/files.py` | Imported by streams.py:21, held via uart_service.py:25 &lt;- rp1_service_workload.py:3 (RP1 suite); outside the qemu_waits.py closure. |
| `tests/simulation/services/platform_services.py` | Imported by files.py:21, held via the RP1 chain up to rp1_service_workload.py:3; outside the qemu_waits.py closure. |
| `tests/simulation/services/streams.py` | Imported by uart_service.py:25, held by rp1_service_workload.py:3 (RP1 suite); outside the qemu_waits.py closure. |
| `tests/simulation/services/uart_service.py` | Imported by the RP1 workload at rp1_service_workload.py:3; outside the qemu_waits.py closure. |
| `tests/test_devices_protocol.py` | Part of the Pi 5 SMP and services chain; it tests tests/qemu_devices.py (:4), which is outside the 22-file qemu_waits closure. |
| `tests/test_kernel_smp_protocol.py` | Part of the Pi 5 SMP and services chain; it tests tests/qemu_kernel_smp.py (:4), which is outside the 22-file qemu_waits closure. |
| `tests/test_lending_protocol.py` | Part of the Pi 5 SMP and services chain; it tests tests/qemu_lending.py (:4), which is outside the 22-file qemu_waits closure. |
| `tests/test_pi5_kernel_boot.py` | Tests the Pi 5 modules kernel_serial, pi5_kernel_protocol and pi5_kernel_hardware (imports :20-23; ProtocolTests :217, SerialTests :257, runner cases in BundleTests :48 onward) and defines synthetic_boot (:26), which other tests import; BundleTests and CachedBundleTests (:243) also test scripts/pi5_kernel_bundle.py (import :19). |
| `tests/test_pi5_smp.py` | Pi5SmpAdmissionTests (:30) and Pi5SmpCaptureTests (:50) test the Pi 5 SMP runner pi5_smp_hardware (imports :40, :55); Pi5SmpInstructionTests (:8-27) test scripts/pi5_smp.py (import :6). |
| `tests/test_rp1_gpio_protocol.py` | Host test of the Pi 5 RP1 boot validator rp1_gpio_protocol (import at test_rp1_gpio_protocol.py:5); part of the Pi 5 boot validators. |
| `tests/test_rp1_irq_protocol.py` | Tests the RP1 IRQ profile of rp1_service_protocol.check (import :4, fixture from test_rp1_service_protocol :5), with the RP1 service files. |
| `tests/test_rp1_link_protocol.py` | Host test of the Pi 5 PCIe link validator rp1_link_protocol (import :4) and pi5_kernel_protocol.check_boot (:5); part of the Pi 5 boot validators. |
| `tests/test_rp1_mmio_protocol.py` | Host test of the RP1 BAR MMIO validator rp1_mmio_protocol (import :6) chained to pi5_kernel_protocol (:3); part of the Pi 5 boot validators. |
| `tests/test_rp1_protocol.py` | Host test of the Pi 5 RP1 PCIe validator rp1_protocol.check_rp1 (import :4) and check_boot (:5); part of the Pi 5 boot validators. |
| `tests/test_rp1_service_progress.py` | Only tests rp1_service_workload.irq_progress (import :5), and this test is that module's sole importer; part of the RP1 service suite. |
| `tests/test_rp1_service_protocol.py` | Host test of the RP1 service validator rp1_service_protocol (import :4), an RP1 suite module, ported to tools/tests/services/rp1_service.rs. |
| `tests/test_sharing_protocol.py` | Tests tests/qemu_sharing.py (import :4), held only by the Pi 5 services chain (simulation/services/bootstrap.py:24) outside the qemu_waits closure. |
| `tests/test_smp_protocol.py` | Tests tests/qemu_smp.py (import :3), imported only by the Pi 5 SMP runner pi5_smp_hardware.py:19 and qemu_kernel_smp.py:14, outside the qemu_waits closure. |
| `tests/test_transfers_protocol.py` | Tests tests/qemu_transfers.py (import :4), imported only by qemu_sharing.py:17 in the Pi 5 services chain, outside the qemu_waits closure. |

## system/M20/T05（删除）

| 文件 | 证据 |
| --- | --- |
| `tests/cache_protocol.py` | In the qemu_waits.py closure run by scripts/check-feature.py:395 (imported at qemu_physical_kernel.py:17); T04 excludes the shared QEMU library, so T05 despite pi5_kernel_protocol.py:3. |
| `tests/direct_protocol.py` | In the qemu_waits.py closure run by scripts/check-feature.py:395 (imported at qemu_ipc.py:24, qemu_memory.py:20); T04 excludes the shared QEMU library, so T05 despite pi5_kernel_protocol.py:4. |
| `tests/host/__init__.py` | Empty marker letting unittest discover (xtask/src/check.rs:129) reach tests/host/{services,runtime,python}, whose owners differ (T04, with-script, owner-decision); removable only at M20 close. |
| `tests/qemu_boot_entry.py` | In the qemu_waits.py closure run by scripts/check-feature.py:395 (imported at qemu_physical_kernel.py:14); T04 excludes the shared QEMU library, so T05 despite pi5_smp_hardware.py:20. |
| `tests/qemu_budget.py` | In the tests/qemu_waits.py import closure run by scripts/check-feature.py:395 (imported at qemu_ipc.py:17, qemu_capabilities.py:16); shared QEMU runner library, whose deletion T04 excludes. |
| `tests/qemu_capabilities.py` | In the tests/qemu_waits.py import closure run by scripts/check-feature.py:395 (imported at qemu_ipc.py:16); shared QEMU runner library, whose deletion T04 excludes. |
| `tests/qemu_context.py` | In the tests/qemu_waits.py import closure run by scripts/check-feature.py:395 (imported at qemu_ipc.py:20, qemu_scheduler.py:16); shared QEMU runner library, whose deletion T04 excludes. |
| `tests/qemu_diagnostics.py` | In the tests/qemu_waits.py import closure run by scripts/check-feature.py:395 (imported at qemu_runtime.py:21, qemu_foundations.py:17); shared QEMU runner library, whose deletion T04 excludes. |
| `tests/qemu_foundations.py` | In the tests/qemu_waits.py import closure run by scripts/check-feature.py:395 (imported at qemu_userspace.py:19, qemu_ipc.py:22); shared QEMU runner library, whose deletion T04 excludes. |
| `tests/qemu_ipc.py` | In the tests/qemu_waits.py import closure run by scripts/check-feature.py:395 (imported at qemu_waits.py:14); shared QEMU runner library, whose deletion T04 excludes. |
| `tests/qemu_irq.py` | In the tests/qemu_waits.py import closure run by scripts/check-feature.py:395 (imported at qemu_userspace.py:20, qemu_memory.py:16); shared QEMU runner library, whose deletion T04 excludes. |
| `tests/qemu_join.py` | In the tests/qemu_waits.py import closure run by scripts/check-feature.py:395 (imported at qemu_ipc.py:18); shared QEMU runner library, whose deletion T04 excludes. |
| `tests/qemu_memory.py` | In the tests/qemu_waits.py import closure run by scripts/check-feature.py:395 (imported at qemu_physical_kernel.py:15); shared QEMU runner library, whose deletion T04 excludes. |
| `tests/qemu_notifications.py` | In the tests/qemu_waits.py import closure run by scripts/check-feature.py:395 (imported at qemu_waits.py:15); shared QEMU runner library, whose deletion T04 excludes. |
| `tests/qemu_physical_kernel.py` | In the tests/qemu_waits.py import closure run by scripts/check-feature.py:395 (imported at qemu_waits.py:16); shared QEMU runner library, whose deletion T04 excludes. |
| `tests/qemu_quota.py` | In the tests/qemu_waits.py import closure run by scripts/check-feature.py:395 (imported at qemu_ipc.py:19); shared QEMU runner library, whose deletion T04 excludes. |
| `tests/qemu_runtime.py` | In the tests/qemu_waits.py import closure run by scripts/check-feature.py:395 (imported at qemu_waits.py:17); shared QEMU runner library, whose deletion T04 excludes. |
| `tests/qemu_scheduler.py` | In the tests/qemu_waits.py import closure run by scripts/check-feature.py:395 (imported at qemu_ipc.py:21); shared QEMU runner library, whose deletion T04 excludes. |
| `tests/qemu_smoke.py` | In the tests/qemu_waits.py import closure run by scripts/check-feature.py:395 (imported at qemu_waits.py:18); shared QEMU runner library, whose deletion T04 excludes. |
| `tests/qemu_userspace.py` | In the tests/qemu_waits.py import closure run by scripts/check-feature.py:395 (imported at qemu_waits.py:19); shared QEMU runner library, whose deletion T04 excludes. |
| `tests/qemu_waits.py` | Run as the formal gate 'qemu-waits' command at scripts/check-feature.py:395 and listed at verification/targets.json:49; root of the shared QEMU runner library that T04 excludes. |
| `tests/ram_protocol.py` | In the qemu_waits.py closure run by scripts/check-feature.py:395 (imported at direct_protocol.py:2); T04 excludes the shared QEMU library, so T05 despite pi5_kernel_protocol.py:63. |
| `tests/test_boot_entry_protocol.py` | Tests tests/qemu_boot_entry.py (import at :10), a qemu_waits closure member run by scripts/check-feature.py:395. |
| `tests/test_budget_protocol.py` | Tests tests/qemu_budget.py (import at :7), a qemu_waits closure member run by scripts/check-feature.py:395. |
| `tests/test_cache_protocol.py` | Tests tests/cache_protocol.py (import :4), in the qemu_waits.py closure run by scripts/check-feature.py:395; one case (:42-51) also tests the Pi 5 module pi5_kernel_protocol (import :5), and :7 imports synthetic_boot from test_pi5_kernel_boot. |
| `tests/test_capabilities_protocol.py` | Tests tests/qemu_capabilities.py (import at :5), a qemu_waits closure member run by scripts/check-feature.py:395. |
| `tests/test_context_protocol.py` | Tests tests/qemu_context.py (import at :7), a qemu_waits closure member run by scripts/check-feature.py:395. |
| `tests/test_diagnostics_protocol.py` | Tests tests/qemu_diagnostics.py and qemu_foundations.py (imports at :4-5), both in the qemu_waits closure run by scripts/check-feature.py:395. |
| `tests/test_direct_protocol.py` | Tests tests/direct_protocol.py (import :4), in the qemu_waits.py closure via qemu_ipc.py:24; :6 imports synthetic_boot from test_pi5_kernel_boot. |
| `tests/test_ipc_protocol.py` | Tests tests/qemu_ipc.py (import at :5), a qemu_waits closure member run by scripts/check-feature.py:395. |
| `tests/test_join_protocol.py` | Tests tests/qemu_join.py (import at :7), a qemu_waits closure member run by scripts/check-feature.py:395. |
| `tests/test_notification_protocol.py` | Tests tests/qemu_notifications.py (:4), a qemu_waits closure member (check-feature.py:395), and exports SUMMARY/replace to test_wait_capacity_protocol.py:6. |
| `tests/test_quota_protocol.py` | Tests tests/qemu_quota.py (import :7), a member of the 22-file qemu_waits import closure run by the formal gate (scripts/check-feature.py:395), so it goes with that library. |
| `tests/test_ram_protocol.py` | Tests tests/ram_protocol.py (import :3), which the qemu_waits.py closure reaches via direct_protocol.py:2; :5 imports synthetic_boot from test_pi5_kernel_boot. |
| `tests/test_scheduler_protocol.py` | Tests tests/qemu_scheduler.py (import :7), in the 22-file qemu_waits closure pinned by scripts/check-feature.py:395, so it is deleted with the shared QEMU runner library. |
| `tests/test_userspace_protocol.py` | Tests tests/qemu_userspace.py (import :13), in the qemu_waits.py closure run by scripts/check-feature.py:395; its two Pi 5 cases (:74, :83) also use pi5_kernel_protocol.isolation_profile (import :16). |
| `tests/test_wait_capacity_protocol.py` | Tests check_capacity of tests/qemu_notifications.py (import :4), in the qemu_waits closure (qemu_waits.py:15) run by scripts/check-feature.py:395; deleted with that library. |
| `tests/test_wait_protocol.py` | Tests tests/qemu_waits.py itself (import :4), the formal-gate QEMU command at scripts/check-feature.py:395, so it is deleted with the 22-file shared QEMU runner library. |

## system/M20/T05（白名单）

| 文件 | 证据 |
| --- | --- |
| `tests/test_bootbundle.py` | Tests scripts/bootbundle.py (spec at :7), the build-chain packer run by build.rs:126 and xtask/src/check.rs:99, which ADR-0013 decision 1 keeps out of the Rust rewrite. |
| `tests/test_cpp_sysroot.py` | Tests the sysroot builder scripts/cpp_sysroot (imports at :8-9), used by scripts/build-cpp-sysroot.py:7, a build-chain tool kept in Python by ADR-0013 decision 1. |
| `tests/test_engine_notices.py` | Tests scripts/runtime_dependencies/notices.py and rust.py (imports at :15-16), a whitelisted build-chain package; only one case (:157) also execs audit-engine-libraries.py. |
| `tests/test_feature_gate.py` | Tests the formal feature gate scripts/check-feature.py (spec at :13) and is itself a gate input at verification/development/features.json:984. |
| `tests/test_formal_backend.py` | Tests scripts/formal_backend.py (spec at :17), a formal-gate tool; both files are gate inputs at verification/development/features.json:991-992. |
| `tests/test_formal_bootstrap.py` | Tests verification/tooling installation.py and lock.py (loader at :17), formal-gate tooling, and is a gate input at verification/development/features.json:981. |
| `tests/test_formal_gate.py` | Tests scripts/check-formal.py (spec at :14), the formal gate itself, and is a gate input at verification/development/features.json:985. |
| `tests/test_formal_process.py` | Tests scripts/formal_process.py (loaded at :23-26), a formal-gate tool; both files are gate inputs at verification/development/features.json:989-990. |
| `tests/test_formal_qualification.py` | Tests verification/tooling/qualify.py (spec at :14), formal-gate qualification tooling, and is a gate input at verification/development/features.json:982. |
| `tests/test_lean_editor.py` | Tests verification/prepare-lean-editor.py (spec at :13), a formal-gate input at verification/development/features.json:983 with digest at semantic-review.json:123. |
| `tests/test_math_providers.py` | Tests scripts/user_images/math.py (:7), which user_images/cpp.py:12 feeds into scripts/bootbundle.py:18, a build-chain tool kept in Python by ADR-0013 decision 1. |
| `tests/test_native_gnu_elf.py` | Tests scripts/user_images/elf.py and layout.py (:7-8), bootbundle build-chain modules (scripts/bootbundle.py:15), kept in Python by ADR-0013 decision 1. |
| `tests/test_object_wait_proof.py` | Tests scripts/verify-object-waits.py (spec at :15), which hashes this test at :232; it is a formal-gate input at verification/development/features.json:988. |
| `tests/test_reference_refinement.py` | Tests the formal-gate tool scripts/verify-reference-refinement.py (loaded at :14), the thread-references extension at scripts/check-formal.py:29, so it stays on the whitelist. |
| `tests/test_reference_runner.py` | Tests verification/references/runner.py (:15-16), the Lean runner exec'd by formal tool verify-reference-refinement.py:338 (targets.json:100), a formal-gate test on the whitelist. |
| `tests/test_runtime_catalog.py` | Tests the build-chain package scripts/runtime_catalog (imports at test_runtime_catalog.py:11-13), a build-chain package kept in Python per ADR-0013 decision 1. |
| `tests/test_runtime_dependencies.py` | Tests build-chain modules scripts/runtime_dependencies/rust.py and vendor.py plus runtime_catalog.sources (imports :10-12), build-chain modules kept in Python per ADR-0013 decision 1. |
| `tests/test_runtime_inputs.py` | Tests scripts/user_images/runtime.py (loaded at test_runtime_inputs.py:10), the image-build module imported by scripts/bootbundle.py:16, a build-chain whitelist tool. |
| `tests/test_runtime_layout.py` | Tests scripts/user_images/layout.py (import :7), used by user_images/runtime.py:8 for bootbundle images, and imports test_bootbundle (:8); a build-chain whitelist test. |
| `tests/test_rust_sysroot.py` | Tests the Rust sysroot builder scripts/rust_sysroot/build.py and inputs.py (imports :9-10), used by scripts/build-rust-sysroot.py:7; sysroot builder tests are whitelisted. |
| `tests/test_scope_migration.py` | Tests formal-gate tools check-feature.py, check-scope-migration.py and check-formal.py (loaded at test_scope_migration.py:23-25), so it stays on the T05 whitelist. |
| `tests/test_sysroot_inputs.py` | Tests the newlib sysroot builder scripts/sysroot/newlib.py (import at test_sysroot_inputs.py:8), used by scripts/build-sysroot.py:7; sysroot builder tests are whitelisted. |

## system/M20/T08

| 文件 | 证据 |
| --- | --- |
| `tests/runtime/ca-origins/qualify.py` | Host qualify.py driver under tests/runtime: imports scripts/python_packaging_origins at ca-origins/qualify.py:19 and is bound only as a verifier input at scripts/python_packaging_origins.py:30. |
| `tests/runtime/cpython-thread-admission/qualify.py` | Host qualify.py driver running admission bodies on host threads (cpython-thread-admission/qualify.py:2), importing the verifier scripts/cpython_thread_admission at qualify.py:8. |
| `tests/runtime/cpython-thread-clocks/qualify.py` | Host qualify.py driver exercising pinned deadline bodies (cpython-thread-clocks/qualify.py:2), importing the verifier scripts/cpython_thread_clocks at qualify.py:14. |
| `tests/runtime/cpython-thread-conditions/qualify.py` | Host qualify.py driver for condition bodies on host threads (cpython-thread-conditions/qualify.py:2), importing the verifier scripts/cpython_thread_conditions at qualify.py:9. |
| `tests/runtime/cpython-thread-lifecycle/qualify.py` | Host qualify.py driver ('Qualify ... on the host', cpython-thread-lifecycle/qualify.py:2), importing the verifier scripts/cpython_thread_lifecycle at qualify.py:14. |
| `tests/runtime/cpython-thread-names/qualify.py` | Host qualify.py driver for name-selection cases (cpython-thread-names/qualify.py:2), importing the verifier scripts/cpython_thread_names at qualify.py:8. |
| `tests/runtime/cpython-thread-resources/qualify.py` | Host qualify.py driver using real host pthreads (cpython-thread-resources/qualify.py:2), importing the verifier scripts/cpython_thread_resources at qualify.py:14. |
| `tests/runtime/cpython-thread-runtime/build.py` | Host helper building the pinned interpreter (build.py:1, imports cpython_thread_names at :22); only the sibling qualify.py consumes its receipt (--build-receipt, qualify.py:21). |
| `tests/runtime/cpython-thread-runtime/qualify.py` | Host qualify.py driver for upstream thread suites (qualify.py:1) that imports result_checks at :14 and launches cases.py in the built interpreter at :136. |
| `tests/runtime/cpython-thread-runtime/result_checks.py` | Host-side result classifier existing only for this driver: imported by cpython-thread-runtime/qualify.py:14 and by its host test tests/test_cpython_thread_runtime.py:11. |
| `tests/runtime/cpython-thread-stack/qualify.py` | Host qualify.py driver for stack publication on host pthreads (cpython-thread-stack/qualify.py:2), importing the verifier scripts/cpython_thread_stack at qualify.py:15. |
| `tests/runtime/cpython-thread-startup/qualify.py` | Host qualify.py driver comparing startup bodies (cpython-thread-startup/qualify.py:2), importing the verifier scripts/cpython_thread_startup at qualify.py:15. |
| `tests/runtime/cpython-thread-sync/qualify.py` | Host qualify.py driver for native sync error paths on host pthreads (cpython-thread-sync/qualify.py:2), importing the verifier scripts/cpython_thread_sync at qualify.py:8. |
| `tests/runtime/cpython-thread-waits/qualify.py` | Host qualify.py driver checking wait bodies on the host (cpython-thread-waits/qualify.py:2), importing the verifier scripts/cpython_thread_waits at qualify.py:14. |
| `tests/runtime/ctypes-loader/qualify.py` | Host qualify.py driver (qualify.py:2) importing scripts/cpython_provider_audit and libffi_native_api at :14-15 and launching the checks.py fixture at :101. |
| `tests/runtime/ctypes-storage/qualify.py` | Host qualify.py driver (qualify.py:2) importing cpython_provider_audit, libffi_native_api and python_stdlib_audit at :14-16 and launching the checks.py fixture at :94. |
| `tests/runtime/ctypes-types/qualify.py` | Host qualify.py driver running the Simple_bool projection under sanitizers (ctypes-types/qualify.py:2), importing scripts/ctypes_native_types at qualify.py:13. |
| `tests/runtime/glibc-debug/qualify.py` | Host qualify.py driver (glibc-debug/qualify.py:2) importing scripts/glibc_generic_headers at :9, named as the debug_abi runner in docs/glibc-generic-header-review.json:6592. |
| `tests/runtime/glibc-errno/qualify.py` | Host qualify.py driver importing glibc_linux_layer_dispositions at :14 and running cargo xtask record at :31; the Rust verifier only binds it as input (glibc_errno_abi.rs:24 QUALIFY). |
| `tests/runtime/glibc-file-abi/qualify.py` | Host qualify.py driver compiling the native-file fixture (glibc-file-abi/qualify.py:2), importing the verifier scripts/glibc_generic_headers at qualify.py:13. |
| `tests/runtime/glibc-identity/qualify.py` | Host qualify.py driver for identity declarations (glibc-identity/qualify.py:2), importing the verifier scripts/glibc_generic_headers at qualify.py:13. |
| `tests/runtime/glibc-ioctl/qualify.py` | Host qualify.py driver importing glibc_linux_layer_dispositions at :13 and running cargo xtask record at :22; the Rust verifier only binds it as input (glibc_ioctl_abi.rs:25 QUALIFY). |
| `tests/runtime/glibc-ipc/qualify.py` | Host qualify.py driver for IPC declarations (glibc-ipc/qualify.py:2), importing the verifier scripts/glibc_generic_headers at qualify.py:9. |
| `tests/runtime/glibc-limits/qualify.py` | Host qualify.py driver for limits declarations (glibc-limits/qualify.py:2), importing the verifier scripts/glibc_generic_headers at qualify.py:14. |
| `tests/runtime/glibc-network/qualify.py` | Host qualify.py driver for network headers (glibc-network/qualify.py:2), importing the verifier scripts/glibc_generic_headers at qualify.py:14. |
| `tests/runtime/glibc-scheduler/qualify.py` | Host qualify.py driver importing glibc_linux_layer_dispositions at :9 and running cargo xtask record at :16; Rust verifier binds it as input (glibc_scheduler_contract.rs:22 QUALIFY). |
| `tests/runtime/glibc-signal/qualify.py` | Host qualify.py driver for signal declarations (glibc-signal/qualify.py:2), importing the verifier scripts/glibc_generic_headers at qualify.py:14. |
| `tests/runtime/glibc-stack/qualify.py` | Host qualify.py driver importing glibc_linux_layer_dispositions at :13 and running cargo xtask record at :21; the Rust verifier only binds it as input (glibc_stack_abi.rs:25 QUALIFY). |
| `tests/runtime/glibc-vm/qualify.py` | Host qualify.py driver for VM declarations (glibc-vm/qualify.py:2), importing the verifier scripts/glibc_generic_headers at qualify.py:15. |
| `tests/runtime/libc-abi/qualify.py` | Host qualify.py driver of the libc ABI generator (qualify.py:2, --generator at :18), bound as qualification.fixture in docs/rust-libc-abi.json:3777. |
| `tests/runtime/libc-abi/qualify_capture.py` | Host qualify driver writing a HOST_CONFIGURATION_CAPTURE_QUALIFICATION receipt (qualify_capture.py:34,162); imports rust_libc_capture, rust_libc_abi, runtime_dependencies at :15-17. |
| `tests/runtime/libc-abi/qualify_exports.py` | Host qualify driver writing summary.json (qualify_exports.py:175), importing scripts/rust_libc_exports and runtime_dependencies.vendor at :13-14. |
| `tests/runtime/libc-abi/qualify_projection.py` | Host qualify driver writing per-case receipts (qualify_projection.py:48), importing scripts/rust_libc_projection and runtime_dependencies.vendor at :13-14. |
| `tests/runtime/libc-abi/qualify_records.py` | Host qualify driver writing artifacts/libc-records summary.json (qualify_records.py:29,134), importing scripts/rust_libc_abi and rust_libc_records at :15-16. |
| `tests/runtime/libc-abi/qualify_values.py` | Host qualify driver writing summary.json from pinned host libc (qualify_values.py:2,177); tests/test_rust_libc_abi.py:77 only reads it as a drift-checked input. |
| `tests/runtime/libffi-api/qualify.py` | Host qualify.py driver for libffi headers and adapters (libffi-api/qualify.py:2), importing the verifier scripts/libffi_native_api at qualify.py:13. |
| `tests/runtime/libffi-build/qualify.py` | Host qualify.py driver regenerating libffi build inputs (libffi-build/qualify.py:2), importing the verifier scripts/libffi_native_build at qualify.py:8. |
| `tests/runtime/libffi-closures/qualify.py` | Host qualify.py driver inspecting the callback template (libffi-closures/qualify.py:2), importing the verifier scripts/libffi_native_closures at qualify.py:13. |
| `tests/runtime/libffi-harness/qualify.py` | Host qualify.py driver for libffi selection logic (libffi-harness/qualify.py:2), importing the verifier scripts/libffi_test_harness at qualify.py:9. |
| `tests/runtime/python-installation/qualify.py` | Host qualify.py driver importing scripts/python_installation_audit at :18 and launching the worker.py fixture with sys.executable -I -B at :52-53. |
| `tests/runtime/python-pip-functional/qualify.py` | Host qualify.py driver importing scripts/python_pip_functional at :18 and launching driver.py in the venv at :110; also invoked by python-vendor-tests/qualify.py:153. |
| `tests/runtime/python-pipeline/qualify.py` | Host qualify.py driver importing scripts/python_pipeline_audit at :16 and launching the worker.py fixture with sys.executable -I -B at :51. |
| `tests/runtime/python-test-runner/qualify.py` | Host qualify.py driver importing scripts/python_test_runner at :16 and launching the driver.py fixture with -I -S -B at :73. |
| `tests/runtime/python-truststore-guest/host.py` | Host-side QEMU guest helper asserting Darwin/arm64 (host.py:27) that exists only for the truststore drivers: imported by prepare.py:10 and qualify.py:11. |
| `tests/runtime/python-truststore-guest/prepare.py` | Host-side guest preparation helper for the truststore qualify.py driver: imports python_truststore_guest and host at :9-10 and runs build.py in the guest at :69. |
| `tests/runtime/python-truststore-guest/qualify.py` | Host qualify.py driver importing python_truststore_guest and host at :10-11 and running suite.py in the guest at :57; invoked by python-vendor-tests/qualify.py:171. |
| `tests/runtime/python-vendor-tests/qualify.py` | Host qualify.py driver importing scripts/python_vendor_tests at :14 and launching the test-runner driver (:86), pip-functional (:153) and truststore (:171) drivers. |

## system/M17/T08

| 文件 | 证据 |
| --- | --- |
| `tests/test_elf.py` | Tests scripts/check-elf.py (spec at :16), one of the four manifest checkers system/M17/T08 rewrites; test_rp1_elf.py:6 imports its checker. |
| `tests/test_kernel_stacks.py` | Tests scripts/kernel_stack_inventory.py (:7), which the M17/T08 row names with review-kernel-stacks.py:9; the T05 whitelist holds checkers only until M17/T08 rewrites them. |
| `tests/test_kernel_state_inventory.py` | Tests scripts/check-kernel-state.py (spec at :8), one of the four manifest checkers named in the M17/T08 row. |
| `tests/test_rp1_elf.py` | Tests scripts/check-elf.py profile symbols on Pi 5 RP1 ELFs via test_elf.checker (import :6); check-elf.py is one of the four checkers system/M17/T08 rewrites. |
| `tests/test_unsafe_inventory.py` | Tests scripts/check-unsafe-inventory.py (loaded :8) and its lexer rust_lexical (:7, cases already in tools/src/rust_lexical/tests.rs:180); M17/T08 names that checker directly. |

## 随被测脚本

| 文件 | 脚本 | 证据 |
| --- | --- | --- |
| `tests/engine_configuration.py` | `scripts/engine_audit/probes.py` | Thin runner over scripts/engine_audit/probes.py (engine_configuration.py:13,18,22,44), its only non-test importer; anchor binding docs/engine-runtime-requirements.json:312 moves with it. |
| `tests/host/runtime/__init__.py` | `scripts/records/runtime/runtime_audit_closure.py` | Empty marker whose only member is test_runtime_audit_closure.py, the test of scripts/records/runtime/runtime_audit_closure.py (test file:12-14); it goes with that verifier's test. |
| `tests/host/runtime/test_runtime_audit_closure.py` | `scripts/records/runtime/runtime_audit_closure.py` | Host test of the Python record verifier (imports runtime_audit_closure at test_runtime_audit_closure.py:12-14); docs/records/runtime/runtime-audit-closure/README.md:7-9 lists it as its test. |
| `tests/lean_audit.py` | `scripts/engine_audit/lean_probes.py` | Thin runner over scripts/engine_audit/lean_probes.py (lean_audit.py:17,93,95,109), its only non-test importer; its anchor binding at docs/engine-runtime-requirements.json:704 moves with that module. |
| `tests/test_cpython_native_configuration.py` | `scripts/cpython_native_configuration.py` | Imports only scripts/cpython_native_configuration.py (:13), whose LOCAL binding lists this test (scripts/cpython_native_configuration.py:24), so it follows that verifier. |
| `tests/test_cpython_provider_audit.py` | `scripts/cpython_provider_audit.py` | Tests scripts/cpython_provider_audit.py (import at :13), which binds this test at scripts/cpython_provider_audit.py:604, so it follows that verifier. |
| `tests/test_cpython_thread_admission.py` | `scripts/cpython_thread_admission.py` | Imports only scripts/cpython_thread_admission.py (:5), whose LOCAL binds this test (scripts/cpython_thread_admission.py:17), so it follows that verifier. |
| `tests/test_cpython_thread_clocks.py` | `scripts/cpython_thread_clocks.py` | Imports only scripts/cpython_thread_clocks.py (:9), whose LOCAL binds this test (scripts/cpython_thread_clocks.py:21), so it follows that verifier. |
| `tests/test_cpython_thread_conditions.py` | `scripts/cpython_thread_conditions.py` | Imports only scripts/cpython_thread_conditions.py (:5), whose LOCAL binds this test (scripts/cpython_thread_conditions.py:24), so it follows that verifier. |
| `tests/test_cpython_thread_lifecycle.py` | `scripts/cpython_thread_lifecycle.py` | Imports only scripts/cpython_thread_lifecycle.py (:9), whose LOCAL binds this test (scripts/cpython_thread_lifecycle.py:26), so it follows that verifier. |
| `tests/test_cpython_thread_names.py` | `scripts/cpython_thread_names.py` | Imports only scripts/cpython_thread_names.py (:5), whose LOCAL binds this test (scripts/cpython_thread_names.py:17), so it follows that verifier. |
| `tests/test_cpython_thread_resources.py` | `scripts/cpython_thread_resources.py` | Imports only scripts/cpython_thread_resources.py (:9), whose LOCAL binds this test (scripts/cpython_thread_resources.py:21), so it follows that verifier. |
| `tests/test_cpython_thread_stack.py` | `scripts/cpython_thread_stack.py` | Imports only scripts/cpython_thread_stack.py (:5), whose LOCAL binds this test (scripts/cpython_thread_stack.py:26), so it follows that verifier. |
| `tests/test_cpython_thread_startup.py` | `scripts/cpython_thread_startup.py` | Imports only scripts/cpython_thread_startup.py (:9), whose LOCAL binds this test (scripts/cpython_thread_startup.py:17), so it follows that verifier. |
| `tests/test_cpython_thread_sync.py` | `scripts/cpython_thread_sync.py` | Imports only scripts/cpython_thread_sync.py (:5), whose LOCAL binds this test (scripts/cpython_thread_sync.py:16), so it follows that verifier. |
| `tests/test_cpython_thread_waits.py` | `scripts/cpython_thread_waits.py` | Imports only scripts/cpython_thread_waits.py (:9), whose LOCAL binds this test (scripts/cpython_thread_waits.py:30), so it follows that verifier. |
| `tests/test_ctypes_native_calls.py` | `scripts/ctypes_native_calls.py` | Imports only scripts/ctypes_native_calls.py (:10), whose LOCAL binds this test (scripts/ctypes_native_calls.py:114), so it follows that verifier. |
| `tests/test_ctypes_native_module.py` | `scripts/ctypes_native_module.py` | Imports only scripts/ctypes_native_module.py (:12), whose LOCAL binds this test (scripts/ctypes_native_module.py:23), so it follows that verifier. |
| `tests/test_ctypes_native_storage.py` | `scripts/ctypes_native_storage.py` | Imports only scripts/ctypes_native_storage.py (:9), whose LOCAL binds this test (scripts/ctypes_native_storage.py:116), so it follows that verifier. |
| `tests/test_ctypes_native_types.py` | `scripts/ctypes_native_types.py` | Imports only scripts/ctypes_native_types.py (:9), whose LOCAL binds this test (scripts/ctypes_native_types.py:251), so it follows that verifier. |
| `tests/test_engine_contracts.py` | `scripts/engine_audit/contracts.py` | Imports only scripts/engine_audit/contracts.py (:14), an engine-audit module that is neither build chain nor a manifest checker, so it follows that script. |
| `tests/test_engine_dependencies.py` | `scripts/audit-engine-libraries.py` | Loads only scripts/audit-engine-libraries.py (:10-11) and exercises its dependency audit, an engine audit outside the whitelist, so it follows that script. |
| `tests/test_engine_probes.py` | `scripts/engine_audit/probes.py` | Imports only scripts/engine_audit/probes.py (:13), an engine source-probe module outside the whitelist and M17/T08, so it follows that script. |
| `tests/test_glibc_generic_headers.py` | `scripts/glibc_generic_headers.py` | Imports only scripts/glibc_generic_headers.py (:11), whose LOCAL binds this test (scripts/glibc_generic_headers.py:23), so it follows that verifier. |
| `tests/test_glibc_linux_layer_dispositions.py` | `scripts/glibc_linux_layer_dispositions.py` | Imports only scripts/glibc_linux_layer_dispositions.py (:13), whose LOCAL binds this test (scripts/glibc_linux_layer_dispositions.py:27), so it follows that script. |
| `tests/test_go_stdlib_audit.py` | `scripts/go_audit/` | Imports only the scripts/go_audit package (:9-11), whose sole other user is scripts/audit-go-stdlib.py:12-14; the item follows the owner the scripts/ list gives the whole package. |
| `tests/test_lean_audit.py` | `scripts/engine_audit/lean_probes.py` | Imports only scripts/engine_audit/lean_probes.py (:11), also used by tests/lean_audit.py:17, an engine-audit module outside the whitelist, so it follows that script. |
| `tests/test_libffi_native_api.py` | `scripts/libffi_native_api.py` | Imports only scripts/libffi_native_api.py (:11), whose LOCAL binds this test (scripts/libffi_native_api.py:16), so it follows that verifier. |
| `tests/test_libffi_native_build.py` | `scripts/libffi_native_build.py` | Imports only scripts/libffi_native_build.py (:6), whose LOCAL binds this test (scripts/libffi_native_build.py:12), so it follows that verifier. |
| `tests/test_libffi_native_closures.py` | `scripts/libffi_native_closures.py` | Imports only scripts/libffi_native_closures.py (:12), whose LOCAL binds this test (scripts/libffi_native_closures.py:15), so it follows that verifier. |
| `tests/test_libffi_test_harness.py` | `scripts/libffi_test_harness.py` | Imports only scripts/libffi_test_harness.py (:6), whose LOCAL binds this test (scripts/libffi_test_harness.py:14), so it follows that verifier. |
| `tests/test_native_ca_bundle.py` | `scripts/native_ca_bundle.py` | Tests scripts/native_ca_bundle.py (:13) and lends its fixture only to test_cpython_provider_audit.py:103, so it follows native_ca_bundle.py. |
| `tests/test_pi5_boot_bundle.py` | `scripts/prepare-pi5-boot.py` | Only tests scripts/prepare-pi5-boot.py, loaded via runpy at test_pi5_boot_bundle.py:15; the scripts/ file it tests is not part of the T04 suites. |
| `tests/test_pi5_probe_elf.py` | `scripts/check-pi5-probe.py` | Only tests scripts/check-pi5-probe.py, loaded at test_pi5_probe_elf.py:22 (the script's sole importer), so its fate follows that script. |
| `tests/test_python_backend_audit.py` | `scripts/python_backend_audit.py` | Only tests scripts/python_backend_audit.py (import at test_python_backend_audit.py:14); the test is a bound input, not verifier code, so it follows that script. |
| `tests/test_python_flit_origins.py` | `scripts/python_flit_origins.py` | Tests scripts/python_flit_origins.py (import :13, used on 27 lines); python_backend_audit (:14) is used once as a parent contract check (:267), so it follows the flit script. |
| `tests/test_python_hook_audit.py` | `scripts/python_hook_audit.py` | Only tests scripts/python_hook_audit.py (import at test_python_hook_audit.py:11), a sub-verifier of python_backend_audit, so its fate follows that script. |
| `tests/test_python_installation_audit.py` | `scripts/python_installation_audit.py` | Only tests scripts/python_installation_audit.py (import at test_python_installation_audit.py:12); driver use of that script is the script's concern, so it follows it. |
| `tests/test_python_metadata_audit.py` | `scripts/python_metadata_audit.py` | Only tests scripts/python_metadata_audit.py (import at test_python_metadata_audit.py:11), a sub-verifier of python_backend_audit, so its fate follows that script. |
| `tests/test_python_native_tags.py` | `scripts/python_native_tags.py` | Only tests scripts/python_native_tags.py (import at test_python_native_tags.py:14), so its fate follows that scripts/ verifier. |
| `tests/test_python_packaging_audit.py` | `scripts/python_packaging_audit.py` | Only tests scripts/python_packaging_audit.py (import at test_python_packaging_audit.py:22), so its fate follows that scripts/ verifier. |
| `tests/test_python_packaging_origins.py` | `scripts/python_packaging_origins.py` | Tests scripts/python_packaging_origins.py (import :12); it loads the ca-origins driver (:134-135) only as fixture input, so it follows the origins script. |
| `tests/test_python_pip_functional.py` | `scripts/python_pip_functional.py` | Tests scripts/python_pip_functional.py (import :11); python_vendor_tests is imported at :12 but never used, so it follows the pip-functional script. |
| `tests/test_python_pipeline_audit.py` | `scripts/python_pipeline_audit.py` | Only tests scripts/python_pipeline_audit.py (import at test_python_pipeline_audit.py:10), so its fate follows that scripts/ verifier. |
| `tests/test_python_rich_pipe.py` | `scripts/python_rich_pipe.py` | Tests scripts/python_rich_pipe.py (import :10, 9 of 12 cases); the 3 python_vendor_tests helper cases (:83-97) use its only importer, so it follows the rich-pipe script. |
| `tests/test_python_source_bootstrap.py` | `scripts/python_source_bootstrap.py` | Only tests scripts/python_source_bootstrap.py (import at test_python_source_bootstrap.py:16), which no other module imports, so it follows that script. |
| `tests/test_python_stdlib_audit.py` | `scripts/python_stdlib_audit.py` | Only tests scripts/python_stdlib_audit.py (import :16); the CPython snippets (e.g. :713) are fixture text, not guest fixtures, so it follows that script. |
| `tests/test_python_test_runner.py` | `scripts/python_test_runner.py` | Tests scripts/python_test_runner.py (import :17); it loads tests/runtime/python-test-runner/driver.py (:36) only as fixture input, so it follows that script. |
| `tests/test_python_truststore_guest.py` | `scripts/python_truststore_guest.py` | Only tests the host-side scripts/python_truststore_guest.py (import at :9), not the guest program, so its fate follows that scripts/ verifier. |
| `tests/test_python_value_audit.py` | `scripts/python_stdlib_audit.py` | Tests the value-module part of scripts/python_stdlib_audit.py (imported as a at test_python_value_audit.py:5), so it follows that script like test_python_stdlib_audit.py. |
| `tests/test_python_value_provenance.py` | `scripts/python_value_provenance.py` | Only tests scripts/python_value_provenance.py (import at test_python_value_provenance.py:12), so its fate follows that scripts/ verifier. |
| `tests/test_python_vendor_tests.py` | `scripts/python_vendor_tests.py` | Only tests scripts/python_vendor_tests.py (import :11); the pip-self-signed-provider.py path (:366) is fixture data, so it follows that script. |
| `tests/test_runtime_baselines.py` | `scripts/check-runtime-baselines.py` | Only tests scripts/check-runtime-baselines.py (loaded at test_runtime_baselines.py:10), a runtime-reference checker that is neither a formal-gate nor a build-chain tool. |
| `tests/test_runtime_cargo_audit.py` | `scripts/runtime_cargo_audit.py` | Only tests scripts/runtime_cargo_audit.py (import at test_runtime_cargo_audit.py:14), so its fate follows that scripts/ verifier. |
| `tests/test_runtime_cargo_graph.py` | `scripts/runtime_cargo_graph.py` | Only tests scripts/runtime_cargo_graph.py (import at test_runtime_cargo_graph.py:13), so its fate follows that scripts/ verifier. |
| `tests/test_runtime_cargo_resolution.py` | `scripts/runtime_cargo_resolution.py` | Only tests scripts/runtime_cargo_resolution.py (import at test_runtime_cargo_resolution.py:12), so its fate follows that scripts/ verifier. |
| `tests/test_runtime_cc_audit.py` | `scripts/runtime_cc_audit.py` | Tests scripts/runtime_cc_audit.py (import :13); runtime_cargo_graph and runtime_cargo_audit (:14-15) are parent fixtures, and :231 checks the cc snapshot, so it follows that script. |
| `tests/test_runtime_doc_comment_audit.py` | `scripts/runtime_doc_comment_audit.py` | Tests scripts/runtime_doc_comment_audit.py (import :15, AST read :200); the cc, graph and parent imports (:12-14) are fixtures, so it follows that script. |
| `tests/test_runtime_fastrand_test_audit.py` | `scripts/runtime_fastrand_test_audit.py` | Tests scripts/runtime_fastrand_test_audit.py (import :15); runtime_cc_audit and runtime_cargo_graph (:13-14) are parent fixtures, so it follows that script. |
| `tests/test_runtime_getrandom_audit.py` | `scripts/runtime_getrandom_audit.py` | Only tests scripts/runtime_getrandom_audit.py (import at test_runtime_getrandom_audit.py:11), so its fate follows that scripts/ verifier. |
| `tests/test_runtime_jobserver_audit.py` | `scripts/runtime_jobserver_audit.py` | Tests scripts/runtime_jobserver_audit.py (import :15); cc, graph and parent (:14,16,17) are fixtures, and :254 checks its own snapshot pair, so it follows that script. |
| `tests/test_runtime_tempfile_audit.py` | `scripts/runtime_tempfile_audit.py` | Tests scripts/runtime_tempfile_audit.py (import :16); cc, graph, parent and jobserver (:12-15) are parent fixtures, so it follows that script. |
| `tests/test_runtime_test_helper_audit.py` | `scripts/runtime_test_helper_audit.py` | Tests scripts/runtime_test_helper_audit.py (import :15); cc, graph, jobserver and parent (:12-16) are fixtures, so it follows that script. |
| `tests/test_rust_libc_abi.py` | `scripts/rust_libc_abi.py` | Only tests scripts/rust_libc_abi.py (import :11); the tests/runtime/libc-abi paths at :75-80 are checked inputs, not code under test, so it follows that script. |
| `tests/test_rust_libc_capture.py` | `scripts/rust_libc_capture.py` | Only tests scripts/rust_libc_capture.py (import at test_rust_libc_capture.py:9), so its fate follows that scripts/ module. |
| `tests/test_rust_libc_native_target.py` | `scripts/rust_libc_native_target.py` | Only tests scripts/rust_libc_native_target.py (import at test_rust_libc_native_target.py:10), so its fate follows that scripts/ module. |
| `tests/test_rust_libc_projection.py` | `scripts/rust_libc_projection.py` | Only tests scripts/rust_libc_projection.py (import at test_rust_libc_projection.py:8), so its fate follows that scripts/ module. |
| `tests/test_rust_libc_records.py` | `scripts/rust_libc_records.py` | Only tests scripts/rust_libc_records.py (import at test_rust_libc_records.py:10), so its fate follows that scripts/ module. |
| `tests/test_rust_native_configuration.py` | `scripts/rust_native_configuration.py` | Only tests scripts/rust_native_configuration.py (import :13); its path in runtime_target_contract/tables.rs:645 is a binding to re-point, not ownership. |
| `tests/test_serial_capture.py` | `scripts/serial_capture.py` | Only tests scripts/serial_capture.py (loaded :23, CLI run :243), a board helper outside the T04 suites, so it follows that script. |
| `tests/test_storage_media.py` | `scripts/storage_media.py` | Only tests scripts/storage_media.py (loaded at test_storage_media.py:15), whose sole importer is this test; not a whitelist tool, so it follows that script. |
| `tests/test_symbolize.py` | `scripts/symbolize.py` | Only tests scripts/symbolize.py (loaded :17), still imported by check-physical-kernel.py:12, pi5_smp.py:10 and review-kernel-stacks.py:10, so it follows that script. |
| `tests/test_wait_model_report.py` | `scripts/check_wait_model.py` | Only tests scripts/check_wait_model.py (import at test_wait_model_report.py:7), a wait-model receipt checker not run by check-formal or check-feature, so it follows that script. |

## 解释器内夹具（保留）

| 文件 | 证据 |
| --- | --- |
| `tests/runtime/cpython-thread-runtime/cases.py` | Runs inside the built CPython under test: cpython-thread-runtime/qualify.py:136 launches [profile['binary'],'-I','-B',cases,case_name]; kept Python per ADR-0013 decision 1. |
| `tests/runtime/ctypes-loader/checks.py` | ctypes fixture run inside CPython by ctypes-loader/qualify.py:101 ([sys.executable,'-B','-I',checks.py,extension]); ADR-0013 decision 1 keeps ctypes fixtures Python. |
| `tests/runtime/ctypes-storage/checks.py` | ctypes fixture run inside host CPython by ctypes-storage/qualify.py:94 ([sys.executable,'-B','-I',checks.py,ext]); kept Python per ADR-0013 decision 1. |
| `tests/runtime/python-installation/worker.py` | Worker run inside an isolated CPython by python-installation/qualify.py:52-53 that imports the pinned pip at worker.py:20-21; kept Python per ADR-0013 decision 1. |
| `tests/runtime/python-pip-functional/driver.py` | Runs pip functional roots under pytest inside the provider venv (driver.py:13,20), launched by python-pip-functional/qualify.py:110; ADR-0013 decision 1 keeps pip fixtures. |
| `tests/runtime/python-pip-functional/observer.py` | Startup module installed as 000_casxi_observer.pth (python-pip-functional/qualify.py:80) that runs inside the pip harness processes (observer.py:22); kept Python. |
| `tests/runtime/python-pipeline/worker.py` | Worker run inside CPython by python-pipeline/qualify.py:51 that imports the pinned pip package at worker.py:19-20; kept Python per ADR-0013 decision 1. |
| `tests/runtime/python-source-bootstrap/worker.py` | In-interpreter worker requiring -I -S -B (worker.py:31), named WORKER at scripts/python_source_bootstrap.py:23; fixture role beats with-script, so it is kept Python. |
| `tests/runtime/python-test-runner/driver.py` | Runs pytest inside the isolated interpreter (driver.py:68-69,93), launched by python-test-runner/qualify.py:73 and python-vendor-tests/qualify.py:86; kept Python. |
| `tests/runtime/python-test-runner/guard.py` | pytest plugin loaded inside the interpreter (guard.py:11 import pytest) and imported in the truststore guest by python-truststore-guest/driver.py:17; kept Python. |
| `tests/runtime/python-truststore-guest/build.py` | In-guest script asserting Linux/aarch64 (build.py:15), run by guest python3 from python-truststore-guest/prepare.py:69; ADR-0013 decision 1 keeps truststore guest scripts. |
| `tests/runtime/python-truststore-guest/driver.py` | Runs inside the guest CPython under test (driver.py:9-11 platform and digest checks, :16-17 import pytest, guard), launched by suite.py:57; kept Python. |
| `tests/runtime/python-truststore-guest/suite.py` | In-guest suite run by the guest CPython (python-truststore-guest/qualify.py:57) that checks the guest interpreter digest at suite.py:24 and launches driver.py at :57. |
| `tests/runtime/python-vendor-tests/conftest.py` | pytest conftest loaded inside the interpreter under test, materialized as conftest.py by scripts/python_vendor_tests.py:604; kept Python as an in-interpreter fixture. |
| `tests/runtime/python-vendor-tests/distro-conftest.py` | pytest fixture loaded inside the interpreter under test (distro-conftest.py:11 import pytest), listed at scripts/python_vendor_tests.py:28; kept Python. |
| `tests/runtime/python-vendor-tests/distro-linux-profile.py` | Fixture-only platform profile imported in-interpreter by distro-conftest.py:13 (from .linux_profile import ...), listed at scripts/python_vendor_tests.py:27; kept Python. |
| `tests/runtime/python-vendor-tests/pip-self-signed-provider.py` | pytest provider running inside the interpreter under test (pip-self-signed-provider.py:21 import pytest), listed at scripts/python_vendor_tests.py:30; kept Python. |
| `tests/runtime/python-vendor-tests/requests-network-conftest.py` | pytest conftest giving loopback HTTP/TLS servers inside the interpreter (requests-network-conftest.py:20 import pytest), listed at scripts/python_vendor_tests.py:29. |
| `tests/runtime/python-vendor-tests/rich-pipe-provider.py` | pytest provider inside the interpreter (rich-pipe-provider.py:13 import pytest) that launches rich_pipe_worker.py at :133; listed at scripts/python_vendor_tests.py:33. |
| `tests/runtime/python-vendor-tests/rich-pipe-worker.py` | Isolated child launched in-interpreter by rich-pipe-provider.py:133 to write through vendored Rich; listed at scripts/python_vendor_tests.py:34; kept Python. |
| `tests/runtime/python/reference.py` | Program run unchanged under the pinned CPython and MicroPython candidates by tests/runtime_audit.py:132 (expects PYTHON_REFERENCE PASS); kept as an interpreter fixture. |
| `tests/runtime/python/reference_module.py` | Module imported inside the interpreter under test by tests/runtime/python/reference.py:7 (from reference_module import total); stays Python with reference.py. |
| `tests/runtime/python/sqlite_extension.py` | Native-only fixture refusing non-Casxi interpreters (sqlite_extension.py:19), run as python3 -I in the image per tests/runtime/python/sqlite_extension.md:56; kept Python. |
| `tests/runtime/python/uncovered_stdlib.py` | Native-only fixture requiring sys.platform casxi (uncovered_stdlib.py:26), bound as FIXTURE by Rust verifier tools/src/records/runtime/python_stdlib_partition.rs:32. |

## 待负责人裁定

| 文件 | 证据 |
| --- | --- |
| `tests/cas_runtime_audit.py` | Host CAS-snapshot audit with no Rust port, built on runtime_audit helpers (cas_runtime_audit.py:11); no M20 row names tests/\*_audit.py, so owner picks T08 scope, T05 archive or whitelist. |
| `tests/go_runtime_audit.py` | Host Go std-consumer audit with no Rust port, built on runtime_audit helpers (go_runtime_audit.py:13); no M20 row names tests/\*_audit.py, so owner picks T08 scope, T05 archive or whitelist. |
| `tests/host/python/__init__.py` | Package marker (tests/host/python/__init__.py:1) whose only member is test_uncovered_stdlib_fixture.py, so it shares that owner-decision item's fate. |
| `tests/host/python/test_uncovered_stdlib_fixture.py` | Python-only host test that execs and mocks the kept guest fixture (test_uncovered_stdlib_fixture.py:16-18), digest-bound at engine_target_contract/tables.rs:219; owner picks whitelist or rewrite. |
| `tests/runtime/ctypes-python/qualify.py` | Host qualify.py driver (main at :155 writes summary.json) whose --exercise child (:157-166, spawned at :212) runs inside the interpreter; one file in two roles, while system/M20/T08 D2 keeps fixture files unchanged, so the owner decides the split. |
| `tests/runtime/python/value_modules.py` | Host qualifier writing artifacts/python-value-modules (:129) whose --child half (:128, :141) runs inside the interpreter; one file in two roles, while system/M20/T08 D2 keeps fixture files unchanged, so the owner decides the split. |
| `tests/runtime_audit.py` | Host reference-consumer audit over tests/runtime fixtures (runtime_audit.py:2,19) with no Rust port; T08 names only qualify.py drivers, so owner picks T08 scope, T05 archive or whitelist. |
| `tests/test_cpython_thread_runtime.py` | Tests tests/runtime/cpython-thread-runtime/result_checks.py (:10-11), a helper of a tests/runtime driver, but lies outside tests/runtime, the scope system/M20/T08 D1 lists; owner decides whether T08 takes it. |
| `tests/test_go_runtime_audit.py` | Tests tests/go_runtime_audit.py (:5), a standalone host Go-consumer audit, not a tests/runtime qualify.py driver or scripts/ module, so no T04-T08 row covers it; owner decides. |
| `tests/test_group_stop_pilot.py` | Tests verification/group-stop/pilot.py (:16-19), a formal extraction pilot that registers no required target (README.md:6) and is no gate input in features.json; owner decides. |
| `tests/test_low_level_probe.py` | Tests verification/low-level/probe.py (:8), a feasibility experiment that is not a required target (README.md:3) and records this test at probe.py:194; owner decides. |
| `tests/test_pi5_kernel.py` | Tests two checkers run by build-pi5-kernel.sh:105,108 (check-pi5-kernel.py, check-physical-kernel.py, loaded :24-25) plus T05-delete qemu_physical_kernel (:13); owner must pick one. |
| `tests/test_runtime_audit.py` | Tests run() of tests/runtime_audit.py (import :8), which is itself an owner-decision item; it shares that module's fate. |

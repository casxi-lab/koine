# 分阶段初始化与新域原子发布

日期：2026-10-12（America/Los_Angeles）。system/M08/T03 的准入／发布子范围；整体 IN PROGRESS / QUALIFIED。

system 本地提交 `94bcdddfbc6394119b2c62b3f9a32ebbdb8f7d41`，996 个 Git 文件与验收快照逐项一致。短事务预留独立 pending 槽、ASID 代次和四份未初始化页面，锁外完成清零和建表，最后在同一事务中绑定预算身份、原生进程／线程、页面凭据、保存上下文和 Ready owner。旧串行 create／destroy 接口继续关闭。

失败或丢失工作包时保留页面、ASID 和槽位；所有重试重新清零全部区域。显式取消须在锁外完整 scrub 后交回唯一凭据，才能释放从未激活或探测的 ASID 代次。快照单列 preparing，同时把 pending 计入页面与 ASID 总额度。对象容量、返回上下文或预算准入失败时不消费 prepared 包，不产生半发布对象；替换线程不会重置父／类别预算消费。

## 验证与限制

- 977 Rust PASS、6 项既有 ignored；669 Python PASS。11 项新测试覆盖无关域保持 Running、不同物理窗口、同数值 ASID 的新租约代次、旧句柄／回收凭据、部分清零／建表／取消失败、完整重试、元数据／页面／对象／预算容量、跨 arena、丢失 raw／ready 包和 owner 不回绕。
- 预算测试按存活线程接纳→真实 manager claim 的模型分派→返回→计费结算→owner 结算→终止回收→替换准入的顺序执行。超支债务与父／类别消费在替换后保留。这里的“真实 claim”指真实代码生成的元数据凭据，不是目标机执行。
- 最终源码 12 次 QEMU：1／2／4 核、single／multi TCG 的既有迁移和回收回归；其中回收 24 个域，56 次逐核确认、224 次旧地址实际异常、24 次缺失最后确认保留。另有一次 cached C++／CRT 启动、两轮回归，共 13 次模拟启动。
- 格式、主机／测试／目标 lint、空白、142 项静态、175 文件／876 处 unsafe／汇编词法清单及 370 个本地文档路径通过。限定直接栈链：SMP 启动 59,200／次核 19,808／异常 9,280+304；cached 启动 60,544／异常 9,120+304 字节。栈 QUALIFIED，完整最坏界 NOT_PROVEN。

新初始化／发布 API 的生命周期验证目前是主机模型。模拟回归运行既有固定 cohort 和运行时路径，尚未通过新 API 执行换绑物理页的替换线程；本批无 TFTP、继电器或 Pi 5 操作，不关闭 T03、T04 或 E04。

首候选也通过 977／669 和 13 次模拟；复核后把预算用例从独立 claim／已回收身份改为完整原生对象生命周期，最终源码重新构建和验证。原候选快照、镜像与日志保留在 system `work/domain-publication-stage/v1/`，不并入最终计数。词法清单仅恢复既有条目顺序以减少无关差异，解析后数据完全相等；记录 `inventory-order.json`，重新执行覆盖和空白检查，全部编译输入保持不变。

## 收据和后续

聚合 system `artifacts/domain-publication-validation/20261012T234750.096315Z/summary.json`，SHA-256 `f9f02c01b8623ade28c067cb31985c6f96aabda0153b6bb69ace3648b01e5a01`。同目录 `sources.json` SHA-256 `db73a075c2463043b4e4be4381ed208d22811541e85cb01ed52e09c106b9db60`；`commit-acceptance.json` 校验 996 个提交文件，并留有独立的源 ELF／构建记录副本。

SMP 源 ELF `995599353a617eac981f957ce0e4711e1fbde1aeda3f657f11702263e2907141`；cached 源 ELF `85101b5a1b90231c14e37c7248dc2fe9a7d29acf224d9e0598ffbeca7b2ade21`。cached 回归 `artifacts/qemu-cpp-std/20261012T234711.025447Z-physical-cached/summary.json`。仅本地提交，未合并或推送。

下一步接入原生初始化适配器，以不同物理页面和实际 ASID 新代次在全部已接纳 CPU 上执行替换线程，并再次完整回收。保留统一预算消费，使用独立严格结果协议；之后继续共享撤权／服务终态并发和 Pi 5 独立四核启动。

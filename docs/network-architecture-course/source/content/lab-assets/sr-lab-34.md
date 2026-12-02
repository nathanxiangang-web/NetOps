# 第 34 课实验 · 定位 SRv6 BE VPN 的四个故障域

## 准备

华为台架采用两台 PE、一台 P、两台业务主机。NE5000E VRP 8 的命令族作参考，按镜像支持检查 VPNv4 IPv6 地址族、Locator 及 End.DT4。本实验使用动态业务 SID。Linux 静态台架则固定使用 ::80，便于与合成 PCAP 对读。

| 观测对象 | 县侧 PE1 | 省侧 PE2 |
| --- | --- | --- |
| IPv6 源与 VPNv4 邻居地址 | 2001:db8:ff::1 | 2001:db8:ff::2 |
| Locator | 2001:db8:100:1::/64 | 2001:db8:100:2::/64 |
| VPN 实例／RT | GOV／65000:100 | GOV／65000:100 |
| 业务前缀／终端 | 10.1.1.0/24／10.1.1.2 | 10.1.4.0/24／10.1.4.2 |

## 按顺序取证

1. **传输层可达性**。先确认两端 IGP 邻接以及远端 Loopback 与 Locator 的路由来源。检查中转 P 路由表可到 Locator，客户 IPv4 前缀留在 PE 的 VPN 实例。
2. **业务路由**。双端 VPNv4 邻居正常时核对远端前缀、RT、IPv6 下一跳与业务 SID。记录实际学习到的 SID。PE1 的下一跳及业务 SID 应属于 PE2，但来自不同配置对象。
3. **出口行为**。在 PE2 查 End.DT4 转发表，记录 SID 和 GOV 映射，并确认 GOV 有直连出口与目标 ARP。
4. **实际数据面**。从 10.1.1.2 到 10.1.4.2 发 ICMP 或应用流。P 链路同时记录外层 IPv6 DA、是否带 SRH 及内层 IPv4；PE2 业务侧记录解封装流。用反向探测补齐回程。

## 两个故障分开验证

| 注入 | 预期保留 | 预期变化 | 恢复 |
| --- | --- | --- | --- |
| 在华为 PE2 撤掉 IS-IS 的 Locator 通告 | PE2 Loopback 的 IGP 路由；VPNv4 TCP 可继续建立 | 业务 SID 所属 Locator 在远端不可达。设备可撤销业务递归或保留未安装路由 | 重发 Locator 并复测两方向 |
| Linux 将 PE2 的固定业务 SID 改绑空 VRF 200 | 外层到 PE2 的路径与 SID 值 | 解封装后无法在表 200 找到客户出口，正向探测失败 | 将行为绑回 GOV 表 100 |
| 运维变式，比较错误 RT | 底层及 VPNv4 会话 | 目标 VRF 不导入匹配前缀。受设备平台 RT 过滤策略影响，可能在接收阶段即过滤 | 恢复匹配 RT 并复查业务表 |

Linux 运行：

```bash
sudo bash srv6-linux.sh be
sudo bash srv6-linux.sh vrf-fault
```

两轮均在临时 namespace 中运行，离开脚本自动清理。需要 Linux 6.1+、iproute2、VRF 及 SRv6 能力，含 End.DT4 的内核实现。该脚本使用静态路由；MP-BGP 通告业务 SID 的验证在华为参考台架执行。

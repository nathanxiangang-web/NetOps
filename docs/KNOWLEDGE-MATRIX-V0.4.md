# NetOps V0.4 知识覆盖矩阵

日期：2026-11-29  
范围：本地 27 份网络拓扑解析（01–27）与 1 份学习总目录，聚合为 20 个一级主题。矩阵只用于后续扩课的公开、非敏感依据，不发布文件名、原始图结构、组织/地址/人员/内部 ID、可逆映射或敏感片段。

## 1. 输入与统计口径

- 27 份解析为本地只读输入；学习总目录只作索引，不计入 27 份的分母。
- 本文只记录聚合计数与通用知识点名称，不发布原始资料。
- 同一主题在同一份解析中多次出现只计 1 份。
- 计入标准：该主题在“核心技术知识点”中单列，或在正文中至少有两处实质技术描述；模板性一句话、设备别名、纯背景提及不计。
- 合并主题分别注明子项：VLAN/STP、OSPF/IS-IS/BGP、MPLS/VPN、高可用/VRRP、广域/专线/5G、网络管理与自动化。
- 27 份解析不是 27 门课程；当前 16 门课程不是 27 份解析的一一映射。覆盖深度按当前课程的真实状态标注，不把提及当作课程覆盖，也不声称 HCIE 全覆盖。
- 实验平台为教学建议，不代表已实机验证。V0.4 仍只有 `l5-signature` 有 OpenSSL 隔离环境的 `verified` 记录，其余 15 门为 `guide-only`。

## 2. 27 份清点结果（聚合）

| 聚合区间 | 主题（份数） |
| --- | --- |
| 27 份全部涉及 | 基础连接/IP/ARP（27）、VLAN/STP（27；其中 STP 0）、高可用/VRRP（27；其中显式 VRRP/心跳 2）、观测/镜像（27） |
| 10–26 份涉及 | 防火墙/安全域/ACL（22）、MPLS/VPN（21；专节 5）、广域/专线/5G（14；专节 8）、虚拟化/云桌面（13；专节 6）、其他/应用交付（11；专节 8）、跨域交换（10；专节 6） |
| 5–9 份涉及 | OSPF/IS-IS/BGP（8；专节 3）、身份与零信任（8；专节 5）、灾备/RPO（6；专节 3）、网络管理与自动化（5 份管理面/告警；自动化 0） |
| 1–4 份涉及 | PKI/签名（4；专节 3）、静态路由（2；另 2 份单句背景）、IPv6/双栈（1；另 7 份单句背景）、存储网络（1） |
| 0 份涉及 | 数据中心/EVPN/VXLAN（0）、园区无线 WLAN（0） |

清点结论：27 份解析覆盖了 20 个一级主题中的 18 个；完全无本地依据的是数据中心/EVPN/VXLAN 与园区无线 WLAN。V0.4 把高频且已有基础课程衔接的 BGP、广域/双上联、高可用/VRRP、防火墙/安全域/ACL 推进为独立完整课程，但仍是教学指导，不是实机验证。

## 3. 知识覆盖矩阵

覆盖深度定义：

- **完整（V0.4/图即实验）**：有独立课程，且图文、地址规划、实验指导已按 V0.3 起的“图即实验”标准重整；不等于实机验证。
- **示意**：有课程或相关步骤，但未纳入完整统一，或仍存在示意地址与实验地址并存、深度不足。
- **未覆盖**：无独立课程，或只有背景性提及。

| 主题 | 27 份中出现份数（实际统计） | 当前课程（courseId 或“未覆盖”） | 覆盖深度（完整/示意/未覆盖） | 建议层级 L1–L5 | 下一轮选题/理由 | 依赖实验平台 |
| --- | --- | --- | --- | --- | --- | --- |
| 基础连接/IP/ARP | 27 | `l1-ping-path`；`l1-read-topology` | 完整（Ping）；读图示意 | L1 | 保持；为 IPv6/双栈补地址、网关与 ARP 对照 | eNSP |
| VLAN/STP | 27（VLAN 27；STP 0） | `l2-vlan-trunk`；`l2-loop-stp` | 完整（VLAN/Trunk）；STP 示意 | L2 | 保持 VLAN；STP 课按图即实验标准巩固，不新增课程 | eNSP |
| 静态路由 | 2（另 2 份单句背景，合计提及 4） | `l3-static-return` | 完整 | L3 | 保持；作为企业路径与双出口的前置 | eNSP |
| OSPF/IS-IS/BGP | 8（专节 3；IS-IS/BFD 未成课） | `l3-ospf-convergence`；`l3-bgp-basics`；`l4-mpls-vpn` | 完整（OSPF、BGP 基础）；IS-IS/BFD 未覆盖 | L3–L4 | BGP 基础已在 V0.4 补齐；IS-IS/BFD/FRR 仍只作进阶说明 | eNSP；EVE-NG |
| MPLS/VPN | 21（专节 5；其余为背景提及） | `l4-mpls-vpn` | 完整 | L4 | 保持；EVPN/VXLAN 的承载扩展放 P2 | eNSP（能力受限时 Linux FRRouting 替代标签部分） |
| 高可用/VRRP | 27（高可用形态 27；显式 VRRP/心跳 2） | `l4-ha-security` | 完整（V0.4 升级；教学指导） | L4 | V0.4 已关闭 P0-2；会话同步仍只做边界说明 | eNSP（VRRP）；EVE-NG（状态化会话可选） |
| 防火墙/安全域/ACL | 22（专节或核心段 11） | `l4-firewall-acl`；`l4-ha-security`；`l5-zero-trust` | 完整（V0.4 新课；教学指导） | L3–L4 | V0.4 已关闭 P1-5；ACL 与安全策略分写已落地 | EVE-NG / eNSP（USG 镜像）；S5700 |
| 身份与零信任 | 8（专节 5） | `l5-zero-trust` | 示意 | L5 | 补设备上下文、令牌受众与日志关联 | EVE-NG；Linux（FreeRADIUS） |
| PKI/签名 | 4（专节 3） | `l5-signature` | 完整（`verified`，OpenSSL） | L5 | 保持；SM9 与电子印章作为 P2 观察项 | Linux（OpenSSL） |
| 虚拟化/云桌面 | 13（专节 6） | `l5-cloud-desktop` | 示意 | L5 | 补控制面与会话面分开验证、存储路径 | EVE-NG；Linux |
| 数据中心/EVPN/VXLAN | 0 | 未覆盖 | 未覆盖 | L4–L5 | P2：按公开通用技术列入观察；27 份无此技术依据 | eNSP/EVE-NG（支持 EVPN 的镜像；本版不承诺） |
| 园区无线 | 0（5G 移动接入不计园区 WLAN） | 未覆盖 | 未覆盖 | L2–L3 | P2：按公开通用技术列入观察；27 份无 WLAN/AP/AC/SSID 专节 | eNSP 无线模块；EVE-NG（WLC/AP 镜像） |
| 广域/专线/5G | 14（专节 8；5G 专节 2） | `l4-wan-dual-uplink`；5G 未覆盖 | 完整（双出口/广域选路，V0.4）；5G 未覆盖 | L3–L4 | V0.4 已关闭 P0-1 的广域/双上联部分；5G 仍为 P0 缺口 | eNSP/EVE-NG（专线仅逻辑仿真）；5G 核心仅 guide-only |
| 观测/镜像 | 27（观测/审计面；镜像专节 5） | `l5-observability` | 示意 | L4–L5 | 补网络管理面、探针与告警 | eNSP（端口镜像）；EVE-NG（OVS） |
| 跨域交换 | 10（专节 6） | `l5-data-continuity` | 示意 | L5 | 用回执、复制位点与数据新鲜度组织证据链 | Linux 隔离；EVE-NG |
| 灾备/RPO | 6（专节 3） | `l5-data-continuity` | 示意 | L5 | 与跨域交换合并为两幕，补恢复点与数据新鲜度 | Linux 隔离（PostgreSQL/文件快照） |
| IPv6/双栈 | 1（另 7 份单句背景，合计提及 8） | 未覆盖 | 未覆盖 | L3–L4 | P0 仍开放；唯一完全未覆盖的基础协议族 | eNSP（IPv6）；Linux |
| 网络管理与自动化 | 5（管理面/告警专节 5；自动化编排 0） | 未覆盖（`l5-observability` 只覆盖旁路镜像） | 未覆盖 | L4–L5 | P1：管理面、探针与告警；P2：自动化与配置管理 | eNSP/SNMP 模拟；Linux |
| 存储网络 | 1 | 未覆盖 | 未覆盖 | L4–L5 | 与虚拟化/云桌面合并；FC 存储难仿真，标 guide-only | EVE-NG；Linux（FC 路径仅识别） |
| 其他（应用交付/业务依赖） | 11（专节 8） | `l5-cloud-desktop`；`l5-observability`；`l1-read-topology` | 示意 | L4–L5 | 不单列候选；并入管理面与现有课程巩固 | EVE-NG；Linux HTTP |

说明：矩阵只把 16 门现有课程标为真实覆盖。`l1-read-topology` 是读图与故障域课程，不因主题表中出现“应用依赖”就升级为完整覆盖；`l4-mpls-vpn` 中的 BGP 只覆盖 VPNv4 场景，不据此把 MPLS 课写成完整 BGP 课；BGP 基础由 `l3-bgp-basics` 单独承担。完整课九门为 Ping、VLAN/Trunk、静态路由、OSPF、MPLS L3VPN、BGP 基础、WAN 双出口、HA、防火墙/ACL。

## 4. V0.4 已关闭与仍开放

### 4.1 已关闭

| 候选 | 关闭依据 | 对应课程 | 状态边界 |
| --- | --- | --- | --- |
| P0-1 广域/专线与双上联选路 | 新增 `l4-wan-dual-uplink`，双 ISP、四 AS、四条 eBGP、主备 local-preference、主链路故障与回程验证 | `l4-wan-dual-uplink` | 专线与运营商为逻辑示意；BFD/FRR 未配置；不是生产实测 |
| P0-2 高可用、VRRP 与状态化切换 | 升级 `l4-ha-security`，VRRP vrid 10、优先级 120/100、preempt 30、track reduced 30、上游回程边界 | `l4-ha-security` | VRRP 与状态化会话同步分开；eNSP AR 不验证 HRP；EVE-NG 会话同步为可选 |
| P1-5 防火墙安全域、ACL 与回程 | 新增 `l4-firewall-acl`，三安全域、三条 permit + deny-all、回程故障与交换机 ACL 对照 | `l4-firewall-acl` | 命令受镜像版本影响；未实机 |
| BGP 基础缺口（V0.4 新增） | 新增 `l3-bgp-basics`，eBGP、network 依赖本地 RIB、AS_PATH/NEXT_HOP、出方向 route-policy | `l3-bgp-basics` | 只有 eBGP；iBGP/BFD/FRR 仅理论 |

### 4.2 仍开放

| 优先级 | 候选 | 27 份依据（聚合） | 建议层级 | 依赖实验平台 | 边界 |
| --- | --- | --- | --- | --- | --- |
| P0 | IPv6/双栈与过渡 | 1 份专节，8 份提及 | L3–L4 | eNSP（IPv6）；Linux | 唯一完全未覆盖的基础协议族；V0.4 未排入 |
| P0 | 5G/移动专网与接入认证 | 2 份专节 | L4 | EVE-NG/Linux（5G 核心仅 guide-only） | 5G 核心与专网无法公开复现，只做接入、认证、地址与路由隔离教学 |
| P1 | 身份、RADIUS 与零信任 | 8 份涉及，5 份专节 | L5 | EVE-NG；Linux（FreeRADIUS） | 现课 `l5-zero-trust` 仍为示意 |
| P1 | 跨域受控交换与灾备/RPO | 跨域 10 份、灾备 6 份（专节 6/3） | L5 | Linux 隔离；EVE-NG | 现课 `l5-data-continuity` 为示意 |
| P1 | 虚拟化/云桌面与存储网络 | 虚拟化 13 份、存储 1 份（专节 6/1） | L5 | EVE-NG；Linux | 现课 `l5-cloud-desktop` 为示意；FC 只做路径识别 |
| P1 | 网络管理面、探针与告警 | 5 份（管理面/告警专节 5；自动化 0） | L4–L5 | eNSP/SNMP 模拟；Linux | `l5-observability` 只覆盖旁路镜像 |
| P2 | 数据中心 EVPN/VXLAN | 0 份 | L4–L5 | eNSP/EVE-NG（支持 EVPN 的镜像） | 27 份无此技术依据；只作公开技术观察 |
| P2 | 园区无线 WLAN | 0 份 | L2–L3 | eNSP 无线模块；EVE-NG（WLC/AP 镜像） | 27 份无 WLAN/AP/AC/SSID 专节 |
| P2 | 网络自动化与配置管理 | 0 份自动化实质 | L4–L5 | Linux（NETCONF/SNMP 模拟） | 27 份有管理面/告警，但没有自动化编排专节 |

## 5. 覆盖结论与边界

- 16 门课程中九门达到“完整（V0.4/图即实验）”：`l1-ping-path`、`l2-vlan-trunk`、`l3-static-return`、`l3-ospf-convergence`、`l4-mpls-vpn`、`l3-bgp-basics`、`l4-wan-dual-uplink`、`l4-ha-security`、`l4-firewall-acl`。
- 高可用、防火墙/ACL、BGP、广域/双出口从“示意/空缺”变为完整课程；这里的“完整”是教学指导与图文配置一致，不是实机通过。
- 仍有课程但仅示意：身份与零信任、虚拟化/云桌面、观测/镜像、跨域交换、灾备/RPO、应用交付。
- 仍完全未覆盖的关键主题：IPv6/双栈、5G/移动专网、数据中心/EVPN/VXLAN、园区无线 WLAN、存储网络、网络自动化。V0.4 未新增这些课程。
- 27 份中反复出现但现课无独立完整课程：管理面/告警。广域/双上联与高可用已在 V0.4 关闭。
- 16 门课程不是 27 份解析的逐图映射；本矩阵不把“涉及份数”等同于课程数量，也不表示覆盖全部 HCIE-Datacom 技术或等同官方培训。
- 本文不修改 `docs/PROJECT-STATE.md`、蓝图、`AGENTS.md` 或 `V0.4-PLAN.md`，不提交 git。统计与候选供下一阶段由项目负责人决定。
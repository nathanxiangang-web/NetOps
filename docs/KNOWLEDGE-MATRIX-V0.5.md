# NetOps V0.5 知识覆盖矩阵

日期：2026-11-29  
范围：本地 27 份网络拓扑解析（01–27）与 1 份学习总目录，聚合为 20 个一级主题。矩阵只用于后续扩课的公开、非敏感依据，不发布文件名、原始图结构、组织/地址/人员/内部 ID、可逆映射或敏感片段。

本矩阵在 [V0.4 矩阵](KNOWLEDGE-MATRIX-V0.4.md) 的口径上更新。V0.5 关闭 IPv6/双栈与网络管理面/告警两个空缺，把 STP/RSTP/MSTP 与观测/镜像由示意升级为完整；5G/移动专网仍未覆盖。

## 1. 输入与统计口径

- 27 份解析为本地只读输入；学习总目录只作索引，不计入 27 份的分母。
- 本文只记录聚合计数与通用知识点名称，不发布原始资料。
- 同一主题在同一份解析中多次出现只计 1 份。
- 计入标准：该主题在“核心技术知识点”中单列，或在正文中至少有两处实质技术描述；模板性一句话、设备别名、纯背景提及不计。
- 合并主题分别注明子项：VLAN/STP、OSPF/IS-IS/BGP、MPLS/VPN、高可用/VRRP、广域/专线/5G、网络管理与自动化。
- 20 个聚合主题中，18 项有本地依据（至少 1 份解析实质涉及），2 项没有本地依据：数据中心/EVPN/VXLAN、园区无线 WLAN。
- 27 份解析不是 27 门课程；当前 18 门课程不是 27 份解析的一一映射。覆盖深度按当前课程的真实状态标注，不把提及当作课程覆盖，也不声称 HCIE 全覆盖。
- 实验平台为教学建议，不代表已实机验证。V0.5 仍只有 `l5-signature` 有 OpenSSL 隔离环境的 `verified` 记录，其余 17 门为 `guide-only`。

## 2. 27 份清点结果（聚合）

| 聚合区间 | 主题（份数） |
| --- | --- |
| 27 份全部涉及 | 基础连接/IP/ARP（27）、VLAN/STP（27；V0.4 口径中 STP 0，V0.5 以公开基础协议独立补强 STP/RSTP/MSTP，不伪造本地 STP 专节）、高可用/VRRP（27；其中显式 VRRP/心跳 2）、观测/镜像（27） |
| 10–26 份涉及 | 防火墙/安全域/ACL（22）、MPLS/VPN（21；专节 5）、广域/专线/5G（14；专节 8）、虚拟化/云桌面（13；专节 6）、其他/应用交付（11；专节 8）、跨域交换（10；专节 6） |
| 5–9 份涉及 | OSPF/IS-IS/BGP（8；专节 3）、身份与零信任（8；专节 5）、灾备/RPO（6；专节 3）、网络管理与自动化（5 份管理面/告警；自动化 0） |
| 1–4 份涉及 | PKI/签名（4；专节 3）、静态路由（2；另 2 份单句背景）、IPv6/双栈（1；另 7 份单句背景）、存储网络（1） |
| 0 份涉及 | 数据中心/EVPN/VXLAN（0）、园区无线 WLAN（0） |

清点结论：27 份解析覆盖了 20 个一级主题中的 18 个；完全无本地依据的是数据中心/EVPN/VXLAN 与园区无线 WLAN。V0.5 把已有依据但此前空缺的 IPv6/双栈、网络管理面/告警推进为完整课程，并把 STP/RSTP/MSTP 与观测/镜像补齐为完整；这些是教学指导，不是实机验证。

## 3. 知识覆盖矩阵

覆盖深度定义：

- **完整（V0.5/图即实验）**：有独立课程，且图文、地址规划、实验指导已按 V0.3 起的“图即实验”标准重整；不等于实机验证。
- **示意**：有课程或相关步骤，但未纳入完整统一，或仍存在示意地址与实验地址并存、深度不足。
- **未覆盖**：无独立课程，或只有背景性提及。

| 主题 | 27 份中出现份数（实际统计） | 当前课程（courseId 或“未覆盖”） | 覆盖深度（完整/示意/未覆盖） | 建议层级 L1–L5 | 下一轮选题/理由 |
| --- | --- | --- | --- | --- | --- |
| 基础连接/IP/ARP | 27 | `l1-ping-path`；`l1-read-topology` | 完整（Ping）；读图示意 | L1 | 保持；IPv6 课已补地址、网关与邻居对照，ARP 与 NDP 分属两个地址族 |
| VLAN/STP | 27（VLAN 27；STP 无本地专节，按公开基础协议补强） | `l2-vlan-trunk`；`l2-loop-stp` | 完整（VLAN/Trunk）；完整（STP/RSTP；MSTP 理论） | L2 | V0.5 已关闭 STP 示意项；MSTP 实例与多 VLAN 负载分担留 P2 实测 |
| 静态路由 | 2（另 2 份单句背景，合计提及 4） | `l3-static-return` | 完整 | L3 | 保持；作为企业路径与 IPv6 双栈的前置 |
| OSPF/IS-IS/BGP | 8（专节 3；IS-IS/BFD 未成课） | `l3-ospf-convergence`；`l3-bgp-basics`；`l4-mpls-vpn` | 完整（OSPF、BGP 基础）；IS-IS/BFD/FRR 未覆盖 | L3–L4 | V0.4 已补 BGP 基础；IS-IS/BFD/FRR 仍只作进阶说明，列 P2 |
| MPLS/VPN | 21（专节 5；其余为背景提及） | `l4-mpls-vpn` | 完整 | L4 | 保持；EVPN/VXLAN 承载扩展属 P2，无本地依据 |
| 高可用/VRRP | 27（高可用形态 27；显式 VRRP/心跳 2） | `l4-ha-security` | 完整（V0.5 P2 同步回程与同网段边界） | L4 | 已关闭 P0-2；状态化会话同步仍只做边界说明 |
| 防火墙/安全域/ACL | 22（专节或核心段 11） | `l4-firewall-acl`；`l4-ha-security`；`l5-zero-trust` | 完整（防火墙/ACL）；零信任示意 | L3–L4 | V0.4 已关闭 P1-5；V0.5 补测试服务准备与新连接判据 |
| 身份与零信任 | 8（专节 5） | `l5-zero-trust` | 示意 | L5 | 补设备上下文、令牌受众与日志关联，列 P1 |
| PKI/签名 | 4（专节 3） | `l5-signature` | 完整（`verified`，OpenSSL 3.0.13） | L5 | 保持；SM9 与电子印章作 P2 观察项 |
| 虚拟化/云桌面 | 13（专节 6） | `l5-cloud-desktop` | 示意 | L5 | 补控制面与会话面分开验证、存储路径，列 P1 |
| 数据中心/EVPN/VXLAN | 0 | 未覆盖 | 未覆盖 | L4–L5 | P2：按公开通用技术列入观察；27 份无此技术依据 |
| 园区无线 | 0（5G 移动接入不计园区 WLAN） | 未覆盖 | 未覆盖 | L2–L3 | P2：按公开通用技术列入观察；27 份无 WLAN/AP/AC/SSID 专节 |
| 广域/专线/5G | 14（专节 8；5G 专节 2） | `l4-wan-dual-uplink`；5G 未覆盖 | 完整（双出口/广域选路）；5G 未覆盖 | L3–L4 | 双出口已在 V0.4 关闭；5G 仍是 P0 缺口 |
| 观测/镜像 | 27（观测/审计面；镜像专节 5） | `l5-observability` | 完整（V0.5 升级：源口/观察口/方向/丢副本/TLS 边界） | L4–L5 | V0.5 已关闭原“示意”项；采集容量与 SIEM 关联仍以理论为主 |
| 跨域交换 | 10（专节 6） | `l5-data-continuity` | 示意 | L5 | 用回执、复制位点与数据新鲜度组织证据链，列 P1 |
| 灾备/RPO | 6（专节 3） | `l5-data-continuity` | 示意 | L5 | 与跨域交换合并为两幕，补恢复点与数据新鲜度，列 P1 |
| IPv6/双栈 | 1（另 7 份单句背景，合计提及 8） | `l3-ipv6-dual-stack` | 完整（V0.5 新增） | L3–L4 | V0.5 已关闭 P0；NDP/RA/SLAAC/DHCPv6 作边界，未实机 |
| 网络管理与自动化 | 5（管理面/告警专节 5；自动化编排 0） | `l4-network-management` | 完整（管理面/告警，V0.5 新增）；自动化未覆盖 | L4–L5 | V0.5 已关闭管理面/告警 P1；自动化与配置管理仍 P2 |
| 存储网络 | 1 | 未覆盖 | 未覆盖 | L4–L5 | 与虚拟化/云桌面合并；FC 存储难仿真，P1/P2 |
| 其他（应用交付/业务依赖） | 11（专节 8） | `l5-cloud-desktop`；`l5-observability`；`l1-read-topology` | 示意 | L4–L5 | 不单列候选；并入管理面与现有课程巩固 |

说明：矩阵只把 18 门现有课程标为真实覆盖。`l1-read-topology` 是读图与故障域课程，不因主题表中出现“应用依赖”就升级为完整覆盖；`l4-mpls-vpn` 中的 BGP 只覆盖 VPNv4 场景，不据此把 MPLS 课写成完整 BGP 课；BGP 基础由 `l3-bgp-basics` 单独承担。`l5-observability` 的系统日志与告警关联只到端口镜像与采集边界，不把 `l4-network-management` 的 SNMP/Trap/Syslog 说成实机。

## 4. 13 门完整课程（图即实验）

V0.5 完整课为 13 门：

| 序号 | 课程 | 层级 | 完整依据 |
| --- | --- | --- | --- |
| 1 | `l1-ping-path` | L1 | IP、ARP、ICMP、转发路径与故障取证 |
| 2 | `l2-vlan-trunk` | L2 | VLAN、Trunk、MAC 学习与广播域 |
| 3 | `l2-loop-stp` | L2 | RSTP 根桥、端口角色、边缘端口、断链接替；MSTP 理论 |
| 4 | `l3-static-return` | L3 | 静态路由、默认网关、回程与最长前缀匹配 |
| 5 | `l3-ospf-convergence` | L3 | 邻居、LSA、SPF 与收敛 |
| 6 | `l3-ipv6-dual-stack` | L3 | 双栈地址、NDP、独立路由与回程、三类证据 |
| 7 | `l3-bgp-basics` | L3 | eBGP、`network` 依赖本地 RIB、AS_PATH/NEXT_HOP、route-policy |
| 8 | `l4-mpls-vpn` | L4 | MPLS L3VPN、标签、VRF 与隔离 |
| 9 | `l4-wan-dual-uplink` | L4 | 四 AS、四条 eBGP、local-preference 主备与回程切换 |
| 10 | `l4-ha-security` | L4 | VRRP、track、上游回程、同网段/跨网段对照与会话边界 |
| 11 | `l4-firewall-acl` | L4 | 安全域、三条 permit + deny-all、会话回程、交换机 ACL 对照 |
| 12 | `l4-network-management` | L4 | 管理面/业务面分离、SNMP OID、161/162、计数与 Syslog 时间 |
| 13 | `l5-observability` | L5 | 镜像源/观察口/方向、副本路径、逐段计数与 TLS 可见性 |

“完整”是图文与教学指导一致，不是实机通过。13 门全部 `guide-only`；`l5-signature` 是完整且 `verified`，但不在上述 13 门“图即实验”口径内，因为它依赖 OpenSSL 隔离记录而非本矩阵的拓扑实验标准。

## 5. V0.5 已关闭与仍开放

### 5.1 已关闭

| 候选 | 关闭依据 | 对应课程 | 状态边界 |
| --- | --- | --- | --- |
| P0 IPv6/双栈与过渡 | 新增 `l3-ipv6-dual-stack`：4 节点、`2001:db8:10/12/20::/64`、IPv4/IPv6 独立回程、NDP/RA/SLAAC/DHCPv6 边界 | `l3-ipv6-dual-stack` | 本地只做 `::1` 回环冒烟，不是双路由 NDP 实验；仍 `guide-only` |
| P1 网络管理面、探针与告警 | 新增 `l4-network-management`：6 节点、管理 `203.0.113.0/24`、业务 `192.0.2.0/24`、SNMPv2c 占位 community、OID/MIB、161/162、Syslog | `l4-network-management` | SNMP 工具未安装，Trap/Syslog 只作可选进阶；仍 `guide-only` |
| STP 示意项（V0.4 遗留） | 升级 `l2-loop-stp`：STP/RSTP/MSTP 原理、RSTP 根桥 4096、VLAN10/99、替代端口接替、管理面对照；无 `stp disable` | `l2-loop-stp` | MSTP 未配置实例，只作理论；仍 `guide-only` |
| 观测/镜像示意项（V0.4 遗留） | 升级 `l5-observability`：业务/DMZ/观测三段、`G0/0/1 both → G0/0/23`、方向/丢副本/TLS 边界 | `l5-observability` | 未实机抓包，不声称全量捕获或解密 TLS；仍 `guide-only` |

### 5.2 仍开放

| 优先级 | 候选 | 27 份依据（聚合） | 建议层级 | 依赖实验平台 | 边界 |
| --- | --- | --- | --- | --- | --- |
| P0 | 5G/移动专网与接入认证 | 2 份专节 | L4 | EVE-NG/Linux（5G 核心仅 guide-only） | 20 项公共主题中唯一留空项；5G 核心与专网无法公开复现，只做接入、认证、地址与路由隔离教学 |
| P1 | 身份、RADIUS 与零信任 | 8 份涉及，5 份专节 | L5 | EVE-NG；Linux（FreeRADIUS） | 现课 `l5-zero-trust` 仍为示意，需补设备上下文、令牌受众与日志关联 |
| P1 | 跨域受控交换与灾备/RPO | 跨域 10 份、灾备 6 份（专节 6/3） | L5 | Linux 隔离；EVE-NG | 现课 `l5-data-continuity` 为示意，需回执、复制位点与数据新鲜度 |
| P1 | 虚拟化/云桌面与存储网络 | 虚拟化 13 份、存储 1 份（专节 6/1） | L5 | EVE-NG；Linux | 现课 `l5-cloud-desktop` 为示意；FC 只做路径识别 |
| P2 | 数据中心 EVPN/VXLAN | 0 份 | L4–L5 | eNSP/EVE-NG（支持 EVPN 的镜像） | 无本地依据，只作公开技术观察 |
| P2 | 园区无线 WLAN | 0 份 | L2–L3 | eNSP 无线模块；EVE-NG（WLC/AP 镜像） | 无 WLAN/AP/AC/SSID 专节 |
| P2 | 网络自动化与配置管理 | 0 份自动化实质 | L4–L5 | Linux（NETCONF/SNMP 模拟） | 有管理面/告警，但没有自动化编排专节 |
| P2 | IS-IS/BFD/FRR 与 MSTP 实例 | OSPF/BGP 8 份；IS-IS/BFD 未成课 | L3–L4 | eNSP；EVE-NG | V0.5 只在理论说明 BFD/FRR/MSTP，不宣称实测收敛 |
| P2 | SNMP Trap/Syslog 与镜像实机 | 管理面 5 份；镜像专节 5 | L4–L5 | Linux net-snmp/rsyslog；eNSP S5700 | V0.5 未安装 SNMP 工具，未做端口镜像实机；留待有环境时补记录 |

## 6. 覆盖结论与边界

- 20 项公共主题中 19 项已被课程覆盖，唯一留空是 `5g-private-network`（5G/移动专网）。这与 `src/content/index.ts` 的 `publicTopicCoverage` 一致。
- 18 门课程中 13 门达到“完整（V0.5/图即实验）”；完整课全部仍是教学指导，不是实机通过。
- V0.5 新增完整：IPv6/双栈、网络管理面/告警；升级完整：STP/RSTP/MSTP、观测/镜像。
- 仍有课程但仅示意：身份与零信任、虚拟化/云桌面、跨域交换、灾备/RPO、应用交付。
- 仍完全未覆盖：5G/移动专网、数据中心/EVPN/VXLAN、园区无线 WLAN、存储网络、网络自动化。
- 18 门课程不是 27 份解析的逐图映射；本矩阵不把“涉及份数”等同于课程数量，也不表示覆盖全部 HCIE-Datacom 技术或等同官方培训。
- 本文不修改 `docs/PROJECT-STATE.md`、`蓝图.md`、`AGENTS.md` 或 `docs/V0.5-PLAN.md`，不提交 git。统计与候选供下一阶段由项目负责人决定。
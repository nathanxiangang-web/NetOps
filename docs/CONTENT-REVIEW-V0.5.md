# NetOps V0.5 课程内容与拓扑校订记录

日期：2026-11-29  
范围：18 门课程、18 套合成拓扑、108 个图解步骤、36 个挑战、7 条学习路径、67 个 `topicId`、20 项公共主题。本文只记录公开合成教学内容，不包含原始解析稿、原图、真实网络结构、组织信息、可逆映射或真实地址。

V0.5 升级 `l2-loop-stp` 与 `l5-observability`，新增 `l3-ipv6-dual-stack` 与 `l4-network-management`，并完成 V0.4 登记的 P2 三项小修（HA 回程/同网段、WAN 故障高亮、Firewall 测试服务与新连接）。其余课程内容未改，`l4-mpls-vpn` 保持 V0.4 的实验前置补记，不新增步骤或挑战。

## 1. 图即实验的标准与 V0.5 边界

V0.5 沿用 V0.3 起的“图即实验”定义：同一门课内使用同一份合成案例，拓扑节点、设备短名与角色、接口、地址、通俗讲解、专业理论、完整配置、验证命令、故障注入与恢复步骤互相对得上。学习者看图即可在合法的 eNSP/EVE-NG/Linux 隔离环境中搭建同一案例，不需要再猜设备名或地址。

证据边界同样明确：

- 图是教学示意图，不运行协议、不发包、不执行 CLI、不读取真实设备回显。
- “完整（V0.5）”表示图文、地址规划、实验指导已按统一案例重整，**不等于实机验证**。
- 实验状态只按实际证据标注。V0.5 新增或升级的四门课程全部为 `guide-only`；全站仍为 17 门 `guide-only` + 1 门 `verified`，唯一 `verified` 是既有的 `l5-signature` OpenSSL 3.0.13 隔离记录。
- 本地 Linux 只完成 IPv6 环回的补充冒烟，不是 `l3-ipv6-dual-stack` 课程的双路由 NDP/静态路由实验，不能把该课记为 `verified`。
- 拓扑不模拟报文、不执行 CLI；全部地址来自 RFC 5737 文档 IPv4 地址与 RFC 3849 的 `2001:db8::/32` 文档前缀。

## 2. 四门课程统一表

| 课程 | 拓扑节点/地址 | 实验配置、验证与故障 | 图—配置一致性 | 实验状态 |
| --- | --- | --- | --- | --- |
| `l2-loop-stp`（升级） | `topo-l2-loop` 共 6 节点：`sw-a`、`sw-b`、`sw-c`、`pc-1`、`pc-2`、`mgmt`。业务 VLAN10：`pc-1 192.0.2.10/24`、`pc-2 192.0.2.20/24`，同广播域二层互通，无三层网关；管理 VLAN99：`sw-a 198.51.100.11/24`、`sw-b 198.51.100.12/24`、`sw-c 198.51.100.13/24`、`mgmt 198.51.100.100/24`。三条 Trunk 为 `sw-a G0/0/1↔sw-b G0/0/1`、`sw-b G0/0/2↔sw-c G0/0/1`、`sw-c G0/0/2↔sw-a G0/0/2`，均放行 VLAN10/99；三个接入口启用 `stp edged-port enable`。 | 三台交换机统一 `stp mode rstp`；`sw-a` 配置 `stp priority 4096` 稳定为根桥，`sw-b`/`sw-c` 保持 32768；全程不执行 `stp disable`，也不人为制造失控风暴。验证 `display stp root`、`display stp`、`display stp brief`、`display stp interface GigabitEthernet0/0/1`、`display mac-address vlan 10`。故障为 `shutdown` SW-A 的 G0/0/1，观察 SW-B 失去根端口后经 C 方向接替、B–C 链路原替代端口转为转发；恢复为 `undo shutdown` 并复核端口角色。另有管理面单独失效对照：`shutdown` SW-C 的 Vlanif 99，mgmt 到 `.13` 失败，到 `.11/.12` 与业务 VLAN10 仍通。 | 节点、端口、VLAN、管理地址与端口角色标注一致；图中标注 SW-C 侧为阻塞点，并写明若 SW-B 桥 MAC 更小则阻塞点落在 SW-B G0/0/2，两种都是正常选举结果，以设备输出为准。MSTP 只作进阶理论，未配置实例，不宣称实测。 | `guide-only`（eNSP；S5700 VRP） |
| `l3-ipv6-dual-stack`（新增） | `topo-l3-ipv6` 共 4 节点：`pc-a 192.0.2.10/24 + 2001:db8:10::10/64`、`r-a`（G0/0/0 `192.0.2.1/24 + 2001:db8:10::1/64`，G0/0/1 `203.0.113.1/30 + 2001:db8:12::1/64`）、`r-b`（G0/0/0 `203.0.113.2/30 + 2001:db8:12::2/64`，G0/0/1 `198.51.100.1/24 + 2001:db8:20::1/64`）、`srv-b 198.51.100.10/24 + 2001:db8:20::10/64`。IPv6 网段为 `2001:db8:10::/64`、`2001:db8:12::/64`、`2001:db8:20::/64`；IPv4 网段为 `192.0.2.0/24`、`203.0.113.0/30`、`198.51.100.0/24`。 | 每个接口同时启用 IPv4 与 IPv6，主机配置两套默认网关；IPv4 去/回程为 `198.51.100.0/24 via 203.0.113.2` 与 `192.0.2.0/24 via 203.0.113.1`，IPv6 去/回程为 `2001:db8:20::/64 via 2001:db8:12::2` 与 `2001:db8:10::/64 via 2001:db8:12::1`，两张路由表独立。验证 `display ipv6 interface`、`display ipv6 neighbors`、`display ipv6 routing-table`、`display ip routing-table`、`ping ipv6` 与 IPv4 对照。故障为在 R-B 删除 `2001:db8:10::/64` 回程，IPv4 仍通、IPv6 单向失败；恢复为加回该回程并复核接口、邻居、路由三类证据。NDP/NS/NA、RA/SLAAC 与 DHCPv6 只作机制与边界说明，最小实验使用静态地址与静态网关，不强制启用 RA。 | 4 节点、双栈地址、两套网关、两套静态回程与故障步骤一致；图只画 4 个节点，链路本地 `fe80::` 与 NDP 在节点备注、讲解与实验列表说明，不另设节点。 | `guide-only`（eNSP） |
| `l4-network-management`（新增） | `topo-l4-management` 共 6 节点：`mgmt-pc 203.0.113.10/24`、`collector 203.0.113.20/24`、`core-sw`（管理 VLAN99 `203.0.113.2/24`，业务 VLAN10 `192.0.2.1/24`，运行 SNMP agent）、`edge-r 203.0.113.1/24`、`user-pc 192.0.2.10/24`、`app-srv 192.0.2.20/24`。管理面 `203.0.113.0/24`，业务面 `192.0.2.0/24`，两套地址、接口与网桥分开。 | Linux 隔离实验：`snmpd` 监听 `udp:161`，只读占位 community `netops-lab-ro`，仅允许 collector `203.0.113.20/32` 查询；Trap/Inform 目的 `203.0.113.20:162`，Syslog 目的 `203.0.113.20:514`。验证 `snmpget` 的 `sysUpTime 1.3.6.1.2.1.1.3.0`、`snmpwalk` 的 `ifDescr 1.3.6.1.2.1.2.2.1.2`、`ifOperStatus 1.3.6.1.2.1.2.2.1.8`、`ifInOctets/ifOutOctets 1.3.6.1.2.1.2.2.1.10/16`，并按固定间隔两次采样计算差值。故障为错误 community `netops-lab-wrong` 与 `core-sw` 管理接口 `eth0 down`，此时 SNMP 失败而 `user-pc → app-srv` 业务仍通；恢复为改回正确 community、`eth0 up` 并双面复核。SNMPv3 认证加密、Inform 可靠性、自动化编排只作理论边界。 | 6 节点、管理/业务两套地址、UDP 161/162/514、OID 与故障步骤一致；Trap/Syslog 标为可选进阶，未实机，不写成已验证。 | `guide-only`（Linux 隔离） |
| `l5-observability`（升级） | `topo-l5-observability` 共 7 节点：`user-pc 192.0.2.10/24`、`sw-access 192.0.2.2/24`（G0/0/1 接用户、G0/0/24 上联 fw、G0/0/23 观察口）、`fw`（Trust `192.0.2.1/24`、DMZ `198.51.100.1/24`）、`app 198.51.100.10/24`、`mirror 203.0.113.10/24`、`collector 203.0.113.20/24`、`siem 203.0.113.30/24`。业务 `192.0.2.0/24`、DMZ `198.51.100.0/24`、观测 `203.0.113.0/24`。 | 业务路径 `user-pc → sw-access → fw → app`；观测路径为 `sw-access G0/0/1` 双向副本从观察口 `G0/0/23` 送 `mirror → collector → siem`。配置 `observe-port 1 interface GigabitEthernet0/0/23`，`interface GigabitEthernet0/0/1` 下 `port-mirroring to observe-port 1 both`。验证 `display observe-port 1`、`display port-mirroring`、`display interface G0/0/1`、`display interface G0/0/23`，并在 collector 用 `tcpdump` 按 `192.0.2.10 ↔ 198.51.100.10` 过滤。故障为把源口改到空闲 `G0/0/22`、把 `both` 改为仅 `inbound`、`shutdown G0/0/23`，三种情况下业务仍通而观测缺失；恢复为源口与 `both` 复原、`undo shutdown` 观察口，并用新连接复测。TLS 只可见 IP、端口、握手与包长等元数据，明确不声称镜像能解密。 | 7 节点、业务/DMZ/观测三段地址、镜像源 `G0/0/1 both → G0/0/23` 与故障步骤一致；图中 `mirror` 与 `collector` 不落在业务转发路径上，`obs-sw-mirror` 为镜像副本边、后续为逻辑观测边。 | `guide-only`（eNSP；Linux 观测主机） |

四门合计 24 个步骤，已逐一点击核对标题、焦点节点/连线、右栏讲解与实验页；四门均按 `guide-only` 展示，页面不写“已实机”。

### 2.1 旧 ID 与记录兼容

- `l2-loop-stp` 保留原 6 个 `stepId`：`l2-loop-stp-s1` 至 `l2-loop-stp-s6`；保留原 2 个 `challengeId`：`l2-loop-stp-c1`、`l2-loop-stp-c2`。
- `l5-observability` 保留原 6 个 `stepId`：`obs-step-path`、`obs-step-mirror`、`obs-step-collector`、`obs-step-direction`、`obs-step-loss`、`obs-step-boundary`；保留原 2 个 `challengeId`：`obs-choice-down`、`obs-open-three-breaks`。
- 新增 `l3-ipv6-dual-stack` 的 6 个 `stepId` 与 2 个挑战、`l4-network-management` 的 6 个 `stepId` 与 2 个挑战均为新 ID，不与旧课冲突。
- 课程、拓扑、步骤、挑战的既有 `localStorage` 键与画布 JSON schema 未改；旧阅读记录、旧画布与导入导出格式继续可读。V0.5 只新增课程与提高内容密度，不改存储版本。

### 2.2 MPLS 等未改课程

- `l4-mpls-vpn` 保持 V0.4 的实验前置补记（CE 各站点独立广播域、先核对接口与回程），步骤、挑战、拓扑与 `guide-only` 状态均未改。
- `l1-ping-path`、`l1-read-topology`、`l2-vlan-trunk`、`l3-static-return`、`l3-ospf-convergence`、`l3-bgp-basics`、`l4-wan-dual-uplink`、`l4-ha-security`、`l4-firewall-acl`、`l5-zero-trust`、`l5-cloud-desktop`、`l5-data-continuity`、`l5-signature` 的教学内容与实验状态未因 V0.5 改变；`l4-ha-security` 仅按 P2 同步路径边界图文，`l4-wan-dual-uplink` 仅按 P2 调整故障步高亮，`l4-firewall-acl` 仅按 P2 补测试服务准备与新连接判据。

## 3. V0.4 P2 三项小修

| 项目 | 修改前现象 | V0.5 修正 | 修改范围 | 状态 |
| --- | --- | --- | --- | --- |
| HA 回程与同网段对照 | 容易把 `ext-pc .3` 的回程写成必经 `upstream .6`；容易把 `adm .40 → app .20` 同网段 ping 当作 VIP 路径证据；容易认为同网段必经 `core-sw` | 明确 `ext-pc .3` 与 `fw-a .1`、`fw-b .2`、`upstream .6` 同处 `203.0.113.0/29` 外网 L2；`app → VIP → 当前 Master` 后，回程可由 Master 外口直接二层送达 `.3`，`upstream .6` 不必然在回程路径。去程首包交给 `.6`，若 `ext-pc` 接受 ICMP Redirect，后续可能改为直发当前 Master 外口。内网 `adm .40 → app .20` 由内网 S5700 在同一 VLAN10 内二层直接转发，`core-sw` 不必然在该同网段路径上。要求用 `ip route get`、ARP、接口计数与抓包记录实际下一跳，必要时改用独立外部测试段或关闭/忽略 ICMP Redirect。 | 修改 `l4-ha-security` 的 goals、`ha-step-vrrp`、`ha-step-boundary`、why、theory、proTheory、`lab.requirements`、`lab.addressing`、`lab.tasks`、`lab.verification` 及 `topo-l4-ha` 的 `ext-pc` 备注；保留 6 个 `stepId` 与 2 个 `challengeId`、9 节点结构与 `guide-only`。 | 已同步 |
| WAN 故障步高亮 | `wan-step-failure` 的高亮里混入 `isp-a`，故障观察对象与可达路径混淆 | 故障步 `focusNodeIds` 固定为 `['branch-r','isp-b','hq-r','app-srv']`，不再包含 `isp-a`；讲解明确主高亮指向 B 备路径，`isp-a` 是撤回对象、不表示可达。 | 只改 `l4-wan-dual-uplink` 的 `wan-step-failure` 高亮与讲解/证据文字；不改拓扑、不新增步骤、不改 `guide-only`。 | 已同步 |
| Firewall 测试服务与新连接 | 容易把服务未启动当成策略拒绝；策略变更后复用旧会话，误判 permit 已命中 | `lab.requirements` 明确先在 `web-dmz` 监听 TCP 80/443、`app-int` 监听 TCP 22 与对照服务，外部主机具备 `curl`/`ssh`；用 `ss -lntp` 或本地 `curl` 确认监听。`lab.tasks` 与 `lab.commands` 增加服务启动命令。`lab.verification` 明确策略变更后的验证必须新建连接（新源端口），旧会话可能命中旧会话表，不能作为新规则命中证据；设备支持时先清除或等待旧会话老化。 | 修改 `l4-firewall-acl` 的 `lab.requirements`、`lab.tasks`、`lab.commands`、`lab.verification`、`lab.expected`；不改三条 permit + deny-all 结构、6 节点拓扑与 `guide-only`。 | 已同步 |

三项 P2 均已落入课程数据，并由 `tests/operations.test.ts` 的回归用例锁定：HA 文本含“同网段对照”“回程可以直接二层送达 .3”“upstream .6 不必然出现在回程路径”“core-sw 不必然”，`topo-l4-ha` 的 `ext-pc` 备注含“回程可直接到 ext-pc .3”；WAN 故障步高亮为四项且不含 `isp-a`；Firewall requirements 含“测试服务准备”“策略变更后的验证必须新建连接”，verification 含“新连接判据”。

## 4. 13 门“图即实验”课程

V0.5 把“图即实验”从 9 门扩展到 13 门。新增的 4 门是 `l2-loop-stp`、`l3-ipv6-dual-stack`、`l4-network-management`、`l5-observability`。

| 序号 | 课程 | 变化 |
| --- | --- | --- |
| 1 | `l1-ping-path` | V0.3 起完整 |
| 2 | `l2-vlan-trunk` | V0.3 起完整 |
| 3 | `l2-loop-stp` | V0.5 由示意升级为完整（STP/RSTP 配置与故障，MSTP 理论） |
| 4 | `l3-static-return` | V0.3 起完整 |
| 5 | `l3-ospf-convergence` | V0.3 起完整 |
| 6 | `l3-ipv6-dual-stack` | V0.5 新增完整（双栈、NDP 边界、独立回程） |
| 7 | `l3-bgp-basics` | V0.4 起完整 |
| 8 | `l4-mpls-vpn` | V0.3 起完整 |
| 9 | `l4-wan-dual-uplink` | V0.4 起完整 |
| 10 | `l4-ha-security` | V0.4 起完整（V0.5 P2 同步路径边界） |
| 11 | `l4-firewall-acl` | V0.4 起完整（V0.5 P2 补测试服务与新连接） |
| 12 | `l4-network-management` | V0.5 新增完整（SNMP/OID/161/162/Syslog） |
| 13 | `l5-observability` | V0.5 由示意升级为完整（镜像源/观察口/方向/丢副本/TLS 边界） |

“完整”指图、设备、接口、地址、讲解、配置、验证、故障与恢复互相对得上，学习者可按图跟做；**不等于实机验证**。13 门全部仍是 `guide-only`，全站唯一 `verified` 仍是 `l5-signature`。

## 5. 本地 IPv6 冒烟与非 eNSP 边界

本地 Linux 补充记录见 [docs/lab-results/ipv6-loopback-2026-11-29.txt](lab-results/ipv6-loopback-2026-11-29.txt)，实际输出摘要：

```text
$ ip -6 addr show lo
1: lo: <LOOPBACK,UP,LOWER_UP> ... inet6 ::1/128 scope host

$ ping6 -c 3 ::1
3 packets transmitted, 3 received, 0% packet loss

$ python3 -m http.server 8765 --bind ::1
$ curl --noproxy "*" -g -sS ... "http://[::1]:8765/"
200

$ command -v snmpd snmpget snmpwalk
snmpd: not-installed
snmpget: not-installed
snmpwalk: not-installed
```

这段记录只证明本机 IPv6 协议栈、回环地址、IPv6 socket 与 HTTP 回环可用。它**不是** `l3-ipv6-dual-stack` 课程的双路由器 NDP/RA/静态回程实验，也不是 `l4-network-management` 的 SNMP 实机实验：

- 没有第二台路由器、没有 `2001:db8::/32` 双栈接口、没有 NS/NA、没有 RA/SLAAC、没有 IPv4/IPv6 独立回程。
- `snmpd`、`snmpget`、`snmpwalk` 均未安装，没有 UDP 161 轮询、UDP 162 Trap、Syslog 514 的实际执行。
- 没有运行 eNSP、EVE-NG 或任何设备镜像；`l2-loop-stp` 的 RSTP 故障与 `l5-observability` 的端口镜像也未在实机执行。
- 因此 V0.5 不新增 `verified`，两门新增课程与两门升级课程全部保持 `guide-only`。

## 6. 校验记录

本次校订后实际执行见 [DELIVERY-V0.5.md](DELIVERY-V0.5.md) 的“实际测试证据”。四门各 6 步共 24 步逐一点击；18/18 课程可访问；18 张课程卡；IPv6 挑战已提交（review 关联 2 步）；IPv6 → 挑战 → 复制为我的画布 → 新增节点 → 保存 → 重载后仍有 5 节点；1440/1280/390 无横向溢出；console error 0；浅色主题已截图。

本文不修改 `docs/PROJECT-STATE.md`、`蓝图.md`、`AGENTS.md`、`docs/V0.5-PLAN.md`，不提交 git。
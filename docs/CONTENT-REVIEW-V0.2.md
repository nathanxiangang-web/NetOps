# NetOps V0.2 课程内容校订记录

日期：2026-11-28  
范围：现有 13 门课程（ID、6 步/课、2 挑战/课、13 套拓扑不变），重点复核 Ping、OSPF、MPLS L3VPN，并逐门检查术语、先修、图文焦点与实验标注。

本文只记录公开合成教学内容，不包含原始解析稿、原图、真实网络结构、组织信息、可逆映射或真实地址。13 门课程未新增、未删除、未改变步骤数与挑战数；未修改拓扑结构、图标、`PROJECT-STATE`、蓝图或 `AGENTS`。

## 实验状态说明

- 12 门课程为 `guide-only`，未在 eNSP/EVE-NG 或对应平台实机执行，页面显示“文档指导，尚未实机”。
- 只有 `l5-signature` 为 `verified`：2026-11-28 在 Linux 隔离环境使用 OpenSSL 3.0.13 执行原文验签、篡改验签、错误公钥与有效期检查；未在 eNSP/EVE-NG 执行。
- 平台分布：eNSP 9 门、EVE-NG 2 门、Linux 隔离 2 门（`l5-data-continuity` 为 `guide-only`，`l5-signature` 为 `verified`）。

## 13 门课程校订表

| 课程 | 术语 | 先修 | 图文 | 实验标注 | 实际修正 | 剩余待核实 |
| --- | --- | --- | --- | --- | --- | --- |
| `l1-ping-path` | ARP/ICMP/FIB/MAC 通过 | 无先修，正确 | 6 步 focus 节点与连线均存在；保留两侧交换机示意 | eNSP `guide-only`，页面“文档指导，尚未实机” | 标题“AR 找的是网关”改为“ARP 找的是网关，不是远端主机”；第 4 步、theory、proTheory、summary 区分 FIB 最长前缀与控制面协议优先级/管理距离/度量/ECMP；MAC 表验证限定为 PC-A 与网关侧接口；回程删除后的验证语句改为“R-B 路由表不再出现 192.0.2.0/24” | 本轮已统一：`sw-core` 改为 198.51.100.2/24 管理地址，note 注明“管理地址，不作为服务区网关”，不再与 R-EDGE 服务侧网关重复；`srv-b` 与实验 PC-B 的命名差异保留，未改拓扑结构。 |
| `l1-read-topology` | 端点/广播域/路由域/安全域/镜像旁路通过 | 依赖 `l1-ping-path`，正确 | 6 步 focus 节点与连线均存在 | eNSP `guide-only` | 无代码修改 | 拓扑核心交换、城域互联地址与实验地址规划为两套示意，未逐一对齐。 |
| `l2-vlan-trunk` | VLAN/Trunk/PVID/允许列表/本征 VLAN 通过 | 依赖 `l1-ping-path`、`l1-read-topology`，正确 | 6 步 focus 节点与连线均存在 | eNSP `guide-only` | 无代码修改 | 拓扑语音终端使用 192.0.2.110/120，实验语音 VLAN 使用 198.51.100.0/24；办公与打印地址也与实验规划不同。 |
| `l2-loop-stp` | 广播风暴/根桥/根端口/阻塞端口/收敛通过 | 依赖 `l2-vlan-trunk`，正确 | 第 6 步 `focusEdgeIds` 为 `loop-mgmt`；已把 `focusNodeIds` 由 `sw-a` 改为 `sw-c`，与连线一致 | eNSP `guide-only` | 修正第 6 步管理面焦点节点 | 拓扑管理服务器为 192.0.2.30，实验管理网段为 198.51.100.0/24；命令块未配置交换机管理地址。 |
| `l3-static-return` | 默认网关/静态路由/回程/最长前缀通过 | 依赖 `l1-ping-path`、`l2-vlan-trunk`，正确 | 6 步 focus 节点与连线均存在 | eNSP `guide-only` | proTheory 区分 FIB 最长前缀与同前缀路由的安装/优选/ECMP；验证语句改为删除回程后 R-B 路由表不再出现源前缀 | 拓扑 PC-B 为 198.51.100.10/24，实验为 198.51.100.20/24。 |
| `l3-ospf-convergence` | Hello/LSA/LSDB/SPF/Full/收敛通过 | 依赖 `l3-static-return`，正确 | 6 步 focus 节点与连线均存在 | eNSP `guide-only` | 无代码修改 | 拓扑主地址为 192.0.2.1/198.51.100.1/203.0.113.1，实验使用 203.0.113.4/30 等互联段；图示不建模报文，未改拓扑。 |
| `l4-mpls-vpn` | CE/PE/P、VRF、RD、RT、VPNv4、MP-BGP、LDP 通过 | 依赖 `l3-ospf-convergence`，正确 | 6 步 focus 节点与连线均存在 | eNSP `guide-only` | 第 4 步标题与正文改为“本课 PE 间使用 VPNv4 地址族”；goals、theory、proTheory、summary 明确 MP-BGP 可承载 IPv4/IPv6/EVPN 等多地址族，本课只讨论 VPNv4；设备数由 5 台改为 7 台以匹配 7 个角色；PE/P 型号描述避免 CE/PE 角色混淆 | 本轮已统一：骨干接口改用 203.0.113.0/24 内地址（pe-1 .1、p-1 .2、p-2 .3、pe-2 .4），CE 侧地址保留，assumptions 同步为 RFC 5737；命令中 `peer 203.0.113.2` 对应的 PE-2 环回未在拓扑展开。 |
| `l4-ha-security` | VRRP、虚拟 MAC、会话同步、安全域、非对称路径通过 | 依赖 `l2-loop-stp`、`l3-static-return`，正确 | 6 步 focus 节点与连线均存在 | eNSP `guide-only`；状态化会话同步标注为理论或 EVE-NG 可选 | VRRP 命令的下行接口由 `Vlanif10` 改为 `GigabitEthernet0/0/0`，与 AR 路由器实验一致 | 拓扑内外地址与实验 192.0.2.0/24、VRRP 192.0.2.254 不一致；eNSP 的 AR 设备不能验证真实状态化防火墙会话同步，页面已注明该限制。 |
| `l5-zero-trust` | 认证/授权/审计、RADIUS、令牌、零信任策略通过 | 依赖 `l2-vlan-trunk`、`l4-ha-security`，正确 | 6 步 focus 节点与连线均存在 | EVE-NG `guide-only` | 无代码修改 | 拓扑 `idp` 198.51.100.10、`app` 203.0.113.10，实验 `idp` 203.0.113.10、`app` 198.51.100.20，角色地址不一致。 |
| `l5-cloud-desktop` | 接入面/控制面/会话面/数据面、VDI、TLS 通过 | 依赖 `l2-vlan-trunk`、`l4-ha-security`，正确 | 6 步 focus 节点与连线均存在 | EVE-NG `guide-only` | 无代码修改 | 拓扑负载均衡 198.51.100.10、控制器 198.51.100.5、存储 198.51.100.40，实验负载均衡 198.51.100.5、控制器 198.51.100.10、存储 203.0.113.40；命令中的 `vdi-01` 未在设备列表展开。 |
| `l5-observability` | 端口镜像、源/观察口、方向、SIEM、旁路边界通过 | 依赖 `l2-vlan-trunk`、`l3-static-return`，正确 | 6 步 focus 节点与连线均存在 | eNSP `guide-only` | 无代码修改 | 拓扑业务终端、服务器、采集器为 192.0.2.10、198.51.100.10、198.51.100.30，实验为 192.0.2.50、192.0.2.80、198.51.100.60。 |
| `l5-data-continuity` | 202 受理、暂存、落库、复制位点、摘要、RPO/RTO 通过 | 依赖 `l4-mpls-vpn`，正确 | 6 步 focus 节点与连线均存在 | Linux 隔离 `guide-only` | 无代码修改 | 设备列表只有两台 Linux 虚拟机，但命令使用 `psql` 与 `pg_last_xact_replay_timestamp()`；主备数据库实例的准备步骤未展开，未宣称实机验证。 |
| `l5-signature` | 摘要、签名、证书链、信任锚、RA/CA/HSM 通过 | 依赖 `l5-zero-trust`，正确 | 6 步 focus 节点与连线均存在 | Linux 隔离 `verified`，OpenSSL 3.0.13，2026-11-28；未在 eNSP/EVE-NG 执行 | 无代码修改 | 无新增待核实项；仅为 OpenSSL 隔离实验记录，不代表平台实机或 HCIE 覆盖。 |

## 测试与校验

- `npx vitest run tests/content.test.ts`：13 项通过；13 门课程、13 套拓扑、`guide-only` ≥ 12、`verified` ≥ 1、先修无环、焦点节点/连线、私有 IPv4、敏感词与来源 host 白名单校验均未削弱。
- `npm run typecheck`：通过。
- `npm run lint`：通过。
- `e2e/course.spec.ts` 中两处步骤标题断言已由“AR 找的是网关”同步为“ARP 找的是网关，不是远端主机”；`tests/content.test.ts` 未断言具体步骤标题，无需改动。

## 后续待核实

1. 拓扑是教学示意图，与各课程实验地址规划存在多套地址并存的情况；本版未修改拓扑结构，避免把示意地址误当成唯一配置基线。若后续要求“图即实验”，需另行统一拓扑与实验地址。
2. `l5-data-continuity` 的 PostgreSQL 主备命令依赖实际数据库实例，需在获得合法隔离环境后补充准备步骤或改为纯文件模拟。
3. 12 门 `guide-only` 课程仍未有 eNSP/EVE-NG 实机记录；`l5-signature` 之外的实验结论均来自公开标准、厂商文档与教学推演。
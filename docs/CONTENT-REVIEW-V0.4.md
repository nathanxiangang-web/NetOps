# NetOps V0.4 课程内容与拓扑校订记录

日期：2026-11-29  
范围：16 门课程、16 套合成拓扑、96 个步骤、32 个挑战。本文只记录公开合成教学内容，不包含原始解析稿、原图、真实网络结构、组织信息、可逆映射或真实地址。

V0.4 新增 `l3-bgp-basics`、`l4-wan-dual-uplink`、`l4-firewall-acl`，升级 `l4-ha-security`，并为 `l4-mpls-vpn` 补写实验前置条件。其余旧课保持原有内容；旧课中除 HA 升级外，12 门教学内容未改，MPLS 只补 requirements，不改步骤、挑战与实验状态。

## 1. 图即实验的标准与 V0.4 边界

V0.4 继续使用 V0.3 的“图即实验”定义：同一门课内使用同一份合成案例，拓扑节点、设备短名与角色、接口、地址、通俗讲解、专业理论、完整配置、验证命令、故障注入与恢复步骤互相对得上。学习者看图即可在合法的 eNSP/EVE-NG 隔离环境中搭建同一案例，不需要再猜设备名或地址。

证据边界同样明确：

- 图是教学示意图，不运行协议、不发包、不执行 CLI、不读取真实设备回显。
- “完整（V0.4）”表示图文、地址规划、实验指导已按统一案例重整，**不等于实机验证**。
- 实验状态只按实际证据标注。V0.4 未运行 eNSP/EVE-NG，未新增实机验证；15 门为 `guide-only`，1 门 `l5-signature` 为既有 OpenSSL 隔离环境 `verified`。
- 四门新增或升级课程全部 `guide-only`。页面显示“文档指导，尚未实机”，不把配置与故障写成已通过。
- 旧课仍保留“机制示意、实验地址以本实验列表为准”的说明，不把示意地址写成唯一配置基线。
- 拓扑不模拟报文、不执行 CLI；全部地址来自 RFC 5737 文档地址与必要的文档前缀。

## 2. 四门课程统一表

| 课程 | 拓扑节点/地址 | 实验配置、验证与故障 | 与图文一致性 | 实验状态 |
| --- | --- | --- | --- | --- |
| `l3-bgp-basics` | `topo-l3-bgp` 共 4 节点：`pc-a` `192.0.2.10/24`、`ent-r1`（G0/0/0 `192.0.2.1/24`、G0/0/1 `203.0.113.1/30`、LoopBack1 `203.0.113.100/32`、AS 65010）、`isp-r2`（G0/0/0 `203.0.113.2/30`、G0/0/1 `198.51.100.1/24`、AS 65020）、`srv-b` `198.51.100.10/24`；网段为 `192.0.2.0/24`、`198.51.100.0/24`、`203.0.113.0/30`。 | 两端建立直连 eBGP，`network` 引入本地前缀；`ent-r1` 用 `ip-prefix` 与 `route-policy` 出方向只放行 `192.0.2.0/24`，管理前缀 `203.0.113.100/32` 留在本地 BGP 表。验证 `display bgp peer`、`display bgp routing-table`、`display ip routing-table`、双向 ping 与 AS_PATH/NEXT_HOP。故障一删除 `network 192.0.2.0/24`；故障二 `shutdown` G0/0/0，直连前缀消失、`network` 失效，BGP 会话走 G0/0/1 预期仍 Established。 | 节点、接口、地址、AS 号、`network`、出方向策略与故障步骤一致；图只画 4 个节点，LoopBack1 在节点备注与地址表中说明，不另设节点。 | `guide-only`（eNSP） |
| `l4-wan-dual-uplink` | `topo-l4-wan` 共 6 节点：`branch-pc` `192.0.2.10/24`、`branch-r`（G0/0/0 `192.0.2.1/24`、G0/0/1 `203.0.113.1/30`、G0/0/2 `203.0.113.5/30`）、`isp-a`（`203.0.113.2/30`、`203.0.113.9/30`、AS 65100）、`isp-b`（`203.0.113.6/30`、`203.0.113.13/30`、AS 65200）、`hq-r`（G0/0/1 `203.0.113.10/30`、G0/0/2 `203.0.113.14/30`、G0/0/0 `198.51.100.1/24`、AS 65300）、`app-srv` `198.51.100.10/24`。 | 四个 AS 为分支 65010、ISP-A 65100、ISP-B 65200、总部 65300，共四条 eBGP。分支与总部各自 `network` 本地 LAN；两侧入方向 `route-policy` 分别对 ISP-A 设置 `local-preference 200`、对 ISP-B 设置 `100`。验证两侧 BGP 表、IP 路由表、AS_PATH、双向 ping。故障为 `shutdown` `branch-r` G0/0/1（主链路），确认分支去程与总部回程都切到 B；恢复后 A 重新成为 best。 | 六节点、四段 eBGP、四个 AS、两侧 200/100 与故障路径一致；图标注主链路与备链路，明确回程由总部侧独立控制。BFD/FRR 只在专业理论说明，不进入配置与验证。 | `guide-only`（eNSP） |
| `l4-ha-security` | `topo-l4-ha` 共 9 节点：`internet` `203.0.113.6/29`、`ext-pc` `203.0.113.3/29`、`fw-a`（外侧 `203.0.113.1/29`、内侧 `192.0.2.1/24`）、`fw-b`（外侧 `203.0.113.2/29`、内侧 `192.0.2.2/24`）、`vrrp-gw` `192.0.2.254/24`（逻辑虚拟网关，非独立设备）、`core-sw` `192.0.2.10/24`、`app-srv` `192.0.2.20/24`、`db-srv` `192.0.2.30/24`、`adm-pc` `192.0.2.40/24`。内外网各由一台 S5700 提供共享 L2，fw-a/fw-b 的内外口不与对端直连。 | VRRP vrid 10，虚拟 IP `192.0.2.254`，虚拟 MAC `00-00-5E-00-01-0A`，优先级 120/100，两台均 `preempt-mode timer delay 30`；`fw-a` 的 `track interface G0/0/1 reduced 30`，接口故障时优先级 120→90。验证 `display vrrp`、`display vrrp verbose`、ARP、默认路由与双向业务。跨网段正例 `ext-pc .3 → app-srv .20`，同网段对照 `adm-pc .40 → app-srv .20`（不经 VIP）。故障 A：`shutdown` fw-a 内口 G0/0/0 → fw-b Master → 同网段对照仍通、跨网段失败 → 手工删 upstream `via .1` 用 `.2` → 跨网段恢复 → `undo shutdown`、等 30 秒找 fw-a Master → 恢复 `via .1` → 双向验证；故障 B 在 A 完全恢复并确认 fw-a Master 后执行：`shutdown` 外口 G0/0/1 → track 120→90、fw-b Master → 跨网段失败 → 手工 `.2` → 恢复、等 30 秒找 fw-a、恢复 `.1`、双向验证。上游 `via 192.0.2.254` 为不可解析故障项，可执行基线为 `.1` 主、`.2 preference 70` 备，切换靠手工删/加。AR 无状态不等于 TCP 必断；状态化会话另测。 | 9 节点、VRRP vrid 10、.254、120/100、preempt 30、track reduced 30 与实验配置一致；VIP 相关边为 logical，内外网共享 S5700 L2；图把 VRRP 虚拟网关与同步边分开，明确“VRRP 网关 HA ≠ 会话同步”。原 6 个 stepId 与 2 个 challenge id 保留，进度兼容。 | `guide-only`（eNSP；EVE-NG 状态化会话为可选扩展） |
| `l4-firewall-acl` | `topo-l4-firewall` 共 6 节点：`office-pc` `192.0.2.10/24`、`office-sw` `192.0.2.2/24`、`fw-edge`（Trust `192.0.2.1/24`、DMZ `198.51.100.1/24`、Untrust `203.0.113.1/24`）、`web-dmz` `198.51.100.10/24`、`app-int` `192.0.2.20/24`、`internet` `203.0.113.10/24`。 | 三个安全域：Trust `192.0.2.0/24`、DMZ `198.51.100.0/24`、Untrust `203.0.113.0/24`。安全策略三条 permit 加置底 deny-all：Trust→DMZ 到 `198.51.100.10` 的 HTTP/HTTPS、Untrust→DMZ 到 `198.51.100.10` 的 HTTPS、Trust→Untrust 的 HTTP/HTTPS。验证规则命中、会话表与业务正反例。故障为 deny-all 前移、DMZ 默认网关错误导致回程失败；可选 S5700 ACL 3000 限制同域 PC→app 的 SSH。 | 6 节点、三个安全域、三条 permit、deny-all 与地址表一致；图明确同 Trust 域 PC→app 不经过防火墙，交换机 ACL 与 security-policy 分列，不混写语法。 | `guide-only`（EVE-NG / USG 镜像；S5700 ACL 可选） |

四门合计 24 个步骤，已逐一点击核对标题、焦点节点/连线、右栏讲解与实验页；四门实验状态全部按 `guide-only` 展示，页面不写“已实机”。

## 3. 四门关键差异与边界

### 3.1 BGP：route-policy 的前置是本地 RIB

`l3-bgp-basics` 的判断链是本地 RIB → 本地 BGP 表 → 出方向策略 → 对端 BGP 表 → 对端 IP 路由表 → 回程。`network` 只把本地 RIB 中已存在的精确前缀引入 BGP，接口 down 或直连消失时 `network` 不产生路由。`ip-prefix` 与 `route-policy` 只决定发送哪些前缀，不改变本地 BGP 表，也不改变本地选优。邻居 Established 只说明 TCP 179 与能力协商完成，不证明前缀已生成、已发送或已安装。

本课只做 eBGP。iBGP、路由反射、BFD、FRR 只在 `proTheory` 说明，不进入配置。weight 是厂商本地实现，local-preference 是标准属性且只在本地 AS 内传播；不把某一家实现写成全部 BGP 规则。

### 3.2 WAN：主备由策略决定，BFD/FRR 未配置

`l4-wan-dual-uplink` 有两条物理路径与四条 eBGP，但“两条链路都 Up”不等于自动冗余。分支去总部由 `branch-r` 对 HQ 路由的 local-preference 与选优决定，总部回分支由 `hq-r` 对分支路由的 local-preference 与选优决定；两侧独立配置。只配一侧会出现去程走 A、回程走 B 的非对称。

本课不配置 BFD 与 FRR，不写毫秒级收敛。BFD 需要两端支持并与路由联动，FRR 需要备路径预安装与平台能力；两者缩短故障发现与切换时间，不改变 BGP 选优与回程策略。真实运营商、专线与 SLA 均为逻辑示意。

### 3.3 HA：VRRP 网关与会话同步是两条机制

`l4-ha-security` 的 VRRP 只解决虚拟网关：Master 持有 `192.0.2.254` 与虚拟 MAC，优先级 120/100 决定归属，`preempt delay 30` 控制原主恢复后的抢回窗口，`track G0/0/1 reduced 30` 只在被跟踪接口状态变化时把优先级降到 90。track 只反映本设备接口物理/协议状态，不检测上游整机故障、路由黑洞或策略丢弃。

会话同步独立于 VRRP：状态化设备通过心跳/同步通道复制会话表、NAT 映射与应用状态，VRRP 报文不携带这些状态。eNSP 的 AR 不提供 HRP/状态化会话同步，本课在 eNSP 只验证网关切换；EVE-NG 合法安全设备镜像仅为可选扩展，不伪造 `hrp` 命令或会话表。

上游静态回程 `192.0.2.0/24 via 192.0.2.254` 需要下一跳可解析才会被 VRP 安装，本课把它标记为不可解析故障项，而不是成功基线。可执行基线使用 `via 203.0.113.1`（主）与 `via 203.0.113.2 preference 70`（备）。上游自动 HA 需要额外路由联动，不能声称由 VRRP 自动完成。

### 3.4 防火墙：security-policy 与交换机 ACL 分开

`l4-firewall-acl` 的防火墙规则是有状态的域间 `security-policy`：按源域、目的域、目的地址、服务与动作匹配，首条命中生效，默认拒绝。允许的首包建立会话，回程命中会话表，不需要写反向 permit。deny-all 必须置底，前移会让后面的 permit 永远不命中。

同 Trust 域的 `office-pc` 到 `app-int` 由 `office-sw` 二层转发，不经过 `fw-edge`，防火墙策略限制不了这段 SSH；要限制它必须在交换机上配置 `acl number 3000` 并应用 `traffic-filter`。交换机 ACL 是无状态逐包过滤，与防火墙 security-policy 的语法、作用点与状态能力不同，两套配置不互相套用。防火墙命令与命中字段受镜像版本影响，以实际设备支持为准。

### 3.5 V0.4 P1 定向修正（2026-11-29）

审查问题：HA 拓扑只有 8 节点，缺外部测试端与跨网段判据；同网段 ping 容易被误当成 VIP 路径证据；故障 A（内口）与故障 B（外口 track）容易混做；上游静态回程与 VRRP 网关的职责边界不清；把纯 AR 上旧连接中断直接归因于“VRRP 未同步 TCP”。

本次修正：

- **拓扑**：`topo-l4-ha` 增至 9 节点，新增 `ext-pc 203.0.113.3/29`；`vrrp-gw 192.0.2.254/24` 明确为逻辑虚拟网关；VIP 相关边为 logical；内外网各由一台 S5700 提供共享 L2；fw-b 的 `preempt delay` 明确为 30。
- **判据**：跨网段正例 `ext-pc .3 → app-srv .20`，同网段对照 `adm-pc .40 → app-srv .20`（不经 VIP，只能作对照）。
- **故障顺序**：故障 A（内口 G0/0/0 shutdown）完全恢复并确认 fw-a Master 后，才做故障 B（外口 G0/0/1 shutdown，track 120→90）；上游回程手工删 `via .1` 用 `.2`，恢复后加回 `.1`，每次双向验证。
- **会话边界**：AR 无状态转发不等于 TCP 必断；旧连接是否存活看旧连接路径、当前 Master、上游回程、策略与会话表；挑战已改为“旧连接路径/当前 Master/上游回程/策略/会话表 + 新连接”，状态化防火墙另测。
- **验证**：Vitest 8 个文件、103 个用例；Chromium E2E 11/11；公共边界扫描 210 个文件、5 类均 0 项；截图仍为 20，HA 四张已重拍。HA 仍为 `guide-only`，未实机；P1 修正待本次补充提交，最终 head/CI 以 PR #4 页面为准。

## 4. MPLS 前置条件补记

V0.4 只在 `l4-mpls-vpn` 的 `lab.requirements` 增加既有实验前置条件，不改原有 6 个步骤、2 个挑战、地址与实验状态：

- CE-A、CE-B、CE-C 各站点 LAN 必须分别接独立终端或交换机，不能把多个站点混接在同一广播域。
- 先确认各 LAN 接口物理/协议 Up、直连网段与源地址正确、回程存在，再执行 Ping。
- 若改用 LoopBack 等价验证，必须保持地址、配置与图一致。
- 该项是 V0.3 交付后补明的实验搭建前提，不改变 `l4-mpls-vpn` 的 `guide-only` 状态，也不新增实机验证。

## 5. 旧课未改与全站状态

- 原 13 门课程中，`l4-ha-security` 为 V0.4 升级；`l4-mpls-vpn` 仅补实验前置条件；其余 11 门教学内容、步骤、挑战、拓扑与实验状态未改。按“除 HA 外”的旧课口径，12 门未改课程内容。
- 新增 3 门课程与 3 套拓扑；全站由 13 门/13 套/78 步/26 挑战/5 路径/49 topicId/16 公共主题，变为 16 门/16 套/96 步/32 挑战/6 路径/57 topicId/18 公共主题。
- 九门达到 V0.3 起的“图即实验”标准：原五门 Ping、VLAN/Trunk、静态路由、OSPF、MPLS L3VPN，加 BGP、WAN 双出口、HA、防火墙/ACL。九门均为教学指导，不是实机验证。
- 实验状态：15 门 `guide-only` + 1 门 `verified`。唯一 `verified` 仍是 `l5-signature` 的 OpenSSL 3.0.13 隔离记录（2026-11-28），V0.4 未新增实机验证。
- 未运行 eNSP，未运行 EVE-NG，未做 5 人真实试学，未覆盖 Firefox/WebKit。

## 6. 校验记录

本次校订后实际执行：

```text
npm run check:boundary
[PASS] 公共边界检查通过：已扫描 210 个文件（来源：git+filesystem）
       敏感词 0 项 / 私有IP 0 项 / SVG 0 项 / 凭据 0 项 / 路径 0 项

npm run test -- --reporter=dot
Test Files  8 passed (8)
     Tests  103 passed (103)
```

Playwright Chromium E2E 11/11 通过；四门各 6 步共 24 步逐一点击；16/16 课程可访问；console error 0。本文不修改 `docs/PROJECT-STATE.md`、`蓝图.md`、`AGENTS.md`、`docs/V0.4-PLAN.md`，本次不提交 git；P1 修正待本次补充提交，最终 head/CI 以 PR #4 页面为准。
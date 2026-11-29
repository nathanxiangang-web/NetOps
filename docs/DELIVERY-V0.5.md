# NetOps V0.5 交付报告

- 交付版本：V0.5 基础协议补齐与网络运维观测版（`package.json` version `0.5.0`）
- 日期：2026-11-29
- 基线 `main`：`7c4df0f`（V0.4 合并业务 commit `7a30b9c`）
- 功能分支：`feat/netops-v0.5-operations-labs`
- 业务 head：`9143d3c`（feat: deliver NetOps V0.5 operations labs）
- 文档回填提交：`591bfe7`（docs: record V0.5 PR and CI evidence，无代码变更）
- PR：[#5](https://github.com/nathanxiangang-web/NetOps/pull/5)（Ready，未合并）
- CI：业务 head [run 46263576347](https://github.com/nathanxiangang-web/NetOps/actions/runs/46263576347)、文档提交 [run 46263750102](https://github.com/nathanxiangang-web/NetOps/actions/runs/46263750102)，两次 quality / test / browser / safety / netops-gate 均 success
- 合并状态：未合并 `main`

## 1. 目标与完成范围

V0.5 不重写前端架构，不新增协议模拟器、后端、账号或生产监控平台。它沿用既有 Vue 3/TypeScript/Vite 静态站、统一画布、19 个蓝色图标与本地保存，在 V0.4 企业网络主线之后补齐 IPv6/双栈、STP/RSTP/MSTP、SNMP/管理面与旁路观测，并把“图即实验”标准从 9 门扩展到 13 门。

**A. 两门新课（已完成，guide-only）**

- `l3-ipv6-dual-stack`：IPv6 寻址与双栈互联，4 节点、`2001:db8:10/12/20::/64`，IPv4 与 IPv6 各自地址、邻居、路由与回程，NDP/RA/SLAAC/DHCPv6 作边界说明，故障为删除 IPv6 回程后 IPv4 仍通。
- `l4-network-management`：SNMP、管理面与告警，6 节点、管理 `203.0.113.0/24`、业务 `192.0.2.0/24`，SNMPv2c 占位 community、OID/MIB、UDP 161/162、Syslog，故障为错误 community 与管理链路断开而业务仍通。

**B. 两门升级（已完成，guide-only）**

- `l2-loop-stp`：STP/RSTP/MSTP 二层可靠性，保留原 6 个 `stepId` 与 2 个挑战 ID；RSTP 根桥 `stp priority 4096`、VLAN10/99、替代端口接替、无 `stp disable`、MSTP 只作理论。
- `l5-observability`：流量观测与端口镜像，保留原 6 个 `stepId` 与 2 个挑战 ID；业务 `192.0.2.0/24`、DMZ `198.51.100.0/24`、观测 `203.0.113.0/24`，镜像源 `G0/0/1 both → G0/0/23`，TLS 不宣称解密。

**C. V0.4 登记 P2 三项小修（已完成）**

- HA：外网共享 `/29` 时 `app → VIP → 当前 Master` 的回程可直接到 `ext-pc .3`，`upstream .6` 不必然在回程；内网 `adm/app` 同处 S5700 二层，`core-sw` 不必然在路径上；补充 ICMP Redirect、独立外部测试段与源端实际下一跳要求。
- WAN：`wan-step-failure` 高亮 B 备路径，`isp-a` 作为故障观察与撤回对象，不再混入可达高亮。
- Firewall：requirements/tasks/commands/verification 明确 HTTP/HTTPS/SSH 测试服务准备，以及策略变更后必须用新连接验证。

**D. 路径与兼容（已完成）**

- 新增 `path-operations`：`l2-loop-stp` → `l4-network-management` → `l5-observability`。
- `path-routing` 增加 `l3-ipv6-dual-stack`，形成静态路由 → OSPF → IPv6 双栈。
- 旧课程入口、旧 `stepId`、旧挑战 ID、阅读记录、个人画布与本地存储格式保持可读；未改存储版本。

**E. 明确不做**

- 未新增协议/流量模拟器、真实 SSH/CLI、后端或云同步。
- 未扩大 CI 矩阵，未新增 eNSP/EVE-NG 实机验证，未新增 `verified`。
- 未更换 19 个图标，未改图标来源记录。
- 未改 `docs/PROJECT-STATE.md`、`蓝图.md`、`AGENTS.md`、`docs/V0.5-PLAN.md`。

## 2. V0.4 → V0.5 前后对照（实测）

| 维度 | V0.4 | V0.5 |
| --- | --- | --- |
| 课程数 | 16 | 18 |
| 合成拓扑 | 16 | 18 |
| 图解步骤 | 96 | 108 |
| 挑战 | 32 | 36 |
| 学习路径 | 6 | 7 |
| `topicId` 去重数 | 57 | 67 |
| 公共主题 | 18（16 覆盖） | 20（19 覆盖，5G 留空） |
| 层级分布 | L1 2 / L2 2 / L3 3 / L4 4 / L5 5 | L1 2 / L2 2 / L3 4 / L4 5 / L5 5 |
| 实验状态 | 15 `guide-only` + 1 `verified` | 17 `guide-only` + 1 `verified` |
| 图即实验课程 | 9 | 13 |
| 图标 | 19 | 19（未换） |

新增课程为 `l3-ipv6-dual-stack`、`l4-network-management`；升级课程为 `l2-loop-stp`、`l5-observability`；其余 14 门未改教学内容与实验状态（`l4-ha-security`、`l4-wan-dual-uplink`、`l4-firewall-acl` 仅按 P2 同步路径/高亮/测试服务文字）。

## 3. 四门变化与 13 门标准

### 3.1 四门关键事实

| 课程 | 拓扑 | 关键配置/验证/故障 | 状态 |
| --- | --- | --- | --- |
| `l2-loop-stp` | `topo-l2-loop`（6 节点） | 3 台 S5700 三角形，业务 VLAN10 `192.0.2.0/24`（PC1 `.10`、PC2 `.20`）、管理 VLAN99 `198.51.100.0/24`（`.11/.12/.13`，mgmt `.100`）；`stp mode rstp`，SW-A `stp priority 4096`，SW-B/SW-C 32768；接入口 `stp edged-port enable`；不执行 `stp disable`。验证 `display stp root/brief`、`display stp interface`、`display mac-address vlan 10`。故障为 `shutdown` SW-A G0/0/1，观察替代端口接替与业务短时丢包；恢复 `undo shutdown`。另有 `shutdown` SW-C Vlanif99 的管理面对照。MSTP 只作理论 | `guide-only`（eNSP） |
| `l3-ipv6-dual-stack` | `topo-l3-ipv6`（4 节点） | `pc-a 192.0.2.10/24 + 2001:db8:10::10/64`、`r-a` 双栈、`r-b` 双栈、`srv-b 198.51.100.10/24 + 2001:db8:20::10/64`；IPv6 网段 `2001:db8:10/12/20::/64`，IPv4 网段 `192.0.2.0/24`、`203.0.113.0/30`、`198.51.100.0/24`；IPv4/IPv6 两套静态回程。验证 `display ipv6 interface/neighbors/routing-table`、`display ip routing-table`、`ping ipv6`。故障为删除 R-B 的 `2001:db8:10::/64` IPv6 回程，IPv4 仍通而 IPv6 失败；恢复后复核接口、邻居、路由与双栈 ping | `guide-only`（eNSP） |
| `l4-network-management` | `topo-l4-management`（6 节点） | 管理 `203.0.113.0/24`：mgmt-pc `.10`、collector `.20`、core-sw `.2`、edge-r `.1`；业务 `192.0.2.0/24`：core-sw `.1`、user-pc `.10`、app-srv `.20`。`snmpd` 监听 `udp:161`，只读占位 community `netops-lab-ro` 仅允许 collector `.20/32`；Trap/Inform `udp:162`、Syslog `udp:514`。验证 `sysUpTime 1.3.6.1.2.1.1.3.0`、`ifDescr/ifOperStatus/ifInOctets/ifOutOctets`、固定间隔计数差值。故障为错误 community 与管理接口 `eth0 down`，SNMP 失败而业务 ping 仍通；恢复后双面复核 | `guide-only`（Linux 隔离） |
| `l5-observability` | `topo-l5-observability`（7 节点） | 业务 `192.0.2.0/24`：user-pc `.10`、sw-access `.2`、fw Trust `.1`；DMZ `198.51.100.0/24`：fw `.1`、app `.10`；观测 `203.0.113.0/24`：mirror `.10`、collector `.20`、siem `.30`。`observe-port 1 interface GigabitEthernet0/0/23`，`G0/0/1` 下 `port-mirroring to observe-port 1 both`。验证 `display observe-port 1`、`display port-mirroring`、两端接口计数、collector `tcpdump`。故障为错源口 `G0/0/22`、仅 `inbound`、`shutdown G0/0/23`，业务均仍通而观测缺失；恢复源口/`both`/`undo shutdown`。TLS 只可见元数据，不解密 | `guide-only`（eNSP + Linux 观测主机） |

四门合计 24 个步骤，已逐一点击核对标题、焦点节点/连线、右栏讲解与实验页；四门均按 `guide-only` 展示。

### 3.2 13 门“图即实验”标准

13 门为：`l1-ping-path`、`l2-vlan-trunk`、`l2-loop-stp`、`l3-static-return`、`l3-ospf-convergence`、`l3-ipv6-dual-stack`、`l3-bgp-basics`、`l4-mpls-vpn`、`l4-wan-dual-uplink`、`l4-ha-security`、`l4-firewall-acl`、`l4-network-management`、`l5-observability`。

这里的“完整”指同一案例的图、设备、接口、地址、讲解、配置、验证、故障与恢复互相对得上，学习者可按图跟做；**不等于实机验证**。13 门全部为 `guide-only`。

### 3.3 旧 ID/记录兼容与未改课程

- `l2-loop-stp` 保留原 6 个 `stepId`（`l2-loop-stp-s1` 至 `s6`）与 2 个挑战 ID（`l2-loop-stp-c1/c2`）。
- `l5-observability` 保留原 6 个 `stepId`（`obs-step-path`、`obs-step-mirror`、`obs-step-collector`、`obs-step-direction`、`obs-step-loss`、`obs-step-boundary`）与 2 个挑战 ID（`obs-choice-down`、`obs-open-three-breaks`）。
- 课程、拓扑、步骤、挑战、画布 JSON 与 `localStorage` 的既有结构未变；旧阅读记录与旧画布继续可读。
- `l4-mpls-vpn` 保持 V0.4 的前置补记，不改步骤、挑战、拓扑与状态；其余未列课程未改教学内容。

### 3.4 V0.4 P2 三项同步（2026-11-29）

见 [docs/CONTENT-REVIEW-V0.5.md](CONTENT-REVIEW-V0.5.md) 第 3 节。三项均已落入课程数据，并由 `tests/operations.test.ts` 回归用例锁定。

## 4. 实际测试证据

本次交付在工作区实际执行：

```text
npm run check:boundary
[PASS] 公共边界检查通过：已扫描 239 个文件（来源：git+filesystem）
       敏感词 0 项 / 私有IP 0 项 / SVG 0 项 / 凭据 0 项 / 路径 0 项

npm run test -- --reporter=dot

 Test Files  9 passed (9)
      Tests  117 passed (117)
```

其他已验证事实：

- `npm run verify` 通过（lint、typecheck、test、build 全绿）。
- Chromium E2E 12/12 通过（Playwright 1.65.1）；仅覆盖 Chromium。
- 18/18 课程可访问，课程目录显示 18 张课程卡片。
- 四门新/升级课程各 6 步，共 24 步逐一点击核对。
- IPv6 挑战已提交（review 关联 2 步）。
- 完整路径实测：IPv6 课程 → 挑战 → 复制为我的画布 → 新增节点 → 保存 → 重新加载，5 个节点仍在。
- 视口 1440×900、1280×800、390×844 均无横向溢出。
- console error 0。
- 浅色主题已截图（`ipv6-light-1440.png`）。
- 本地预览当前返回 HTTP 200（`http://127.0.0.1:8080/`）。
- 本地 Linux IPv6 冒烟：`ping6 -c 3 ::1` 3/3 通；Python HTTP 绑定 `::1:8765` 后 `curl` 返回 200；`snmpd/snmpget/snmpwalk` 未安装。该记录不是 eNSP 双路由 NDP 或 SNMP 实机，不把课程记为 `verified`。
- 边界扫描以最后一次实际运行为准，结果回填在本文第 4 节的命令输出中。

未执行项：未运行 eNSP，未运行 EVE-NG，未安装 SNMP 工具，未做端口镜像实机，未做 Firefox/WebKit，未做 5 人真实试学。以上均不写成已通过。

## 5. 截图清单（22 张）

目录：`docs/v0.5/after/`。仅列实际存在文件。

```text
home-1440.png
catalog-1440.png
operations-path-1440.png
stp-step-1440.png
stp-lab-1440.png
stp-1280.png
stp-390.png
ipv6-step-1440.png
ipv6-lab-1440.png
ipv6-challenge-1440.png
ipv6-canvas-1440.png
ipv6-light-1440.png
ipv6-1280.png
ipv6-390.png
mgmt-step-1440.png
mgmt-lab-1440.png
mgmt-1280.png
mgmt-390.png
obs-step-1440.png
obs-lab-1440.png
obs-1280.png
obs-390.png
```

典型链接：[首页 1440](v0.5/after/home-1440.png)、[课程目录 1440](v0.5/after/catalog-1440.png)、[运维观测路径 1440](v0.5/after/operations-path-1440.png)、[STP 步骤 1440](v0.5/after/stp-step-1440.png)、[STP 实验 1440](v0.5/after/stp-lab-1440.png)、[IPv6 步骤 1440](v0.5/after/ipv6-step-1440.png)、[IPv6 实验 1440](v0.5/after/ipv6-lab-1440.png)、[IPv6 挑战 1440](v0.5/after/ipv6-challenge-1440.png)、[IPv6 复制画布 1440](v0.5/after/ipv6-canvas-1440.png)、[IPv6 浅色主题 1440](v0.5/after/ipv6-light-1440.png)、[管理面步骤 1440](v0.5/after/mgmt-step-1440.png)、[管理面实验 1440](v0.5/after/mgmt-lab-1440.png)、[观测步骤 1440](v0.5/after/obs-step-1440.png)、[观测实验 1440](v0.5/after/obs-lab-1440.png)。

## 6. 实验状态与实机边界

| 课程 | 实验平台 | 状态 | 说明 |
| --- | --- | --- | --- |
| `l2-loop-stp` | eNSP（S5700） | `guide-only` | 图与 RSTP 配置可按图跟做；未实机；MSTP 未配置 |
| `l3-ipv6-dual-stack` | eNSP | `guide-only` | 图与双栈配置可按图跟做；本地仅 `::1` 回环冒烟，未做双路由 NDP/RA 实验 |
| `l4-network-management` | Linux 隔离（net-snmp/rsyslog） | `guide-only` | 图与 SNMP 配置可按图跟做；本机未安装 `snmpd/snmpget/snmpwalk`，未实机 |
| `l5-observability` | eNSP（S5700）+ Linux 观测主机 | `guide-only` | 图与镜像配置可按图跟做；未实机抓包；不声称全量捕获或解密 TLS |

全站合计：17 门 `guide-only` + 1 门 `verified`。唯一 `verified` 为 `l5-signature` 的 OpenSSL 3.0.13 隔离环境记录（2026-11-28），不是 V0.5 新增，也不代表 eNSP/EVE-NG 平台实机或 HCIE 覆盖。

## 7. 已知缺口

1. **四门新/升级课程均为 `guide-only`**：STP、IPv6、SNMP/管理面、观测/镜像的配置、验证与故障都是文档指导，页面显示“尚未实机”。
2. **SNMP/Trap/Syslog 未实机**：本机未安装 net-snmp 工具，`l4-network-management` 的 UDP 161 轮询、UDP 162 Trap/Inform、UDP 514 Syslog 均未执行。
3. **STP/镜像未实机**：`l2-loop-stp` 的 RSTP 断链接替与 `l5-observability` 的端口镜像未在 eNSP S5700 上跑过；MSTP 只作理论，不宣称实例结果。
4. **IPv6 仅本地回环冒烟**：`ping6 ::1` 与 `http://[::1]:8765` 只证明本机 IPv6 协议栈与 socket，不是双路由 NDP/RA/SLAAC、不是 IPv4/IPv6 独立回程实验。
5. **5G 未覆盖**：20 项公共主题中 `5g-private-network` 留空，V0.5 未新增 5G/移动专网课程。
6. **旧示意课仍在**：身份与零信任、虚拟化/云桌面、跨域交换、灾备/RPO、应用交付仍为示意，未在 V0.5 全部精品化。
7. **E2E 仅 Chromium**：未覆盖 Firefox/WebKit；未做 5 人真实试学，无学习效果数据。
8. **18 ≠ 27**：18 门课程不是 27 份解析的逐图映射；知识矩阵是聚合覆盖，不声称 HCIE 全覆盖。
9. **P2 只同步文字与判据**：HA 的上游回程仍是手工 `.1/.2` 切换，不是自动路由联动；Firewall 命令受镜像版本影响。
10. **V0.5 未合并 `main`**：head `9143d3c`、PR #5 与 CI run 46263576347 已生成；合并由项目负责人/架构师决定，本文不代替合并动作。

## 8. 回退

1. 关闭本地 preview 进程（8080 由本地 `vite preview` 提供）。
2. 切回 `main` 基线：`git switch main`（`7c4df0f`）。
3. 重新安装与构建：`npm ci && npm run build`。
4. 回退前先在画布列表“导出 JSON”备份 `localStorage` 画布；回退或清除站点数据会删除本机画布与阅读记录。
5. 无数据库、后端或服务端迁移；回退只影响前端静态资源。

## 9. 验收路径（运维路径 3 门 + 四门实验页）

1. 打开 `/#/`，确认首页、L1–L5 阶梯与“运维观测：可靠二层、管理面与旁路证据”路径入口。
2. 进入 `/#/courses`，确认 18 张课程卡片与 7 条学习路径；用 `?level=L3` 检查 IPv6 课程，用 `?level=L4` 检查管理面课程。
3. 按 `path-operations` 顺序进入 `l2-loop-stp` → `l4-network-management` → `l5-observability`，逐课切换 6 步，观察高亮节点、链路与右栏讲解。
4. 在 `l2-loop-stp` 外部实验页确认三台 S5700、VLAN10/99、`stp mode rstp`、根桥 4096、`display stp brief`、断 SW-A G0/0/1 的替代端口接替、`undo shutdown` 恢复；确认没有 `stp disable`，MSTP 只在理论。
5. 在 `l3-ipv6-dual-stack` 外部实验页确认 4 节点、双栈地址、`2001:db8:10/12/20::/64`、两套静态回程、`display ipv6 neighbors`、删除 IPv6 回程后 IPv4 仍通的对照；再进“挑战”确认第一题为选择题、第二题为开放题并关联 1–2 步。
6. 在 `l4-network-management` 外部实验页确认管理/业务两套地址、`snmpd`、`netops-lab-ro` 占位 community、`sysUpTime/ifOperStatus/ifInOctets/ifOutOctets`、UDP 161/162/514、错误 community 与管理链路断开的故障与恢复。
7. 在 `l5-observability` 外部实验页确认 7 节点、业务/DMZ/观测三段地址、`observe-port 1 interface GigabitEthernet0/0/23`、`port-mirroring to observe-port 1 both`、错源口/仅 inbound/关闭观察口三种故障、TLS 不解密边界。
8. 在 IPv6 课程点击“复制为我的画布”，新增节点、移动、连线、写备注，保存后重新打开，确认原有节点与新增节点共 5 个仍在；切 390×844 复查移动端无横向溢出。
9. 在 1440×900、1280×800、390×844 下检查无横向溢出，浅色主题可切换（`ipv6-light-1440.png`）。

## 10. 可复核链接

| 项目 | 链接/位置 |
| --- | --- |
| 本地预览 | [http://127.0.0.1:8080/](http://127.0.0.1:8080/)（当前 HTTP 200；需本地 `npm run preview -- --port 8080 --strictPort` 启动，非公网部署） |
| head | [`9143d3c`](https://github.com/nathanxiangang-web/NetOps/commit/9143d3c) |
| PR | [#5](https://github.com/nathanxiangang-web/NetOps/pull/5) |
| CI | [run 46263576347](https://github.com/nathanxiangang-web/NetOps/actions/runs/46263576347)：5 项全部 success |
| 分支 | `feat/netops-v0.5-operations-labs`（未合并） |
| 截图目录 | [docs/v0.5/after/](v0.5/after/) 22 张 |
| 内容校订 | [docs/CONTENT-REVIEW-V0.5.md](CONTENT-REVIEW-V0.5.md)：四门统一表、P2 三项、13 门标准与兼容 |
| 知识矩阵 | [docs/KNOWLEDGE-MATRIX-V0.5.md](KNOWLEDGE-MATRIX-V0.5.md)：20 主题、V0.5 关闭项与仍开放候选 |
| IPv6 冒烟记录 | [docs/lab-results/ipv6-loopback-2026-11-29.txt](lab-results/ipv6-loopback-2026-11-29.txt)：本地回环，不是课程实机 |
| 既有签名记录 | [docs/lab-results/signature-openssl-3.0.13.txt](lab-results/signature-openssl-3.0.13.txt)：唯一 `verified` 实验 |
| 内容地图 | [docs/CONTENT-MAP.md](CONTENT-MAP.md)：18 门课程、7 条路径、20 项公共主题 |

V0.5 分支当前未合并 `main`；PR #5 的业务 head 为 `9143d3c`，文档回填提交为 `591bfe7`，两次 CI 均五项 success，以 PR 页面最新 checks 为准。
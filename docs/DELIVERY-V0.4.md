# NetOps V0.4 交付报告

- 交付版本：V0.4 企业网络实战课程扩充版（`package.json` version `0.4.0`）
- 日期：2026-11-29
- 基线 `main`：`39a54d2`（V0.3 合并 commit `d2de7c4`）
- 功能分支：`feat/netops-v0.4-enterprise-labs`
- 功能 head：`a1aeed2`（功能基线）
- P1 补充提交：待本次补充提交后生成；提交后最新 head/CI 以 PR #4 页面为准，不记录未发生的新 SHA/CI
- PR 链接：[#4](https://github.com/nathanxiangang-web/NetOps/pull/4)（OPEN、非 Draft、MERGEABLE）
- CI：[PR CI run 46221744236](https://github.com/nathanxiangang-web/NetOps/actions/runs/46221744236)（功能基线历史 CI）
- 合并状态：未合并 `main`

## 1. 目标与完成范围

V0.4 不重写前端架构，不新增协议模拟器或后端，在既有 Vue 3/TypeScript/Vite 静态站、统一画布、蓝色图标与本地保存之上扩充企业网络实战课程。目标是打通 L3–L4 的企业选路、双出口、高可用与边界防护主线，并把“图即实验”标准从五门扩展到九门。

**A. 三门新课（已完成，guide-only）**

- `l3-bgp-basics`：BGP 基础与路由策略，AS 65010/65020，单条 eBGP，`network` 依赖本地 RIB，`ip-prefix` + `route-policy` 出方向只放行业务前缀。
- `l4-wan-dual-uplink`：企业双出口与广域选路，四 AS 65010/65100/65200/65300，四条 eBGP，分支与总部各自 local-preference 200/100，主链路 shutdown 与回程切换。
- `l4-firewall-acl`：防火墙、安全域与 ACL，Trust/DMZ/Untrust 三域，三条 permit + 置底 deny-all，回程故障与同域交换机 ACL 对照。

**B. 一门升级（已完成，guide-only）**

- `l4-ha-security`：保留原 6 个 stepId 与 2 个 challenge id，升级 VRRP vrid 10、虚拟 IP `192.0.2.254`、优先级 120/100、preempt delay 30、track G0/0/1 reduced 30；把 VRRP 网关高可用与会话同步分开，把上游静态回程 `.254` 不可解析标为故障项，基线使用 `.1/.2`。

**C. 路径与兼容（已完成）**

- 新增 `path-enterprise`：`l3-static-return` → `l3-ospf-convergence` → `l3-bgp-basics` → `l4-wan-dual-uplink` → `l4-ha-security` → `l4-firewall-acl`。
- 目录、搜索、进度、挑战、复制为个人画布与本地保存沿用现有实现；旧课程入口与旧数据保持可读。
- 三套新拓扑均为逐图手工坐标：`topo-l3-bgp` 4 节点、`topo-l4-wan` 6 节点、`topo-l4-firewall` 6 节点。

**D. 明确不做**

- 未新增网络协议/流量模拟器、真实 SSH/CLI、后端/账号/云同步。
- 未扩大 CI 矩阵，未新增 eNSP/EVE-NG 实机验证。
- 未更换 19 个图标，未改图标来源记录。
- 未改 `docs/PROJECT-STATE.md`、`蓝图.md`、`AGENTS.md`、`docs/V0.4-PLAN.md`。

## 2. V0.3 → V0.4 前后对照（实测）

| 维度 | V0.3 | V0.4 |
| --- | --- | --- |
| 课程数 | 13 | 16 |
| 合成拓扑 | 13 | 16 |
| 图解步骤 | 78 | 96 |
| 挑战 | 26 | 32 |
| 学习路径 | 5 | 6 |
| `topicId` 去重数 | 49 | 57 |
| 公共主题 | 16 | 18 |
| 层级分布 | L1 2 / L2 2 / L3 2 / L4 2 / L5 5 | L1 2 / L2 2 / L3 3 / L4 4 / L5 5 |
| 实验状态 | 12 `guide-only` + 1 `verified` | 15 `guide-only` + 1 `verified` |
| 图即实验课程 | 5 | 9 |
| 图标 | 19 | 19（未换） |

新增课程为 `l3-bgp-basics`、`l4-wan-dual-uplink`、`l4-firewall-acl`；`l4-ha-security` 升级；`l4-mpls-vpn` 补实验前置条件。其余 12 门旧课内容未改。

## 3. 四门变化与九门标准

### 3.1 四门课程关键事实

| 课程 | 拓扑 | 关键配置/验证/故障 | 状态 |
| --- | --- | --- | --- |
| `l3-bgp-basics` | `topo-l3-bgp`（4 节点） | AS 65010/65020；`192.0.2.0/24`、`198.51.100.0/24`、`203.0.113.0/30`；管理 Loopback1 `203.0.113.100/32`；出方向 route-policy 只放行 `192.0.2.0/24`；故障为删除 `network` 与 `shutdown` G0/0/0 | `guide-only` |
| `l4-wan-dual-uplink` | `topo-l4-wan`（6 节点） | 四 AS 65010/65100/65200/65300；四条 eBGP；分支与总部 local-preference 200/100；故障 `shutdown` 主链路；BFD/FRR 仅理论 | `guide-only` |
| `l4-ha-security` | `topo-l4-ha`（9 节点） | 新增外部测试主机 `ext-pc 203.0.113.3/29`；`vrrp-gw 192.0.2.254/24` 为逻辑虚拟网关，fw-a/fw-b 到 VIP 及 VIP 到 core-sw 为 logical 边；内外网各由一台 S5700 提供共享 L2。VRRP vrid 10、优先级 120/100、两台均 preempt delay 30、fw-a track G0/0/1 reduced 30。跨网段 `ext .3 → app .20`，同网段 `adm .40 → app .20` 为不经 VIP 的对照。故障 A 内口 G0/0/0 shutdown → fw-b Master → 同网段对照仍通、跨网段失败 → 手工删 upstream `via .1` 用 `.2` → 跨网段恢复 → undo shutdown、等 30 秒回 fw-a → 恢复 `.1` → 双向验证；故障 B 在 A 完全恢复并确认 fw-a Master 后，外口 G0/0/1 shutdown → track 120→90、fw-b Master → 跨网段失败 → 手工 `.2` → 恢复同 A 流程。AR 无状态不等于 TCP 必断，状态化会话另测 | `guide-only` |
| `l4-firewall-acl` | `topo-l4-firewall`（6 节点） | Trust `192.0.2.0/24`、DMZ `198.51.100.0/24`、Untrust `203.0.113.0/24`；三条 permit + deny-all；可选 S5700 ACL 3000；同域 PC→app 用交换机 ACL | `guide-only` |

### 3.2 九门“图即实验”标准

九门为：`l1-ping-path`、`l2-vlan-trunk`、`l3-static-return`、`l3-ospf-convergence`、`l4-mpls-vpn`、`l3-bgp-basics`、`l4-wan-dual-uplink`、`l4-ha-security`、`l4-firewall-acl`。

这里的“完整”指同一案例的图、设备、接口、地址、讲解、配置、验证、故障与恢复互相对得上，学习者可按图跟做；**不等于实机验证**。九门中的四门 V0.4 课程全部仍是 `guide-only`。

### 3.3 MPLS 前置补记

`l4-mpls-vpn` 只在实验前置条件中补明：CE-A/B/C 各站点 LAN 必须分别接独立终端或交换机，不能混接同一广播域；先确认接口物理/协议 Up、直连与源地址正确、回程存在，再 Ping；LoopBack 等价方式必须保持地址、配置与图一致。该补记不改原有 6 步、2 挑战、拓扑与 `guide-only` 状态。

### 3.4 V0.4 P1 定向修正（2026-11-29）

审查发现 HA 课存在五类问题：拓扑只有 8 节点且缺外部测试端，跨网段判据不完整；同网段 ping 容易被误当成 VIP 路径证据；故障 A（内口）与故障 B（外口 track）容易混做；上游静态回程与 VRRP 网关的职责边界不清；把纯 AR 上旧连接中断直接归因于“VRRP 未同步 TCP”。

本次修正：

- **拓扑与角色**：`topo-l4-ha` 由 8 节点增至 9 节点，新增 `ext-pc 203.0.113.3/29`；`vrrp-gw 192.0.2.254/24` 明确为逻辑虚拟网关，不是可连接设备；fw-a/fw-b 到 VIP、VIP 到 core-sw 的边均为 logical；内外网各由一台 S5700 提供共享二层，fw-a/fw-b 的内口与外口不是设备间直连；fw-b 的 `preempt delay` 明确为 30。
- **两条业务判据**：跨网段正例为 `ext-pc 203.0.113.3 → app-srv 192.0.2.20`，经过上游回程、当前 Master 与 VIP；同网段对照为 `adm-pc 192.0.2.40 → app-srv 192.0.2.20`，由 core-sw 与内网 S5700 二层转发，不经过 VIP。
- **故障 A/B 分离**：故障 A 只 shutdown fw-a 内口 G0/0/0，fw-b 接管；同网段对照仍通、跨网段失败；手工删 upstream `via .1` 使用 `.2` 后跨网段恢复；undo shutdown 后等 30 秒确认 fw-a 回到 Master，再恢复 `via .1`，双向验证。故障 B 必须在 A 完全恢复并确认 fw-a 为 Master 后执行：shutdown 外口 G0/0/1，track 把优先级 120→90，fw-b 接管；跨网段失败后同样手工 `.2`，恢复、等 30 秒、恢复 `.1`、双向验证。
- **上游回程边界**：静态回程 `via .1/.2` 不随 VRRP 自动切换，本实验只做手工删/加；不把 `via 192.0.2.254` 写成成功基线，不声称自动路由联动。
- **会话边界**：AR 为无状态转发，旧 TCP 是否存活取决于旧连接路径、当前 Master、上游回程、策略与会话表，不能把断连一概归因于“VRRP 未同步”；挑战已改为“旧连接路径/当前 Master/上游回程/策略/会话表 + 新连接”，状态化防火墙另测。

修正后实测：Vitest 8 个文件、103 个用例通过；Chromium E2E 11/11；公共边界扫描 210 个文件、5 类均为 0 项；截图总数仍为 20，HA 四张已按 9 节点与跨网段路径重拍。HA 课程仍为 `guide-only`，未运行 eNSP/EVE-NG 实机验证。P1 修正尚未提交，最终 head/CI 以 PR #4 页面为准。

## 4. 实际测试证据

本次交付在工作区实际执行：

```text
npm run check:boundary
[PASS] 公共边界检查通过：已扫描 210 个文件（来源：git+filesystem）
       敏感词 0 项 / 私有IP 0 项 / SVG 0 项 / 凭据 0 项 / 路径 0 项

npm run test -- --reporter=dot

 Test Files  8 passed (8)
      Tests  103 passed (103)
```

其他已验证事实：

- Chromium E2E 11/11 通过（Playwright 1.65.1）；仅覆盖 Chromium。
- PR CI：quality、test、browser、safety、netops-gate 五道门禁全部 success（run [46221744236](https://github.com/nathanxiangang-web/NetOps/actions/runs/46221744236)）。
- 16/16 课程可访问；四门新/升级课程各 6 步，共 24 步逐一点击核对。
- 完整路径实测：BGP 课程 → 外部实验 → 挑战 → 复制为我的画布 → 新增节点 → 保存 → 重新加载，5 个节点仍在。
- console error 0。
- 视口 1440×900、1280×800、390×844 均无横向溢出。
- 节点宽度：BGP 1280 为 112.39px；Firewall 1280 为 115.6px；WAN 390 为 117.6px。
- 浅色主题已截图（`bgp-light-1440`）。
- 本地预览当前返回 HTTP 200（`http://127.0.0.1:8080/`）。
- 边界扫描以最后一次实际运行为准：扫描 210 个文件（来源 `git+filesystem`），敏感词、私有 IP、SVG、凭据、禁止路径 5 类均为 0 项。
- HA 四张截图（`ha-step-1440`、`ha-lab-1440`、`ha-1280`、`ha-mobile-390`）已按 9 节点与跨网段路径重拍；截图总数仍为 20。

未执行项：未运行 eNSP，未运行 EVE-NG，未新增实机验证，未做 Firefox/WebKit，未做 5 人真实试学。以上均不写成已通过。

## 5. 截图清单（20 张）

目录：`docs/v0.4/after/`。仅列实际存在文件。

```text
home-1440.png
catalog-1440.png
enterprise-path-1440.png
bgp-step-1440.png
bgp-lab-1440.png
bgp-challenge-1440.png
bgp-canvas-1440.png
bgp-light-1440.png
bgp-1280.png
wan-step-1440.png
wan-lab-1440.png
wan-1280.png
wan-mobile-390.png
ha-step-1440.png
ha-lab-1440.png
ha-1280.png
ha-mobile-390.png
firewall-step-1440.png
firewall-lab-1440.png
firewall-1280.png
```

典型链接：[首页 1440](v0.4/after/home-1440.png)、[课程目录 1440](v0.4/after/catalog-1440.png)、[企业路径 1440](v0.4/after/enterprise-path-1440.png)、[BGP 步骤 1440](v0.4/after/bgp-step-1440.png)、[BGP 实验 1440](v0.4/after/bgp-lab-1440.png)、[BGP 挑战 1440](v0.4/after/bgp-challenge-1440.png)、[BGP 复制画布 1440](v0.4/after/bgp-canvas-1440.png)、[BGP 浅色主题 1440](v0.4/after/bgp-light-1440.png)、[WAN 移动 390](v0.4/after/wan-mobile-390.png)、[HA 步骤 1440](v0.4/after/ha-step-1440.png)、[HA 实验 1440](v0.4/after/ha-lab-1440.png)、[HA 1280](v0.4/after/ha-1280.png)、[HA 移动 390](v0.4/after/ha-mobile-390.png)、[Firewall 步骤 1440](v0.4/after/firewall-step-1440.png)、[Firewall 实验 1440](v0.4/after/firewall-lab-1440.png)。HA 四张已按 9 节点、`ext-pc 203.0.113.3` 与跨网段/同网段对照路径重拍。

## 6. 实验状态与实机边界

| 课程 | 实验平台 | 状态 | 说明 |
| --- | --- | --- | --- |
| `l3-bgp-basics` | eNSP | `guide-only` | 图与配置可按图跟做；未实机 |
| `l4-wan-dual-uplink` | eNSP | `guide-only` | 图与配置可按图跟做；未实机；BFD/FRR 未配置 |
| `l4-ha-security` | eNSP | `guide-only` | eNSP AR 验证无状态转发与 VRRP 网关切换；跨网段/同网段对照、A/B 故障分步、手工 upstream `.1/.2`；状态化会话另测；未实机 |
| `l4-firewall-acl` | EVE-NG（USG） | `guide-only` | 需要合法 USG 镜像；S5700 ACL 可选；未实机 |

全站合计：15 门 `guide-only` + 1 门 `verified`。唯一 `verified` 为 `l5-signature` 的 OpenSSL 3.0.13 隔离环境记录（2026-11-28），不是 V0.4 新增，也不代表 eNSP/EVE-NG 平台实机或 HCIE 覆盖。V0.4 未运行 eNSP/EVE-NG，未新增实机验证，未做真实试学。

## 7. 已知缺口

1. **四门课程均为 `guide-only`**：BGP、WAN、HA、Firewall 的配置、验证与故障均是文档指导，页面显示“尚未实机”。
2. **WAN 未配置 BFD/FRR**：只在专业理论说明前置条件与适用边界，不写毫秒级收敛，不声称生产 SLA。
3. **HA 上游回程为手工切换，自动路由联动未配置**：VRRP 只保护虚拟网关；故障时手工删 `via .1` 用 `.2`、恢复后加回 `.1`，不声称 VRRP 自动完成上游 HA；会话同步独立于 VRRP；AR 无状态，状态化会话需另测。
4. **Firewall 命令受镜像版本影响**：`display security-policy`、会话表字段与 `rule move` 等命令以合法镜像版本支持为准；无镜像时只做边界说明。
5. **旧 8 门仍有示意差异**：`l1-read-topology`、`l2-loop-stp`、`l5-zero-trust`、`l5-cloud-desktop`、`l5-observability`、`l5-data-continuity`、`l5-signature` 及未完全对齐的旧课仍保留“机制示意、实验地址以列表为准”的说明；V0.4 未把它们全部精品化。
6. **E2E 仅 Chromium**：未覆盖 Firefox/WebKit。
7. **16 ≠ 27**：16 门课程不是 27 份解析的逐图映射；知识矩阵是聚合覆盖，不声称 HCIE 全覆盖。
8. **无真实试学**：未做 5 人试学，无学习效果或留存数据。
9. **图标许可文本未随附**：19 个图标与 `iconId` 未更换，V0.4 不因普通教学图标许可文本返工；授权状态按 [ASSETS.md](ASSETS.md) 记录。
10. **V0.4 未合并 `main`**：[PR #4](https://github.com/nathanxiangang-web/NetOps/pull/4) 已创建，状态 OPEN、非 Draft、MERGEABLE，尚未合并；本次 P1 补充提交后最新 head 与 checks 以 PR #4 页面为准。

## 8. 回退

1. 关闭本地 preview 进程（8080 由本地 `vite preview` 提供）。
2. 切回 `main` 基线：`git switch main`（`39a54d2`）。
3. 重新安装与构建：`npm ci && npm run build`。
4. 回退前先在画布列表“导出 JSON”备份 `localStorage` 画布；回退或清除站点数据会删除本机画布与阅读记录。
5. 无数据库、后端或服务端迁移；回退只影响前端静态资源。

## 9. 验收路径（企业路径 6 门 + 四门实验页）

1. 打开 `/#/`，确认首页、L1–L5 阶梯与“企业实战：选路、双出口与边界”路径入口。
2. 进入 `/#/courses`，确认 16 张课程卡片与 6 条学习路径；用 `?level=L4` 筛出 WAN、HA、Firewall。
3. 按 `path-enterprise` 顺序进入 `l3-static-return` → `l3-ospf-convergence` → `l3-bgp-basics` → `l4-wan-dual-uplink` → `l4-ha-security` → `l4-firewall-acl`，逐课切换 6 步，观察高亮节点、链路与右栏讲解。
4. 在 `l3-bgp-basics` 打开“外部实验”，确认 AS 65010、route-policy、`display bgp peer`、双故障与恢复；再打开“挑战”，确认第一题为选择题、第二题为开放题并各关联 1–2 步。
5. 在 `l4-wan-dual-uplink` 外部实验页确认四 AS、四条 eBGP、两侧 local-preference 200/100 与主链路 shutdown；确认 BFD/FRR 只出现在理论说明。
6. 在 `l4-ha-security` 外部实验页确认 9 节点、`ext-pc 203.0.113.3/29`、`vrrp-gw` 逻辑虚拟网关、内外网共享 S5700 L2、vrid 10、`.254`、120/100、preempt 30、track reduced 30。先做故障 A：shutdown fw-a 内口 G0/0/0，确认同网段 `adm .40 → app .20` 仍通、跨网段 `ext .3 → app .20` 失败，手工删 upstream `via .1` 用 `.2` 恢复，undo shutdown 等 30 秒确认 fw-a Master 后恢复 `via .1`；再做故障 B：A 完全恢复并确认 fw-a Master 后 shutdown 外口 G0/0/1，track 120→90，跨网段失败后手工 `.2`，恢复、等 30 秒找 fw-a、恢复 `.1`、双向验证；确认 AR 无状态与状态化会话分开说明。
7. 在 `l4-firewall-acl` 外部实验页确认三安全域、三条 permit + deny-all、回程故障与 S5700 ACL 3000；确认同域 PC→app 用交换机 ACL。
8. 在任一新课点击“复制为我的画布”，新增节点、移动、连线、写备注，保存后重新打开，确认原有节点与新增节点都在；切 390×844 复查移动端无横向溢出。
9. 在 1440×900、1280×800、390×844 下检查无横向溢出，浅色主题可切换。

## 10. 可复核链接

| 项目 | 链接/位置 |
| --- | --- |
| 本地预览 | [http://127.0.0.1:8080/](http://127.0.0.1:8080/)（当前 HTTP 200；需本地 `npm run preview -- --port 8080 --strictPort` 启动，非公网部署） |
| PR | [PR #4](https://github.com/nathanxiangang-web/NetOps/pull/4)（OPEN、非 Draft、MERGEABLE，未合并） |
| CI | [PR CI run 46221744236](https://github.com/nathanxiangang-web/NetOps/actions/runs/46221744236)（功能基线历史 CI，quality、test、browser、safety、netops-gate 全 success；P1 补充提交后最新 head/CI 以 PR #4 页面为准） |
| 截图目录 | [docs/v0.4/after/](v0.4/after/) 20 张 |
| 内容校订 | [docs/CONTENT-REVIEW-V0.4.md](CONTENT-REVIEW-V0.4.md)：四门统一表、关键差异与边界、MPLS 补记 |
| 知识矩阵 | [docs/KNOWLEDGE-MATRIX-V0.4.md](KNOWLEDGE-MATRIX-V0.4.md)：27 份聚合、20 主题、V0.4 关闭项与仍开放项 |
| 实验记录 | [docs/lab-results/signature-openssl-3.0.13.txt](lab-results/signature-openssl-3.0.13.txt)：既有数字签名实验真实记录 |
| 内容地图 | [docs/CONTENT-MAP.md](CONTENT-MAP.md)：16 门课程、6 条路径、18 项公共主题 |

V0.4 分支当前未合并 `main`；上表 PR #4 与 run 46221744236 为功能基线真实记录；本次 P1 补充提交后最新 head 与 checks 以 PR #4 页面为准，不记录未发生的新 SHA/CI。
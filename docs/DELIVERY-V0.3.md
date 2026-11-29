# NetOps V0.3 交付报告

- 交付版本：V0.3 专业拓扑与可跟做实验版（`package.json` version `0.3.0`）
- 日期：2026-11-29
- 基线 `main`：`e01ff74`（V0.2 合并 commit `ef7d419`）
- 功能分支：`feat/netops-v0.3-topology-labs`
- 功能基线 head：`fc6c61a`（功能提交）与 `be770ed`（docs 回填），历史保留
- P1 修正：已追加到 PR #3；修正提交的 head 以 PR 页面为准，本报告不预写新 SHA
- PR 链接：[#3](https://github.com/nathanxiangang-web/NetOps/pull/3)（OPEN、非 Draft、MERGEABLE）
- 历史 CI run：[46166158765](https://github.com/nathanxiangang-web/NetOps/actions/runs/46166158765)（功能基线 `fc6c61a`/`be770ed`，quality/test/browser/safety/netops-gate 全 success）
- 最新 CI：P1 修正提交 appended 后，以 [PR #3](https://github.com/nathanxiangang-web/NetOps/pull/3) 最新 checks 为准；本报告不预写新 run 或 success
- 合并状态：未合并 `main`

## 1. 目标与完成范围

V0.3 不扩充课程数量，重点把 13 套拓扑从“能看”推进到“专业可读、可跟做”，并把 Ping、VLAN/Trunk、静态路由与回程、OSPF、MPLS L3VPN 五门重整为统一案例。课程总数、`courseId`、`topologyId`、步骤数、挑战数、图标数均保持不变。

**A. 拓扑专业化（已完成）**

- 13 套拓扑逐图手工布局，不再按节点数组顺序分列；每套都有明确区域和链路语义。
- 13 套“节点 + 区域”合并包围盒全部 `≤720×580`；节点基准卡片 `144×150`，任意两节点间隔至少 8px。
- 修复缩放方向；主画布工具栏为 0；全屏工具与底部步骤按钮不重叠。
- 水平短边标签隐藏，完整接口/网段写入 `edge.note`，点击边查看；垂直/长边保留短标签。

**B. 五门精品课（已完成）**

- Ping、VLAN/Trunk、静态路由、OSPF、MPLS 统一“图—设备—接口—IP—理论—配置—验证—故障”。
- 五门共 30 个步骤逐一点击核对；每门都有完整基础配置、验证命令、一个故障注入与恢复。
- 五门地址与实验地址一致，详见 [CONTENT-REVIEW-V0.3.md](CONTENT-REVIEW-V0.3.md)。

**C. 学习与编辑体验（已完成）**

- 进度区分 `visitedStepIds`：到末步但未浏览全部步骤只显示 `reached-end`，不显示完成卡。
- 26 个挑战全部关联 1–2 个有效步骤，不再一律回看六步。
- 移动端支持平移与“聚焦本步”；全屏看图保留步骤切换、缩放与 Esc 关闭回焦。
- 路由离开保存、编辑/连线/撤销/重做、本地 JSON 备份维持既有行为。

**D. 知识矩阵（已完成）**

- 27 份本地解析聚合为 20 个一级主题：18 个有本地依据，2 个无本地依据。
- 形成 12 个下一轮候选：P0 4 个、P1 5 个、P2 3 个。
- 矩阵只用于后续扩课，不承诺新增课程，不发布原始资料、文件名、真实结构或可逆映射。详见 [KNOWLEDGE-MATRIX-V0.3.md](KNOWLEDGE-MATRIX-V0.3.md)。

**明确不做**：新增课程、网络协议/流量模拟器、后端/账号/云同步、扩大 CI 矩阵、新增 eNSP/EVE-NG 实机验证、更换 19 个图标。

## 2. V0.2 → V0.3 前后对照（实测）

| 维度 | V0.2 | V0.3 |
| --- | --- | --- |
| 拓扑布局 | 按节点数组顺序分列，默认不突出区域 | 13 套逐图手工坐标，显式区域与链路语义 |
| 区域 | 区域弱化或不显示 | 每套至少 1 个区域；五门重点课 ≥2 个区域；区域包裹节点 |
| 包围盒 | 未约束 | 13 套全部 `≤720×580`：Ping 700×460、VLAN 700×580、Static 700×180、OSPF 700×520、MPLS 660×560，其余 660–690 宽 / 370–570 高 |
| 边标签 | 可能重叠、遮挡节点 | 近水平短边隐藏短标签，完整接口/网段在 `edge.note`；垂直/长边保留 |
| 缩放方向 | 缩小/放大绑定反向 | 修正为“+”放大、“−”缩小；1440 Ping 节点宽 140→168→140px 可复现 |
| 全屏看图 | 工具与底部步骤可能重叠 | 全屏 zoom 115%，`toolbar/footer` 实测不重叠，Esc 关闭并归还焦点 |
| 桌面节点宽 | 1440 Ping 191.76px（V0.2） | 1440 Ping 140px；1280 Ping/OSPF/Static 115.6px、MPLS 111.75px、VLAN 107.9px |
| 移动节点宽 | 390 Ping 143.75px，无聚焦 | 390 Ping 161px、MPLS 117.6px；支持平移与“聚焦本步” |
| 主画布工具栏 | 重复工具栏 | 课程主画布工具栏为 0 |
| 挑战回看 | 全六步列表 | 26 个挑战各关联 1–2 步；单步 5 个、双步 21 个 |
| 完成判定 | `read` 即完成 | `visitedStepIds` 覆盖全部步骤才完成；只到末步为 `reached-end`，不显示完成卡 |

完整对照截图见 `docs/v0.3/before/`、`docs/v0.3/after/`、`docs/v0.3/after/all/`；典型链接见第 6 节。

### V0.3 P1 修正（2026-11-29）

本轮只修正 MPLS L3VPN 课程（拓扑、地址/实验、教学步骤、挑战）与相关测试、交付文档；未改 UI、其他四门精品课与技术架构。

- P-1 接 PE-1 G0/0/1（对 P-1），PE-1 G0/0/0 保留给 CE-A；LDP 故障只注入 PE-1 G0/0/1，不动 CE-A 接入。
- CE-B LAN 统一为 `198.51.100.0/25`（CE-B `198.51.100.10/25`）；CE-C 增加 Loopback0 `198.51.100.200/32`，作为 VPN-B 专用且与 `/25` 不重叠的探测前缀。
- 正例改为明确源地址 `ping -a 192.0.2.10 198.51.100.10`；反例 `ping -a 192.0.2.10 198.51.100.200` 只作辅助，不再用 CE-A ping `192.0.2.20` 证明隔离。
- 隔离证据落到 PE-2 双 VRF 的 `192.0.2.0/24` 来源、下一跳，以及 VPNv4 RD/RT `65000:1` 与 `65000:2` 的差异。
- RT 误导入演示：给 VPN-A 追加 import RT `65000:2` 即可导入，无需本地 VPN-B VRF；`198.51.100.200/32` 通常安装，`192.0.2.0/24` 可能因本地静态更优而不安装；移除 RT 后 `.200/32` 从 PE-1 VPN-A RIB 消失；不承诺端到端 ping。
- MPLS 第二挑战由 choice 恢复为 open（`mpls-open-rt-misimport`），删除 options，保持每课 2 挑战；`reviewStepIds` 仍为 1–2 步。
- 明确未改 UI 与其他四门课；实验仍 `guide-only`，未新增 eNSP/EVE-NG 实机验证。

## 3. 变更清单

### A. 拓扑与画布

- `src/content/topologies.ts`：13 套拓扑逐图重排坐标，补全区域、节点备注、边备注与地址语义。
- `src/features/canvas/NetworkCanvas.vue`：修正缩放绑定；边标签按方向显隐；全屏工具布局与步骤条分离。
- `src/components/NetworkNode.vue`：节点卡片信息层级调整，课程模式节点宽度按视口收缩。
- `src/domain/courseLayout.ts` 删除；课程拓扑不再走通用网格重排。

### B. 五门精品课

- `src/content/courses/foundation.ts`：Ping、VLAN/Trunk、静态路由、OSPF 统一设备、接口、地址、配置、验证与故障。
- `src/content/courses/advanced.ts`：MPLS L3VPN 统一 CE/PE/P 角色、Loopback、点到点 `/30`、VRF/RD/RT 与 VPNv4 配置。
- 其余 8 门逐门加“本课拓扑用于机制示意；实验地址以本实验列表为准，二者不要求逐节点相同”。

### C. 学习体验

- `src/domain/learning.ts`：`resolveVisitedStepIds`、`resolveCourseProgressState`、`selectChallengeReviewSteps`。
- `src/features/learning/CourseView.vue`：完成卡与 `reached-end` 卡片分离；挑战回看只显示关联步骤。
- `src/storage/localStore.ts`：兼容旧记录的 `visitedStepIds` 读写。

### D. 内容与文档

- `docs/KNOWLEDGE-MATRIX-V0.3.md`：27 份解析聚合矩阵、覆盖结论与 12 个候选。
- `docs/CONTENT-REVIEW-V0.3.md`：五门统一表、13 套布局表、8 门差异、26 挑战统计与进度语义。

## 4. 实际测试证据

本次交付在工作区实际执行：

```text
npm run check:boundary
[PASS] 公共边界检查通过：已扫描 183 个文件（来源：git+filesystem）
       敏感词 0 项 / 私有IP 0 项 / SVG 0 项 / 凭据 0 项 / 路径 0 项

npm run test -- --reporter=dot

 Test Files  7 passed (7)
      Tests  93 passed (93)
```

其他已验证事实：

- 历史 PR CI：[run 46166158765](https://github.com/nathanxiangang-web/NetOps/actions/runs/46166158765) 的 quality/test/browser/safety/netops-gate 全部 success；P1 修正提交 appended 后的最新 checks 以 [PR #3](https://github.com/nathanxiangang-web/NetOps/pull/3) 为准。
- 10 个 Chromium E2E 用例通过（Playwright 1.65.1）。
- 13/13 课程可访问；五门共 30 个步骤逐一点击；console error 0。
- 完整路径实测通过：课程 → 外部实验 → 挑战 → 复制为我的画布 → 新增节点 → 保存 → 重新加载，7 个节点仍在。
- 主画布工具栏 0；全屏 zoom 115%；全屏 `toolbar/footer` 不重叠。
- 缩放方向实测：1440 Ping 节点宽 140 → 168 → 140px。
- V0.3 可读性测试：在 1440×900 与 1280×800 下扫描 Ping/VLAN/OSPF/MPLS 共 28 个可见边标签，节点/标签遮挡 0。
- 边界扫描：以最后一次实际运行的 `npm run check:boundary` 为准，扫描 183 个文件（来源 `git+filesystem`），敏感词、私有 IP、SVG、凭据、禁止路径 5 类均为 0 项；本报告不再保留 181/183 两套计数。

未执行项：未运行 eNSP，未运行 EVE-NG，未新增实机验证，未做 Firefox/WebKit，未做 5 人试学。以上均不写成已通过。

## 5. 五门实验状态与实机边界

| 课程 | 实验平台 | 状态 | 说明 |
| --- | --- | --- | --- |
| `l1-ping-path` | eNSP | `guide-only` | 图与配置可按图跟做；未实机 |
| `l2-vlan-trunk` | eNSP | `guide-only` | 图与配置可按图跟做；未实机 |
| `l3-static-return` | eNSP | `guide-only` | 图与配置可按图跟做；未实机 |
| `l3-ospf-convergence` | eNSP | `guide-only` | 图与配置可按图跟做；未实机 |
| `l4-mpls-vpn` | eNSP | `guide-only` | 图与配置可按图跟做；未实机 |

全站合计：12 门 `guide-only` + 1 门 `verified`。唯一 `verified` 为 `l5-signature` 的 OpenSSL 3.0.13 隔离环境记录（2026-11-28），不是 V0.3 新增，也不代表 eNSP/EVE-NG 平台实机或 HCIE 覆盖。V0.3 未运行 eNSP/EVE-NG，未新增实机验证。

## 6. 截图清单与典型链接

仅列实际存在文件。总计 43 张：`before/` 12 张、`after/` 主目录 18 张、`after/all/` 13 张；`after/all-13-1440.png` 为 13 图联系表，已包含在 `after/` 主目录 18 张中。

### `docs/v0.3/before/`（12 张）

`canvas-1440.png`、`fullscreen-1440.png`、`mpls-1280.png`、`mpls-1440.png`、`mpls-390-canvas.png`、`mpls-390.png`、`ospf-1280.png`、`ospf-1440.png`、`ping-1280.png`、`ping-1440.png`、`ping-390-canvas.png`、`ping-390.png`。

典型：[Ping 1440](v0.3/before/ping-1440.png)、[Ping 1280](v0.3/before/ping-1280.png)、[Ping 390](v0.3/before/ping-390.png)、[MPLS 1440](v0.3/before/mpls-1440.png)、[OSPF 1440](v0.3/before/ospf-1440.png)、[全屏看图](v0.3/before/fullscreen-1440.png)、[自由画布](v0.3/before/canvas-1440.png)。

### `docs/v0.3/after/`（18 张）

`all-13-1440.png`、`canvas-1440.png`、`fullscreen-1440.png`、`mpls-1280.png`、`mpls-1440.png`、`mpls-390-canvas.png`、`mpls-390.png`、`mpls-lab-1440.png`、`ospf-1280.png`、`ospf-1440.png`、`ping-1280.png`、`ping-1440.png`、`ping-390-canvas.png`、`ping-390.png`、`static-1280.png`、`static-1440.png`、`vlan-1280.png`、`vlan-1440.png`。

典型：[Ping 1440](v0.3/after/ping-1440.png)、[Ping 1280](v0.3/after/ping-1280.png)、[Ping 390](v0.3/after/ping-390.png)、[VLAN 1440](v0.3/after/vlan-1440.png)、[静态路由 1440](v0.3/after/static-1440.png)、[OSPF 1440](v0.3/after/ospf-1440.png)、[MPLS 1440](v0.3/after/mpls-1440.png)、[MPLS P1 实验 1440](v0.3/after/mpls-lab-1440.png)、[MPLS 390](v0.3/after/mpls-390.png)、[全屏看图](v0.3/after/fullscreen-1440.png)、[自由画布](v0.3/after/canvas-1440.png)、[13 图联系表](v0.3/after/all-13-1440.png)。

### `docs/v0.3/after/all/`（13 张）

`l1-ping-path.png`、`l1-read-topology.png`、`l2-loop-stp.png`、`l2-vlan-trunk.png`、`l3-ospf-convergence.png`、`l3-static-return.png`、`l4-ha-security.png`、`l4-mpls-vpn.png`、`l5-cloud-desktop.png`、`l5-data-continuity.png`、`l5-observability.png`、`l5-signature.png`、`l5-zero-trust.png`。

典型：[L1 Ping](v0.3/after/all/l1-ping-path.png)、[L2 VLAN](v0.3/after/all/l2-vlan-trunk.png)、[L3 OSPF](v0.3/after/all/l3-ospf-convergence.png)、[L4 MPLS](v0.3/after/all/l4-mpls-vpn.png)、[L5 签名](v0.3/after/all/l5-signature.png)。

## 7. 已知缺口

1. **其余 8 门未完全统一**：`l1-read-topology`、`l2-loop-stp`、`l4-ha-security`、`l5-zero-trust`、`l5-cloud-desktop`、`l5-observability`、`l5-data-continuity`、`l5-signature` 仍保留示意地址与实验地址并存，仅加显式说明。
2. **VLAN 1280 节点偏窄**：1280×800 下 VLAN 节点宽 107.9px，低于五门其他主课的 111.75–115.6px；可读但仍是本版最窄。
3. **移动端需要平移/聚焦**：390px 下复杂拓扑不强行塞进一屏，需平移或使用“聚焦本步”；未做完整移动端编辑。
4. **水平短边标签隐藏**：近水平短边不显示标签，完整接口/网段必须点击边查看；不点击时可能看不到全部链路信息。
5. **E2E 仅 Chromium**：未覆盖 Firefox/WebKit。
6. **无试学数据**：未做 5 人真实试学，无学习效果或留存数据。
7. **无 eNSP/EVE-NG 实机**：12 门 `guide-only`；V0.3 未运行 eNSP/EVE-NG，未新增实机验证。
8. **图标许可文本仍缺失**：19 个图标与 `iconId` 未更换，V0.3 不因普通教学图标许可文本返工；授权状态按 [ASSETS.md](ASSETS.md) 记录。
9. **27 图未逐图映射**：知识矩阵是聚合覆盖，不是 27 门课，也不声称 HCIE 全覆盖。

## 8. 回退

1. 关闭本地 preview 进程（8080 由本地 `vite preview` 提供）。
2. 切回 `main` 基线：`git switch main`（`e01ff74`）。
3. 重新安装与构建：`npm ci && npm run build`。
4. 回退前先在画布列表“导出 JSON”备份 `localStorage` 画布；回退或清除站点数据会删除本机画布与阅读记录。
5. 无数据库、后端或服务端迁移；回退只影响前端静态资源。

## 9. 验收入口与建议体验路径（7 步）

1. 打开 `/#/`，确认首页、L1–L5 开放阶梯与继续学习入口。
2. 进入 `/#/learn/l1-ping-path`，逐步切换 6 步，观察三区拓扑、当前步高亮与边标签避让。
3. 在右栏切换通俗讲解、专业理论、外部实验、挑战、总结与误区；点击节点/连线查看对象关系卡与完整 `edge.note`。
4. 在挑战页答错一次，点击回看项，确认只跳到关联的 1–2 个步骤并切回通俗讲解。
5. 走到末步：若已浏览全部步骤，显示完成卡；若只跳到末步，显示“已到末步”且不显示完成卡。
6. 点击“全屏看图”，确认 zoom 115%、步骤可切换、工具与底部按钮不重叠、Esc 关闭并回到触发按钮。
7. 复制为我的画布，新增节点、移动、连线、写备注，保存后重新打开，确认 7 个节点仍在；再切 390×844 看 Ping 与 MPLS 的平移与“聚焦本步”。

## 10. 可复核链接

| 项目 | 链接/位置 |
| --- | --- |
| 本地预览 | [http://127.0.0.1:8080/](http://127.0.0.1:8080/)（需本地 `npm run preview -- --port 8080 --strictPort` 启动，非公网部署） |
| PR | [#3](https://github.com/nathanxiangang-web/NetOps/pull/3)（OPEN、非 Draft、MERGEABLE，未合并） |
| CI | [run 46166158765](https://github.com/nathanxiangang-web/NetOps/actions/runs/46166158765)（功能基线与 docs 回填历史 CI，quality/test/browser/safety/netops-gate 全 success；P1 修正最新 checks 见 PR #3） |
| 截图目录 | [docs/v0.3/before/](v0.3/before/) 12 张、[docs/v0.3/after/](v0.3/after/) 18 张、[docs/v0.3/after/all/](v0.3/after/all/) 13 张 |
| 内容校订 | [docs/CONTENT-REVIEW-V0.3.md](CONTENT-REVIEW-V0.3.md)：五门统一、13 套布局、8 门差异、26 挑战统计 |
| 知识矩阵 | [docs/KNOWLEDGE-MATRIX-V0.3.md](KNOWLEDGE-MATRIX-V0.3.md)：27 份解析聚合覆盖与 12 个候选 |
| 实验记录 | [docs/lab-results/signature-openssl-3.0.13.txt](lab-results/signature-openssl-3.0.13.txt)：既有数字签名实验真实记录 |

功能基线提交 `fc6c61a` 与 docs 回填 `be770ed` 的历史保留；其历史 PR CI [run 46166158765](https://github.com/nathanxiangang-web/NetOps/actions/runs/46166158765) 五个 job 全部 success，PR [#3](https://github.com/nathanxiangang-web/NetOps/pull/3) 保持 OPEN、非 Draft、MERGEABLE，未合并 `main`。P1 修正已追加到 PR #3，最新 head 与 checks 以 [PR #3](https://github.com/nathanxiangang-web/NetOps/pull/3) 页面为准；本报告不预写新 SHA 或新 CI success。
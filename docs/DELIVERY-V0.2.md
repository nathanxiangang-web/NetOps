# NetOps V0.2 交付报告

- 交付版本：V0.2 学习体验提升版（`package.json` version `0.2.0`）
- 日期：2026-11-28
- 基线 `main`：`d35b8aa`（V0.1 业务合并 commit `99966c6`，main CI #3 成功）
- 功能分支：`feat/netops-v0.2-learning-experience`
- 功能提交 head SHA：`cc5bd3f`
- PR 链接：[#2](https://github.com/nathanxiangang-web/NetOps/pull/2)（OPEN、非 Draft、MERGEABLE、未合并）
- CI run：[46152535360](https://github.com/nathanxiangang-web/NetOps/actions/runs/46152535360)
- 合并状态：未合并 `main`

## 目标与完成范围

V0.2 不扩充课程与功能数量，只把现有 13 门课程从“能用”推进到“想学、看得懂、画得出来”：缩短课程首屏信息区、最大化拓扑、可收起辅助栏、完成与挑战反馈、开放学习主线，以及个人画布的离开保存守卫。课程、拓扑、步骤、路径、topicId、挑战数、图标数均保持不变。

**已完成**：

- 课程主屏紧凑布局、左右栏可收、右侧五页签、完成卡、对象关系卡与键盘步骤切换；
- 首页 hero 压缩、开放阶梯、继续学习进度卡、课程搜索；目录层级 query 筛选；
- 画布路由离开 `flushDirty` 保存、`beforeunload` 守卫、保存失败 banner 与重试；
- 13 门课程逐门校订：5 门有代码修正、8 门复核后无代码改动（详见 [CONTENT-REVIEW-V0.2.md](CONTENT-REVIEW-V0.2.md)）；
- 桌面与移动端真实截图对照（`docs/v0.2/before/` 5 张、`docs/v0.2/after/` 16 张）。

**明确不做**：新增课程、协议/流量模拟器、后端/账号/云同步、扩大 CI 测试矩阵、新实验实机验证、图标换图。

## V0.1 → V0.2 前后体验对照（实测）

| 维度 | V0.1 | V0.2 |
| --- | --- | --- |
| 课程默认 zoom | 工作台默认适配约 53%（1440×1000 实测） | 1440×900 Ping 节点宽 191.76px、zoom 约 114%；OSPF 约 114%；MPLS 93%；1280×800 Ping 节点宽 159.16px |
| 移动主画布节点宽 | 仅 390×844 人工截图检查，未做节点宽数值验收 | 390×844 Ping 主画布 2 列、节点宽 143.75px、无横向溢出 |
| 首屏结构 | 长标题/摘要信息区，工作台需先长距离滚动 | home hero 394px；workbench 从约 280px 开始、固定高度 638px；左/右栏可收；主画布内部重复工具栏为 0 |
| 课程完成反馈 | 无完成卡 | 末步显示完成卡：本课学会什么、推荐下一课、上一课/复练/复制画布 |
| 挑战回看 | 提交后展示答案与解释 | 答错给原因并可回看步骤，点击回看项跳转对应步骤并切回通俗讲解 |
| 画布离开保存 | 自动保存与手动保存，无路由离开强制落盘 | 路由离开 `flushDirty` 保存；`beforeunload` 守卫；保存失败 banner + 重试按钮 |
| 测试数 | 4 文件 / 52 Vitest 用例；6 Chromium E2E | 5 文件 / 57 Vitest 用例；8 Chromium E2E |

V0.1 的 53% 来自 [DELIVERY-V0.1.md](DELIVERY-V0.1.md) 实测；V0.2 数值为本版 1280×800 与 1440×900 人工 Playwright 测量。

## 变更清单

### A. 课程学习主屏（`src/features/learning/CourseView.vue`、`src/domain/courseLayout.ts`）

- **紧凑布局**：标题区改为 `compact-header`，课程详情/学习目标/来源折叠进 `course-details`；主内容直接进入工作台。
- **可收栏**：左侧步骤导航与右侧讲解栏均可收起，收起后重新 `fitView`；窄屏自动改为单列。
- **紧凑课程拓扑**：新增 `buildCompactCourseLayout`，按列重排课程节点（窄屏且节点 ≤6 时为 2 列，其余 3 列），保证节点落在 `canvas-stage` 内。
- **右栏五页签**：通俗讲解、专业理论、外部实验、挑战、总结与误区；切换步骤自动回到通俗讲解。
- **完成卡**：末步且本机记录 `read` 时显示，含学会内容、推荐下一课、复练与复制画布；明确“本机记录，不代表认证”。
- **对象关系卡**：点击节点/连线显示角色、类型、IP、端点、链路类型、方向，并标注“当前步骤关键节点/链路”或“本步未强调”。
- **键盘**：左右方向键切换步骤；Esc 关闭全屏并将焦点归还“全屏看图”按钮；输入控件内不劫持方向键。

### B. 首页与目录（`src/features/learning/HomeView.vue`、`CourseCatalogView.vue`、`CourseCard.vue`）

- **hero 压缩**：home hero 实测 394px；主操作“继续学习/开始学习”与“浏览全部课程”前置。
- **开放阶梯**：L1–L5 五级“学习主线”，每级标注课程数与开放进入，不锁关。
- **进度卡**：有本机记录时显示上次停在第几步与进度环；无记录时显示从 L1 第一课开始；进度明确只来自本机 localStorage。
- **课程地图与搜索**：13 门按层级排列，搜索标题/问题/topicId；卡片读取本机进度且未开始如实显示。
- **目录 query 筛选**：`?level=L1` 等层级筛选写入路由 query，可清除筛选；首页“只看 Lx”跳转同一 query。

### C. 自由画布（`src/features/canvas/CanvasEditorView.vue`）

- 路由离开前 `flushDirty()` 强制保存；保存失败时留在原画布并提示重试或导出备份。
- `beforeunload` 守卫：有未保存修改时触发浏览器离开确认。
- 保存失败 banner（`role="alert"`）与“重试保存”按钮；顶栏显示“待保存/已保存/保存失败”。
- 实测快速离开：新增节点后 800ms 自动保存尚未触发，离开前 `localStorage` 该画布 `nodes=0`；点击面包屑“我的画布”后 `nodes=1`，重新打开仍为 1 个节点。

### D. 课程内容校订（13 门）

- 5 门有代码修正：`l1-ping-path`、`l2-loop-stp`、`l3-static-return`、`l4-mpls-vpn`、`l4-ha-security`。
- 8 门复核后无代码改动：`l1-read-topology`、`l2-vlan-trunk`、`l3-ospf-convergence`、`l5-zero-trust`、`l5-cloud-desktop`、`l5-observability`、`l5-data-continuity`、`l5-signature`。
- 关键修正：ARP 找的是网关而非远端主机；FIB 最长前缀匹配与控制面协议优先级/管理距离/度量/ECMP 区分；MP-BGP 可承载多地址族、本课只讲 VPNv4；MPLS 设备数改为 7 台并统一骨干 `203.0.113.0/24`；VRRP 下行接口改为与 AR 实验一致的 `GigabitEthernet0/0/0`。
- 课程、拓扑、78 步、5 路径、49 topicId、26 挑战、19 图标均未变；未新增课程、未新增实验验证。

## 代表课验收

| 代表课 | 验收结果 |
| --- | --- |
| Ping（`l1-ping-path`） | 6 步完整；1440×900 节点宽 191.76px、zoom 约 114%；末步完成卡推荐 `l1-read-topology`；390×844 主画布 2 列、节点宽 143.75px、无横向溢出 |
| OSPF（`l3-ospf-convergence`） | 1440×900 zoom 约 114%；6 步、拓扑节点 >0；图文焦点与步骤一一对应 |
| MPLS（`l4-mpls-vpn`） | zoom 93%，7 节点全部在 `canvas-stage` 内；骨干地址统一为 `203.0.113.0/24`（pe-1 .1、p-1 .2、p-2 .3、pe-2 .4）；第 4 步标题为“本课 PE 间使用 VPNv4 地址族” |
| 全 13 门路由 | 1280×800 人工 Playwright 遍历 13/13 正常：每门 6 步、拓扑节点 >0、console error 0 |
| 全屏看图 | 1440×1000 实测 zoom 107%；节点 >0；Esc 关闭并归还焦点 |

## 截图对照

`docs/v0.2/before/` 实际 5 张、`docs/v0.2/after/` 实际 16 张，共 21 张。只链接实际存在文件；V0.1 未拍摄的场景不伪造 before。

| 场景 | before | after |
| --- | --- | --- |
| 首页 1440 | [home-1440.png](v0.2/before/home-1440.png) | [home-1440.png](v0.2/after/home-1440.png) |
| 首页 390 移动 | 无对应 before | [home-mobile.png](v0.2/after/home-mobile.png) |
| 首页进度卡 | 无对应 before | [home-progress-1440.png](v0.2/after/home-progress-1440.png) |
| Ping 1440 | [ping-1440.png](v0.2/before/ping-1440.png) | [ping-1440.png](v0.2/after/ping-1440.png) |
| Ping 1280 | 无对应 before | [ping-1280.png](v0.2/after/ping-1280.png) |
| Ping 390 移动 | [ping-mobile.png](v0.2/before/ping-mobile.png) | [ping-mobile.png](v0.2/after/ping-mobile.png) |
| Ping 390 讲解页 | 无对应 before | [ping-mobile-explain.png](v0.2/after/ping-mobile-explain.png) |
| Ping 对象关系卡 | 无对应 before | [ping-object-1440.png](v0.2/after/ping-object-1440.png) |
| MPLS 1440 | [mpls-1440.png](v0.2/before/mpls-1440.png) | [mpls-1440.png](v0.2/after/mpls-1440.png) |
| OSPF 1440 | 无对应 before | [ospf-1440.png](v0.2/after/ospf-1440.png) |
| 全屏看图 1440 | 无对应 before | [fullscreen-1440.png](v0.2/after/fullscreen-1440.png) |
| 聚焦画布 | 无对应 before | [focus-canvas-1440.png](v0.2/after/focus-canvas-1440.png) |
| 自由画布 1440 | [canvas-1440.png](v0.2/before/canvas-1440.png) | [canvas-1440.png](v0.2/after/canvas-1440.png) |
| 课程目录 1440 | 无对应 before | [catalog-1440.png](v0.2/after/catalog-1440.png) |
| 完成卡 | 无对应 before | [completion-1440.png](v0.2/after/completion-1440.png) |
| 挑战回看 | 无对应 before | [challenge-review-1440.png](v0.2/after/challenge-review-1440.png) |

## 真实测试证据

本次交付在工作区实际执行：

```text
npm run check:boundary
[PASS] 公共边界检查通过
       敏感词 0 项 / 私有IP 0 项 / SVG 0 项 / 凭据 0 项 / 路径 0 项

npm run test -- --reporter=dot
Test Files  5 passed (5)
Tests       57 passed (57)
```

本版已完成的实测记录：

- `npm run verify` 通过（lint + typecheck + test + build）；`npm run build` 通过；`npm run lint`、`npm run typecheck` 通过。
- Vitest：5 个测试文件、57 个用例通过；新增 `tests/course-layout.test.ts`。
- Playwright Chromium：8 个用例通过（原 6 条更新 + 新增“课程完成与移动端学习” + 新增“快速离开前保存”）。
- 13 门课程 1280×800 人工遍历：13/13 正常，6 步/课、拓扑节点 >0、console error 0。
- 边界扫描：敏感词、私有 IP、SVG 危险内容、凭据、禁止路径 5 类均为 0。
- PR CI：quality/test/browser/safety/netops-gate 全 success（run 46152535360）。
- 8080 本地 preview 服务运行中，HTTP 200；非公网部署。

## 可复核链接

| 项目 | 链接/位置 |
| --- | --- |
| PR | [PR #2](https://github.com/nathanxiangang-web/NetOps/pull/2)：OPEN、非 Draft、MERGEABLE、未合并 |
| CI | [run 46152535360](https://github.com/nathanxiangang-web/NetOps/actions/runs/46152535360)：quality/test/browser/safety/netops-gate 全 success |
| 8080 预览 | [http://127.0.0.1:8080/](http://127.0.0.1:8080/)（本机 `vite preview`，HTTP 200，非公网部署） |
| 截图目录 | [docs/v0.2/before/](v0.2/before/) 5 张、[docs/v0.2/after/](v0.2/after/) 16 张，共 21 张 |
| 内容校订 | [docs/CONTENT-REVIEW-V0.2.md](CONTENT-REVIEW-V0.2.md)：13 门课程逐门校订记录 |
| 实验记录 | [docs/lab-results/signature-openssl-3.0.13.txt](lab-results/signature-openssl-3.0.13.txt)：数字签名实验真实记录 |

以上 head、checks 与合并状态均为回填时事实；docs 回填提交之后的最新 head 与 checks 以 [PR 页面](https://github.com/nathanxiangang-web/NetOps/pull/2) 为准。

## 已知缺口与下一版

1. **MPLS 移动端仍较密**：93% 桌面可读，390 宽度下 7 节点仍偏拥挤，下一步单独优化移动端排布。
2. **挑战回看为全步骤列表**：不是自动定位错误步骤；答错后需用户自行选择相关步骤。
3. **12 门实验未实机**：仅 `l5-signature` 有 OpenSSL 3.0.13 实测记录；V0.2 未新增实验验证。
4. **示意图与实验地址差异**：除重点修正课，其余课程拓扑示意地址与外部实验地址仍存在多套并存，未逐课统一。
5. **未扩大测试矩阵**：E2E 仍只跑 Chromium，未覆盖 Firefox/WebKit；移动端仅课程浏览，未做完整移动端编辑。
6. **未做真实试学**：未进行 5 人试学，无学习效果数据。
7. **全屏未做完整焦点陷阱**：已实现 Esc 关闭并归还焦点，Tab 循环未封闭。
8. **图标许可文本仍缺失**：19 个图标与 iconId 未换，V0.2 不因普通教学图标许可文本返工，真实授权状态按 [ASSETS.md](ASSETS.md) 记录。

## 回退

1. 关闭当前本地 preview 进程（8080 由本地 `vite preview` 提供）。
2. 切回 `main` 基线：`git switch main`（`d35b8aa`）。
3. 重新安装与构建：`npm ci && npm run build`。
4. 回退前先在画布列表“导出 JSON”备份 `localStorage` 画布；回退或清除站点数据会删除本机画布与阅读记录。
5. 无数据库、后端或服务端迁移；回退只影响前端静态资源。

## 验收入口与建议体验路径

1. 打开首页 `/#/`，确认 hero 高度与“继续学习/开始学习”、L1–L5 开放阶梯、进度卡。
2. 进入 `/#/learn/l1-ping-path`，逐步切换 6 步，观察紧凑拓扑与当前步高亮。
3. 在右栏切换通俗讲解、专业理论、外部实验、挑战、总结与误区；点击节点/连线看对象关系卡。
4. 走到第 6 步看完成卡，确认推荐下一课、复练与复制画布；挑战答错后点击回看步骤。
5. 点击“全屏看图”，确认 zoom 可读、步骤可切换、Esc 关闭并回到“全屏看图”按钮。
6. 复制为我的画布，新增/移动节点、连线、写备注，点面包屑“我的画布”后重新打开，确认保存。
7. 切 390×844 移动端，确认拓扑/讲解切换、2 列主画布无横向溢出；再回桌面看 `l4-mpls-vpn` 的 93% 与 7 节点。
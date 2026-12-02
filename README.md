# NetOps

> 以拓扑学网络，以实验验原理，以画布沉淀知识。

NetOps 是中文优先的网络拓扑学习与个人知识整理网站：用独立合成的拓扑讲清网络机制，用外部实验指导核验原理，用同一套画布沉淀课程图解与个人笔记。它不是浏览器里的协议模拟器，也不连接真实设备。

## 当前状态

V0.4 企业网络实战课程扩充版（version `0.4.0`）已创建 Ready PR [#4](https://github.com/nathanxiangang-web/NetOps/pull/4)，位于分支 `feat/netops-v0.4-enterprise-labs`，基线 `main` 为 `39a54d2`（V0.3 合并 commit `d2de7c4`）；功能提交 `a1aeed2`。**未合并 `main`**；PR #4 CI run [46221744236](https://github.com/nathanxiangang-web/NetOps/actions/runs/46221744236) 五道门禁（quality、test、browser、safety、netops-gate）全部成功。HA/VRRP P1 定向修正已应用，待本次补充提交；最终 head/CI 以 PR #4 页面为准。

本版实际规模：16 门已发布课程 / 16 套合成拓扑 / 96 个图解步骤 / 32 个挑战 / 6 条学习路径 / 57 个 `topicId` / 18 项公共主题；层级为 L1 2、L2 2、L3 3、L4 4、L5 5。九门达到“图即实验”内容标准，实验状态为 15 门 `guide-only` + 1 门 `verified`。测试为 Vitest 8 个文件、103 个用例，Chromium E2E 11/11；公共边界扫描 210 个文件、5 类均为 0 项。

历史：V0.3 专业拓扑与可跟做实验版（version `0.3.0`）已由 [PR #3](https://github.com/nathanxiangang-web/NetOps/pull/3) 合并，业务 commit `d2de7c4`，[main CI #13](https://github.com/nathanxiangang-web/NetOps/actions/runs/46219032425) 5/5 成功；V0.3 的 13 门 / 13 套拓扑 / 78 步 / 26 挑战 / 5 路径 / 49 `topicId` / 16 公共主题为历史记录，详见 [docs/DELIVERY-V0.3.md](docs/DELIVERY-V0.3.md)。V0.2 学习体验提升版（version `0.2.0`）已 squash merge 业务 commit `ef7d419`，[main CI #7](https://github.com/nathanxiangang-web/NetOps/actions/runs/46158610841) 五项成功；V0.2 细节见 [docs/DELIVERY-V0.2.md](docs/DELIVERY-V0.2.md)。V0.1 初始集成 MVP 已交付，业务合并 commit `99966c6`，[main CI #3](https://github.com/nathanxiangang-web/NetOps/actions/runs/46149000425) 成功；V0.1 细节见 [docs/DELIVERY-V0.1.md](docs/DELIVERY-V0.1.md)。

本版已实现的核心闭环：

- 学习首页、课程目录、课程工作台，以及开放 L1–L5 主线与继续学习进度卡；
- 16 套拓扑逐图手工布局：区域包裹节点、边标签避让、节点 + 区域包围盒均 `≤720×580`；
- 九门统一“图—设备—接口—IP—理论—配置—验证—故障”：Ping、VLAN/Trunk、静态路由、OSPF、MPLS L3VPN，加 BGP 基础、WAN 双出口、HA、防火墙/ACL；
- 新增企业路径：静态路由 → OSPF → BGP 基础 → 双出口 → VRRP → 防火墙/ACL，路径为推荐顺序，不锁关；
- 紧凑课程主屏：最大化拓扑、左右栏可收、右侧五页签、完成卡、对象关系卡与方向键切步；
- 课程步骤高亮、通俗讲解与专业理论双层阅读、外部实验指导、挑战题、1–2 步关联回看、复制为个人画布；
- 进度区分 `visitedStepIds`：浏览全部步骤才显示完成卡，只到末步显示“已到末步”；
- 自由画布：图标放置、拖动、连线、属性编辑、节点备注、撤销/重做、本地保存与离开保存守卫、JSON 导入导出；
- 我的记录、深色/浅色主题、全屏看图、移动端拓扑/讲解切换、平移与“聚焦本步”。

真实边界：课程内容基于本地解析稿的通用知识重新编写，使用独立合成拓扑；实验状态逐课标注，未实机验证的指导不会写成已通过。

## 进阶实战补充课程

[《从网络工程师到网络架构师》V2.1](docs/network-architecture-course/README.md) 提供 10 个项目、50 节课。可从主导航「教程文档」进入，也可下载 Windows 离线包或构建课程源码。

## 功能

### 学习

- **首页**：能力层级说明、继续学习进度卡与开放 L1–L5 阶梯，可直接进入任意已发布课程；支持标题/问题/topicId 搜索。
- **课程目录**：按 L1–L5 展示 16 门已发布课程与 6 条学习路径，支持 `?level=` 层级筛选、实验状态与关键词筛选。
- **企业路径**：`path-enterprise` 串联静态路由、OSPF、BGP 基础、双出口、HA 与防火墙/ACL，适合按企业边界问题顺序阅读。
- **课程工作台**：紧凑首屏，左侧步骤导航与右侧讲解栏可收起，中间最大化只读拓扑；右侧可切换通俗讲解、专业理论、外部实验、挑战与总结；步骤切换会高亮对应节点与链路；点击节点/连线显示对象关系卡，完整接口与网段在边备注中；挑战回看只关联 1–2 个相关步骤；末步按已浏览步骤显示完成卡或“已到末步”；支持方向键切步、全屏看图与“复制为我的画布”。
- **BGP 与路由策略**：AS 65010/65020、eBGP、`network` 依赖本地 RIB、AS_PATH/NEXT_HOP、出方向 `ip-prefix` + `route-policy` 只放行业务前缀。
- **双出口与广域选路**：四个 AS、四条 eBGP、分支与总部各自 local-preference 200/100、主链路故障与回程切换；BFD/FRR 只作理论边界。
- **高可用升级**：9 节点拓扑，新增外部测试主机 ext-pc `203.0.113.3/29`；VRRP vrid 10、虚拟 IP `.254`、优先级 120/100、preempt delay 30、track reduced 30；`vrrp-gw` 为逻辑虚拟网关，VIP 相关边为 logical，内外网共享 S5700 L2。跨网段正例为 ext-pc `.3` → app `.20`，同网段对照为 adm `.40` → app `.20`（不经 VIP）；故障 A（内口 G0/0/0 shutdown）与故障 B（外口 G0/0/1 shutdown 触发 track 120→90）分开执行；上游回程手工删除 `via .1` 使用 `.2`，恢复后加回 `.1` 并双向验证；AR 无状态与状态化会话分开说明。
- **防火墙与 ACL**：Trust/DMZ/Untrust 三域、三条 permit + 置底 deny-all、有状态回程、同域交换机 ACL 对照。
- **拓扑可读性**：16 套拓扑逐图手工布局，区域包裹节点；主画布工具栏为 0；缩放方向为“+”放大、“−”缩小；近水平短边隐藏短标签，垂直/长边保留。
- **移动端**：390 px 下拓扑/讲解分屏切换，无横向溢出；复杂拓扑通过平移与“聚焦本步”保持可读，不强行把全部节点塞进一屏。

### 自由画布

- 19 个本地蓝色设备图标，按类别检索；
- 拖拽或点击放置，节点拖动、手动连线、节点/属性与备注；
- 撤销/重做（最多 30 步）、本地自动保存与手动保存；
- 路由离开前强制保存与 `beforeunload` 离开守卫；保存失败 banner 与重试；
- 多画布列表、重命名、复制、删除确认；
- JSON 导出与导入（导入仅接受受限 schema）。

### 我的记录与界面

- **我的记录**：本机阅读记录与本机画布入口；
- **深浅主题**：首次会话默认深色，可随时切换；
- **全屏看图**：课程只读拓扑放大查看，保留步骤切换与关闭回焦。

## 技术栈

| 项目 | 版本/说明 |
| --- | --- |
| Node.js | 22.19.0（`.nvmrc`；`package.json` 要求 `>=20.19.0`） |
| Vue | 3.5.46 |
| Vite | 7.3.8 |
| Vue Router | 4.6.5，hash 路由 |
| Vue Flow | 1.48.2 |
| TypeScript | 5.9.3 |
| Vitest | 4.1.12 |
| Playwright | 1.65.1（Chromium） |
| ESLint | 9.39.5 |

## 本地启动

安装依赖：

```bash
npm ci
```

开发模式：

```bash
npm run dev
```

默认开发地址为 `http://localhost:5173/`。

生产构建与本地预览：

```bash
npm run build
npm run preview -- --port 8080 --strictPort
```

访问 `http://127.0.0.1:8080/`。生产预览只提供静态 `dist/`，不需要后端、账号或数据库。

路由使用 hash 模式（`createWebHashHistory`），深链形如：

- `/#/learn/l1-ping-path`
- `/#/learn/l3-bgp-basics`
- `/#/canvas/canvas-...`
- `/#/notes`

静态托管只需提供 `index.html` 与构建资源，不依赖服务器 SPA fallback；hash 片段由浏览器处理，刷新深链不会落到服务器 404。

## 校验命令

以下命令均在 `repo/` 目录执行：

| 命令 | 作用 |
| --- | --- |
| `npm run lint` | ESLint，零警告 |
| `npm run typecheck` | `vue-tsc --noEmit` 类型检查 |
| `npm run test` | Vitest 单元测试（8 个文件、103 个用例） |
| `npm run test:e2e` | Playwright + Chromium 端到端测试（11 个用例） |
| `npm run build` | 类型检查并生成 `dist/` |
| `npm run verify` | 依次执行 lint、typecheck、test、build |
| `npm run check:boundary` | 公共边界检查：敏感词、私有地址、SVG 危险内容、凭据与参考素材路径 |

`test:e2e` 需要本机已安装 Playwright Chromium；测试会自行构建并启动预览服务器。当前 E2E 仅覆盖 Chromium，未覆盖 Firefox/WebKit。

## 目录结构

```text
repo/
├── src/
│   ├── app/                 # 路由、主题、Toast
│   ├── assets/network-icons/ # 本地设备图标（visio/ 为 19 个 PNG）
│   ├── components/          # 共用节点、卡片、进度环等
│   ├── content/             # 课程、合成拓扑、公共主题与统计
│   ├── domain/              # 类型、画布操作、内容校验、图标注册表
│   ├── features/            # 学习、画布、记录页面
│   ├── storage/             # localStorage 版本化读写与 typed error
│   └── styles/              # 深/浅主题 tokens 与布局样式
├── tests/                   # Vitest 单元测试
├── e2e/                     # Playwright 端到端测试
├── scripts/                 # 签名实验记录脚本、公共边界检查
├── docs/                    # 资产、内容地图、交付报告、实验记录、截图
├── 蓝图.md                  # V0.1 实施范围
└── AGENTS.md                # 协作约定
```

## 内容与安全边界

- 公开内容只使用**独立合成拓扑**、RFC 5737 文档保留 IPv4 地址、必要的 RFC 3849 文档前缀与公开标准来源。
- 不包含 27 份原始解析、原图、真实网络结构、组织/地址/配置/内部标识、可逆映射或厂商镜像；原始资料只做本地只读研究，不入库、不入 CI、不出现在截图与网页中。
- eNSP、EVE-NG、OpenSSL 实验由用户在自行取得且隔离的环境中运行；本网站不连接设备、不发包、不执行 CLI、不读取真实回显。
- 画布与学习记录只写入浏览器 `localStorage`，属于本机数据，不代表认证、技能等级或云端同步；清除站点数据会丢失，可用 JSON 导出备份。
- 导入 JSON 限制为 2 MiB、40 个节点、80 条边、6 个区域；本地存储失败不会覆盖可恢复的旧稿；错误使用固定 `code` 区分，如 `IMPORT_INVALID`、`STORAGE_FULL`。

## 已知限制

- **课程与拓扑是 16 门、16 套合成拓扑，不是 27 张原图的一一对应**；知识矩阵是聚合覆盖，不是逐图映射，也不声称 HCIE 全覆盖。
- **四门 V0.4 课程为 `guide-only`**：`l3-bgp-basics`、`l4-wan-dual-uplink`、`l4-ha-security`、`l4-firewall-acl` 均为教学指导，未在 eNSP/EVE-NG 实机执行。
- **WAN 未配置 BFD/FRR**：只在专业理论说明前置条件与适用边界，不写毫秒级收敛，不声称生产 SLA。
- **HA 本实验手工切换上游回程**：VRRP 只保护虚拟网关；上游静态回程需手工删 `via .1` 用 `.2`、恢复后加回 `.1`；自动路由联动未配置；状态化会话需另测，AR 无状态转发不能证明会话保持。
- **Firewall 命令受镜像版本影响**：`display security-policy`、会话表字段与规则移动命令以合法镜像版本支持为准。
- **旧 8 门仍有示意差异**：`l1-read-topology`、`l2-loop-stp`、`l5-zero-trust`、`l5-cloud-desktop`、`l5-observability`、`l5-data-continuity`、`l5-signature` 及未完全对齐的旧课仍保留“机制示意、实验地址以列表为准”的说明。
- **VLAN 1280 节点偏窄**：1280×800 下 VLAN 节点宽 107.9px；BGP 1280 为 112.39px、Firewall 1280 为 115.6px、WAN 390 为 117.6px，均可读但仍可继续优化。
- **移动端需要平移/聚焦**：390px 下复杂拓扑不强行塞进一屏，需平移或点击“聚焦本步”；未做完整移动端编辑。
- **水平短边标签隐藏**：近水平短边不显示标签，完整接口/网段需点击边查看。
- **E2E 仅 Chromium**：未覆盖 Firefox/WebKit；未做 5 人真实试学，无学习效果数据。
- **实验状态**：15 门 `guide-only` + 1 门 `verified`；唯一 `verified` 为 `l5-signature` 的 OpenSSL 3.0.13 隔离记录（2026-11-28），V0.4 未运行 eNSP/EVE-NG，未新增实机验证。
- **图标许可文本未随附**：19 个图标与 `iconId` 未更换，V0.4 不因普通教学图标许可文本返工；授权状态按 [docs/ASSETS.md](docs/ASSETS.md) 记录。
- **V0.4 未合并 `main`**：[PR #4](https://github.com/nathanxiangang-web/NetOps/pull/4) 已创建，状态 OPEN、非 Draft、MERGEABLE，但尚未合并；docs 回填提交后最新 head 与 checks 以 PR #4 页面为准。

## 文档入口

- [docs/ASSETS.md](docs/ASSETS.md)：图标来源、授权状态与替换流程
- [docs/CONTENT-MAP.md](docs/CONTENT-MAP.md)：V0.4 课程地图、6 条路径、18 项公共主题与内容缺口
- [docs/CONTENT-REVIEW-V0.4.md](docs/CONTENT-REVIEW-V0.4.md)：V0.4 四门校订、BGP/WAN/HA/Firewall 关键边界、MPLS 补记
- [docs/DELIVERY-V0.4.md](docs/DELIVERY-V0.4.md)：V0.4 交付、前后数量、测试、截图、实机状态与回退
- [docs/KNOWLEDGE-MATRIX-V0.4.md](docs/KNOWLEDGE-MATRIX-V0.4.md)：27 份解析聚合覆盖、V0.4 关闭项与仍开放候选
- [docs/V0.4-PLAN.md](docs/V0.4-PLAN.md)：V0.4 企业网络实战课程扩充计划
- [docs/CONTENT-REVIEW-V0.3.md](docs/CONTENT-REVIEW-V0.3.md)：V0.3 五门统一、13 套布局、8 门差异与 26 挑战统计（历史）
- [docs/DELIVERY-V0.3.md](docs/DELIVERY-V0.3.md)：V0.3 交付、测试、截图与回退（历史）
- [docs/KNOWLEDGE-MATRIX-V0.3.md](docs/KNOWLEDGE-MATRIX-V0.3.md)：V0.3 知识矩阵（历史）
- [docs/CONTENT-REVIEW-V0.2.md](docs/CONTENT-REVIEW-V0.2.md)：V0.2 的 13 门课程校订记录（历史）
- [docs/DELIVERY-V0.2.md](docs/DELIVERY-V0.2.md)：V0.2 交付、测试、截图与回退（历史）
- [docs/DELIVERY-V0.1.md](docs/DELIVERY-V0.1.md)：V0.1 交付、测试、部署与回退（历史）
- [docs/lab-results/signature-openssl-3.0.13.txt](docs/lab-results/signature-openssl-3.0.13.txt)：数字签名实验真实记录
- [蓝图.md](蓝图.md)：V0.1 实施范围
- [AGENTS.md](AGENTS.md)：协作约定
- [docs/PROJECT-STATE.md](docs/PROJECT-STATE.md)：项目进度唯一状态源
- [PR #4](https://github.com/nathanxiangang-web/NetOps/pull/4)：V0.4 Ready PR（OPEN、MERGEABLE，未合并）
- [PR CI run 46221744236](https://github.com/nathanxiangang-web/NetOps/actions/runs/46221744236)：V0.4 PR 五道门禁全 success
- [PR #3](https://github.com/nathanxiangang-web/NetOps/pull/3)：V0.3 已合并 PR（历史）
- [main CI #13](https://github.com/nathanxiangang-web/NetOps/actions/runs/46219032425)：V0.3 合并后 main CI（历史，5/5 成功）
# NetOps

> 以拓扑学网络，以实验验原理，以画布沉淀知识。

NetOps 是中文优先的网络拓扑学习与个人知识整理网站：用独立合成的拓扑讲清网络机制，用外部实验指导核验原理，用同一套画布沉淀课程图解与个人笔记。它不是浏览器里的协议模拟器，也不连接真实设备。

## 当前状态

V0.5 基础协议补齐与网络运维观测版（version `0.5.0`）由 [PR #5](https://github.com/nathanxiangang-web/NetOps/pull/5) 交付，业务 head `9143d3c`，基线 `main` 为 `7c4df0f`（V0.4 合并业务 commit `7a30b9c`）。**未合并 `main`**；CI [run 46263576347](https://github.com/nathanxiangang-web/NetOps/actions/runs/46263576347) 五项全部 success。本版不修改既有前端架构、19 个蓝色图标或本地存储格式。

本版实际规模：18 门已发布课程 / 18 套合成拓扑 / 108 个图解步骤 / 36 个挑战 / 7 条学习路径 / 67 个 `topicId` / 20 项公共主题（19 项已覆盖，5G 留空）；层级为 L1 2、L2 2、L3 4、L4 5、L5 5。13 门达到“图即实验”内容标准，实验状态为 17 门 `guide-only` + 1 门 `verified`（`l5-signature`）。测试为 Vitest 9 个文件、117 个用例，Chromium E2E 12/12。

历史：V0.4 企业网络实战课程扩充版（version `0.4.0`）已由 [PR #4](https://github.com/nathanxiangang-web/NetOps/pull/4) 交付，业务 commit `7a30b9c`，基线 `39a54d2`；V0.4 的 16 门 / 16 套拓扑 / 96 步 / 32 挑战 / 6 路径 / 57 `topicId` / 18 公共主题为历史记录，详见 [docs/DELIVERY-V0.4.md](docs/DELIVERY-V0.4.md)。V0.3 专业拓扑与可跟做实验版（version `0.3.0`）由 [PR #3](https://github.com/nathanxiangang-web/NetOps/pull/3) 合并，业务 commit `d2de7c4`，详见 [docs/DELIVERY-V0.3.md](docs/DELIVERY-V0.3.md)。V0.2 学习体验提升版（version `0.2.0`）已合并，详见 [docs/DELIVERY-V0.2.md](docs/DELIVERY-V0.2.md)。V0.1 初始集成 MVP 已交付，详见 [docs/DELIVERY-V0.1.md](docs/DELIVERY-V0.1.md)。

## 本版变化（V0.4 → V0.5）

- **两门新课**：`l3-ipv6-dual-stack`（IPv6 寻址与双栈互联，4 节点、`2001:db8:10/12/20::/64`、IPv4/IPv6 独立回程、NDP/RA/SLAAC/DHCPv6 边界）、`l4-network-management`（SNMP、管理面与告警，6 节点、管理 `203.0.113.0/24`、业务 `192.0.2.0/24`、SNMPv2c 占位 community、OID/MIB、UDP 161/162、Syslog）。
- **两门升级**：`l2-loop-stp` 升级为 STP/RSTP/MSTP 二层可靠性（RSTP 根桥 4096、VLAN10/99、替代端口接替、无 `stp disable`、MSTP 理论）；`l5-observability` 升级为流量观测与端口镜像（业务 `192.0.2.0/24`、DMZ `198.51.100.0/24`、观测 `203.0.113.0/24`、镜像源 `G0/0/1 both → G0/0/23`、TLS 不解密）。
- **两项 P2 小修**：HA 外网共享 `/29` 时回程可直接到 `ext-pc .3`、内网 `adm/app` 同 S5700 二层、`core-sw` 不必然在路径上；WAN 故障步高亮 B 备路径。另有 Firewall 测试服务准备与新连接判据（V0.4 登记、V0.5 同步完成）。
- **路径**：新增 `path-operations`（STP → 管理面 → 旁路观测）；`path-routing` 加入 IPv6 双栈。
- **图即实验**：由 9 门扩展到 13 门，新增 STP/RSTP/MSTP、IPv6、SNMP/管理面、观测/镜像。
- **兼容**：`l2-loop-stp` 与 `l5-observability` 保留原 6 个 `stepId` 与 2 个挑战 ID；旧阅读记录、个人画布与 JSON 导入导出继续可读。

## 进阶实战补充课程

[《从网络工程师到网络架构师》V2.1](docs/network-architecture-course/README.md) 提供 10 个项目、50 节课。可从主导航「教程文档」进入，也可下载 Windows 离线包或构建课程源码。

## 功能

### 学习

- **首页**：能力层级说明、继续学习进度卡与开放 L1–L5 阶梯，可直接进入任意已发布课程；支持标题/问题/topicId 搜索。
- **课程目录**：按 L1–L5 展示 18 门已发布课程与 7 条学习路径，支持 `?level=` 层级筛选、实验状态与关键词筛选。
- **企业路径**：`path-enterprise` 串联静态路由、OSPF、BGP 基础、双出口、HA 与防火墙/ACL。
- **运维观测路径**：`path-operations` 串联 STP/RSTP、SNMP 管理面与端口镜像，强调二层稳定、管理面可达与旁路证据三条线。
- **三层互联路径**：`path-routing` 为静态路由 → OSPF → IPv6 双栈，覆盖两个地址族各自选路。
- **课程工作台**：紧凑首屏，左侧步骤导航与右侧讲解栏可收起，中间最大化只读拓扑；右侧可切换通俗讲解、专业理论、外部实验、挑战与总结；步骤切换会高亮对应节点与链路；点击节点/连线显示对象关系卡，完整接口与网段在边备注中；挑战回看只关联 1–2 个相关步骤；末步按已浏览步骤显示完成卡或“已到末步”；支持方向键切步、全屏看图与“复制为我的画布”。
- **STP/RSTP/MSTP**：三台 S5700 三角形、业务 VLAN10 `192.0.2.0/24`、管理 VLAN99 `198.51.100.0/24`；RSTP 根桥 4096、端口角色与替代端口、边缘端口、断链接替与管理面对照；MSTP 只作理论，不宣称实例结果。
- **IPv6 双栈**：4 节点、/64 前缀、全局单播与链路本地、NDP 的 NS/NA、RA/SLAAC 与 DHCPv6 边界、IPv4/IPv6 两套静态回程；故障为删除 IPv6 回程后 IPv4 仍通。
- **SNMP/管理面**：管理面、控制面、数据面分开；SNMP manager/agent、OID/MIB、UDP 161 轮询与 UDP 162 Trap/Inform、接口状态与计数、Syslog 时间关联；错误 community 或管理链路断开时业务仍通。
- **观测/镜像**：业务路径与旁路副本路径分开；源口 `G0/0/1`、观察口 `G0/0/23`、`both` 方向、逐段计数、丢副本定位与 TLS 可见性边界。
- **BGP 与路由策略**：AS 65010/65020、eBGP、`network` 依赖本地 RIB、AS_PATH/NEXT_HOP、出方向 `ip-prefix` + `route-policy` 只放行业务前缀。
- **双出口与广域选路**：四个 AS、四条 eBGP、分支与总部各自 local-preference 200/100、主链路故障与回程切换；故障步高亮 B 备路径；BFD/FRR 只作理论边界。
- **高可用升级**：9 节点拓扑，外部测试主机 `ext-pc 203.0.113.3/29`；VRRP vrid 10、虚拟 IP `.254`、优先级 120/100、preempt delay 30、track reduced 30；跨网段正例与同网段对照、故障 A/B 分离、上游回程手工 `.1/.2` 切换；外网共享 `/29` 时回程可直接到 `.3`，`upstream .6` 不必然在回程。
- **防火墙与 ACL**：Trust/DMZ/Untrust 三域、三条 permit + 置底 deny-all、有状态回程、同域交换机 ACL 对照；实验前先准备 HTTP/HTTPS/SSH 测试服务，策略变更后用新连接验证。
- **拓扑可读性**：18 套拓扑逐图手工布局，区域包裹节点；主画布工具栏为 0；缩放方向为“+”放大、“−”缩小；近水平短边隐藏短标签，垂直/长边保留。
- **移动端**：390 px 下拓扑/讲解分屏切换，无横向溢出；复杂拓扑通过平移与“聚焦本步”保持可读。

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
- `/#/learn/l3-ipv6-dual-stack`
- `/#/learn/l4-network-management`
- `/#/canvas/canvas-...`
- `/#/notes`

静态托管只需提供 `index.html` 与构建资源，不依赖服务器 SPA fallback；hash 片段由浏览器处理，刷新深链不会落到服务器 404。

## 校验命令

以下命令均在 `repo/` 目录执行：

| 命令 | 作用 |
| --- | --- |
| `npm run lint` | ESLint，零警告 |
| `npm run typecheck` | `vue-tsc --noEmit` 类型检查 |
| `npm run test` | Vitest 单元测试（9 个文件、117 个用例） |
| `npm run test:e2e` | Playwright + Chromium 端到端测试（12 个用例） |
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
│   │   ├── courses/         # foundation、advanced、enterprise-core、enterprise-security、operations
│   │   ├── index.ts         # 课程聚合、路径、统计与公共主题
│   │   └── topologies.ts    # 18 套逐图手工布局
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

- 公开内容只使用**独立合成拓扑**、RFC 5737 文档保留 IPv4 地址、RFC 3849 的 `2001:db8::/32` 文档前缀与公开标准来源。
- 不包含 27 份原始解析、原图、真实网络结构、组织/地址/配置/内部标识、可逆映射或厂商镜像；原始资料只做本地只读研究，不入库、不入 CI、不出现在截图与网页中。
- eNSP、EVE-NG、OpenSSL 实验由用户在自行取得且隔离的环境中运行；本网站不连接设备、不发包、不执行 CLI、不读取真实回显。
- 画布与学习记录只写入浏览器 `localStorage`，属于本机数据，不代表认证、技能等级或云端同步；清除站点数据会丢失，可用 JSON 导出备份。
- 导入 JSON 限制为 2 MiB、40 个节点、80 条边、6 个区域；本地存储失败不会覆盖可恢复的旧稿；错误使用固定 `code` 区分，如 `IMPORT_INVALID`、`STORAGE_FULL`。

## 已知限制

- **课程与拓扑是 18 门、18 套合成拓扑，不是 27 张原图的一一对应**；知识矩阵是聚合覆盖，不是逐图映射，也不声称 HCIE 全覆盖。
- **四门 V0.5 新/升级课程均为 `guide-only`**：`l2-loop-stp`、`l3-ipv6-dual-stack`、`l4-network-management`、`l5-observability` 均为教学指导，未在 eNSP/EVE-NG/Linux 实机执行。
- **SNMP/Trap/Syslog 未实机**：本机未安装 `snmpd/snmpget/snmpwalk`，UDP 161 轮询、UDP 162 Trap/Inform、UDP 514 Syslog 均未执行。
- **STP/镜像未实机**：RSTP 断链接替与端口镜像未在 S5700 上跑过；MSTP 只在理论说明，不宣称实例结果。
- **IPv6 仅本地回环冒烟**：`ping6 -c 3 ::1` 3/3 通、Python HTTP `::1:8765` 返回 200，只证明本机 IPv6 协议栈与 socket，不是双路由 NDP/RA 或 IPv4/IPv6 独立回程实验。
- **HA 上游回程为手工切换**：VRRP 只保护虚拟网关；故障时手工删 `via .1` 用 `.2`、恢复后加回 `.1`；自动路由联动未配置；状态化会话需另测。外网共享 `/29` 时回程可直接到 `ext-pc .3`，`upstream .6` 不必然在回程。
- **WAN 未配置 BFD/FRR**：只在专业理论说明前置条件与适用边界，不写毫秒级收敛，不声称生产 SLA。
- **Firewall 命令受镜像版本影响**：`display security-policy`、会话表字段与规则移动命令以合法镜像版本支持为准；策略变更后必须用新连接验证。
- **旧示意课仍在**：`l1-read-topology`、`l5-zero-trust`、`l5-cloud-desktop`、`l5-data-continuity` 及未完全对齐的旧课仍保留“机制示意、实验地址以列表为准”的说明。
- **5G 未覆盖**：20 项公共主题中 `5g-private-network` 留空。
- **E2E 仅 Chromium**：未覆盖 Firefox/WebKit；未做 5 人真实试学，无学习效果数据。
- **实验状态**：17 门 `guide-only` + 1 门 `verified`；唯一 `verified` 为 `l5-signature` 的 OpenSSL 3.0.13 隔离记录（2026-11-28），V0.5 未运行 eNSP/EVE-NG，未新增实机验证。
- **图标许可文本未随附**：19 个图标与 `iconId` 未更换，V0.5 不因普通教学图标许可文本返工；授权状态按 [docs/ASSETS.md](docs/ASSETS.md) 记录。
- **V0.5 未合并 `main`**：分支 `feat/netops-v0.5-operations-labs` 已提交为 PR #5（head `9143d3c`），CI run 46263576347 五项 success；是否合并由项目负责人/架构师决定。

## 文档入口

- [docs/ASSETS.md](docs/ASSETS.md)：图标来源、授权状态与替换流程
- [docs/CONTENT-MAP.md](docs/CONTENT-MAP.md)：V0.5 课程地图、7 条路径、20 项公共主题与内容缺口
- [docs/CONTENT-REVIEW-V0.5.md](docs/CONTENT-REVIEW-V0.5.md)：V0.5 四门校订、P2 三项、13 门标准与旧 ID 兼容
- [docs/DELIVERY-V0.5.md](docs/DELIVERY-V0.5.md)：V0.5 交付、前后数量、测试、截图、实机状态与回退
- [docs/KNOWLEDGE-MATRIX-V0.5.md](docs/KNOWLEDGE-MATRIX-V0.5.md)：27 份解析聚合覆盖、V0.5 关闭项与仍开放候选
- [docs/V0.5-PLAN.md](docs/V0.5-PLAN.md)：V0.5 基础协议补齐与网络运维观测计划
- [docs/CONTENT-REVIEW-V0.4.md](docs/CONTENT-REVIEW-V0.4.md)：V0.4 四门校订、BGP/WAN/HA/Firewall 关键边界、MPLS 补记（历史）
- [docs/DELIVERY-V0.4.md](docs/DELIVERY-V0.4.md)：V0.4 交付、测试、截图与回退（历史）
- [docs/KNOWLEDGE-MATRIX-V0.4.md](docs/KNOWLEDGE-MATRIX-V0.4.md)：V0.4 知识矩阵（历史）
- [docs/CONTENT-REVIEW-V0.3.md](docs/CONTENT-REVIEW-V0.3.md)：V0.3 校订记录（历史）
- [docs/DELIVERY-V0.3.md](docs/DELIVERY-V0.3.md)：V0.3 交付、测试、截图与回退（历史）
- [docs/CONTENT-REVIEW-V0.2.md](docs/CONTENT-REVIEW-V0.2.md)：V0.2 的 13 门课程校订记录（历史）
- [docs/DELIVERY-V0.2.md](docs/DELIVERY-V0.2.md)：V0.2 交付、测试、截图与回退（历史）
- [docs/DELIVERY-V0.1.md](docs/DELIVERY-V0.1.md)：V0.1 交付、测试、部署与回退（历史）
- [docs/lab-results/ipv6-loopback-2026-11-29.txt](docs/lab-results/ipv6-loopback-2026-11-29.txt)：V0.5 本地 IPv6 回环冒烟记录（非课程实机）
- [docs/lab-results/signature-openssl-3.0.13.txt](docs/lab-results/signature-openssl-3.0.13.txt)：唯一 `verified` 数字签名实验记录
- [蓝图.md](蓝图.md)：V0.1 实施范围
- [AGENTS.md](AGENTS.md)：协作约定
- [docs/PROJECT-STATE.md](docs/PROJECT-STATE.md)：项目进度唯一状态源
- [PR #4](https://github.com/nathanxiangang-web/NetOps/pull/4)：V0.4 Ready PR（历史；V0.4 业务 commit `7a30b9c`）
- [PR #3](https://github.com/nathanxiangang-web/NetOps/pull/3)：V0.3 已合并 PR（历史）
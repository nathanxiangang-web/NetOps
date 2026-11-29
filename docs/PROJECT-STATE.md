# NetOps 项目状态（唯一事实源）

更新：2026-11-29  
维护：架构师；工人不可自行修改本文件。

## 当前路线
- 全新 NetOps 仓库 ID `1475446073`。产品定位延续 [蓝图](../蓝图.md)：基于 27 图本地解析的独立合成拓扑教学、开放式硬核阶梯学习、自由画布和笔记、eNSP/EVE-NG 外部实验，不做网络协议/流量模拟器。
- V0.1 **DELIVERED**：[PR #1](https://github.com/nathanxiangang-web/NetOps/pull/1) 合并 `99966c67535055b8b221d7f4175e40836fca6806`，[main CI #3](https://github.com/nathanxiangang-web/NetOps/actions/runs/46149000425) 成功；13 课程/13 合成拓扑/78 步/5 级/49 topic ID/19 图标，52 单测/6 Chromium E2E。
- V0.2 **DELIVERED**：[PR #2](https://github.com/nathanxiangang-web/NetOps/pull/2) Ready 集中审查 head `387cade534ccc2b14a2dc1da9caf2f3fa9833381`；[PR CI #6](https://github.com/nathanxiangang-web/NetOps/actions/runs/46153062358) 5/5 成功且实核日志 57 单测/8 Chromium E2E。已 squash merge 业务 commit `ef7d419b64a70d629c1c25555ba5e3f550dcf022`，[main CI #7](https://github.com/nathanxiangang-web/NetOps/actions/runs/46158610841) 核实 5/5 任务完成 success。首屏紧凑、开放阶梯、完成/挑战回看、对象关系、画布离开保存/错误提示、13 课校订（5 实改、8 复核）、21 前后对照截图。未新增课程或换图标。详情 [交付报告](DELIVERY-V0.2.md)、[内容复核](CONTENT-REVIEW-V0.2.md)、[架构师 review](https://github.com/nathanxiangang-web/NetOps/pull/2#pullrequestreview-6098618470)。
- V0.2 验收依据：架构师实际抽查提交截图及关键源码、检查 CI 日志/任务；13 课遍历、视口尺寸及本地使用为工人记录，未独立启动网站、未获真实试学或取得原始 27 项，未验证所有外部实验。当前 12 guide-only 与 1 个 OpenSSL 有实测记录，无正式部署证据。
- 负责人优先产品 UI/交互/内容，不为普通蓝色图标许可文本缺失阻断或返工，保留来源真实记录；真实网络资料、密钥基本边界不变。只按完整交付版本集中审查，现有 CI 保持。
- V0.3 **DELIVERED**：[专业拓扑与五门可跟做实验](V0.3-PLAN.md)，[PR #3](https://github.com/nathanxiangang-web/NetOps/pull/3) 先验收主体，再定向复核唯一 MPLS P1。初版 head `be770eda8441db42ddb83b77581f1fdecac3b7d7`、[CI #10](https://github.com/nathanxiangang-web/NetOps/actions/runs/46166158765) 成功；修正 head `20017aaacaf443b798ecaa74892b0915d3cea08a`、[PR CI #12](https://github.com/nathanxiangang-web/NetOps/actions/runs/46218634877) 5/5 成功、日志实核 93 单测 / 10 Chromium E2E。[初审](https://github.com/nathanxiangang-web/NetOps/pull/3#pullrequestreview-6100920823)、[定向验收](https://github.com/nathanxiangang-web/NetOps/pull/3#pullrequestreview-6101187055)。已 squash merge 业务 commit `d2de7c4d4593add6c719960a1ca8611f8943fc4c`，[main CI #13](https://github.com/nathanxiangang-web/NetOps/actions/runs/46219032425) 实核 5/5 jobs completed success。13 门课 / 13 合成拓扑 / 78 步 / 26 挑战 / 19 图标；五门统一图即实验，区域路径、缩放、移动、进度优化，27 解析聚合覆盖矩阵。详情 [交付报告](DELIVERY-V0.3.md)、[内容复核](CONTENT-REVIEW-V0.3.md)、[知识矩阵](KNOWLEDGE-MATRIX-V0.3.md)。
- V0.3 证据边界：源码、提交截图、CI 日志及定向 MPLS 修正确证；未独立启动网站、未获全部原始解析、未实测 eNSP/EVE-NG、无真实试学或正式部署证据。12 guide-only、1 个 OpenSSL 既有 verified。MPLS CE-A/B/C 实际站点接口必须各接独立 LAN、确保物理/协议 Up 及源/直连路由存在；后续补明实验前置条件（非阻断），不再重审 V0.3。其他八门仍分层次示意。
- V0.4 **DELIVERED**：[企业网络实战课程扩充计划](V0.4-PLAN.md)，[PR #4](https://github.com/nathanxiangang-web/NetOps/pull/4) 主体初审 head `4dae6b6bf3e8a6908f5b27758f161773d13755b5`、[CI #16](https://github.com/nathanxiangang-web/NetOps/actions/runs/46221924452) 成功；唯一 HA/VRRP P1 补交 head `89a78b453ef122ba0f325db27ef95d858f4e1c98`，[CI #18](https://github.com/nathanxiangang-web/NetOps/actions/runs/46226431275) 5/5 success、日志实核 103 单测 / 11 Chromium E2E。[初审](https://github.com/nathanxiangang-web/NetOps/pull/4#pullrequestreview-6101317330)、[定向验收](https://github.com/nathanxiangang-web/NetOps/pull/4#pullrequestreview-6101551479)。已 squash merge 业务 commit `7a30b9c75ac9f3dfc2901e2a12dcb0f6196287c0`，[main CI #19](https://github.com/nathanxiangang-web/NetOps/actions/runs/46228636011) 实核 5/5 jobs completed success。BGP、WAN 双出口、防火墙/ACL 新课、HA/VRRP 升级，MPLS LAN 前置条件已补；16 课 / 16 图 / 96 步 / 32 挑战 / 6 路径 / 57 topic ID / 19 图标，九门图即实验，企业路径已接入。详见 [交付](DELIVERY-V0.4.md)、[内容复核](CONTENT-REVIEW-V0.4.md)、[知识矩阵](KNOWLEDGE-MATRIX-V0.4.md)。
- V0.4 验收边界：初审抽查四张图、关键源码和 CI 日志；HA 定向复核新增跨网段 ext-pc 与同网段对照、内口/track 故障独立恢复、手工上游回程及无状态 AR/状态化会话区别、逻辑 VIP、端口表及挑战，抽查修正截图。未独立运行网站、未获取全部原始解析或真实试学、未实测 eNSP/EVE-NG，15 guide-only / 1 既有 OpenSSL verified。无正式部署证据。V0.4 不再重复审查。
- P2 非阻断小修随 V0.5：HA 共享 /29 时返回 ext-pc .3 为直连外网 L2，不必经 .6；同内网终端亦不必经 core-sw；明确 ICMP Redirect 实验条件或采用独立外部网段。WAN 故障步突出 ISP-B 备路径；Firewall 测试服务启动与策略后新建连接。仅必要内容校订，不重做 UI。
- V0.5 **DISPATCHED**：[基础协议补齐与网络运维观测计划](V0.5-PLAN.md)。从最新 main 建 `feat/netops-v0.5-operations-labs`，新增 IPv6 双栈与 SNMP/管理面/告警两门、升级 STP/RSTP/MSTP 和旁路观测/端口镜像两门；目标 18 课/18 图、13 门图即实验。按 27 解析聚合缺口和基础知识依赖推进，沿用统一画布/UI、19 图标、旧 ID/本地记录；保持通俗默认/专业进阶、图文配置统一、可跟做指导及正反证据。无模拟器/后端/生产监控、新门禁。一次完整 Ready PR，现 CI 保持；未实机不阻断，标明 guide-only。
- V0.6+ **PLANNED**：身份/RADIUS/零信任、虚拟化和云桌面、跨域/灾备、移动专网等综合场景按知识矩阵和试学反馈排序。未派工。
 
| 版本 | 状态 | 交付目标 |
|---|---|---|
| V0.1 | DELIVERED | 集成可运行学习 MVP，PR #1 / main CI #3 成功 |
| V0.2 | DELIVERED | [UI/交互与内容提升](V0.2-PLAN.md)，PR #2 / main CI #7 成功 |
| V0.3 | DELIVERED | [专业拓扑与五门可跟做实验](V0.3-PLAN.md)，PR #3 / main CI #13 成功 |
| V0.4 | DELIVERED | [企业网络实战课程扩充](V0.4-PLAN.md)，PR #4 / main CI #19 成功 |
| V0.5 | DISPATCHED | [基础协议补齐与网络运维观测](V0.5-PLAN.md)，两新两升级 |
| V0.6+ | PLANNED | 试学反馈、27 解析知识点缺口、综合场景与外部实证 |

## 历史
- 2026-11-28：废止旧模拟器路线、重建仓库，冻结基础蓝图；工人一次完成 V0.1，负责人调整优先级（图标来源记录非阻断），PR #1 合并并确认 CI，派发 V0.2。
- 2026-11-28：V0.2 提交 PR #2，集中产品体验验收通过，完成 squash merge 与 main CI 复核；发现默认拓扑网格弱化区域/链路阅读、实验与图地址不一、缩放按钮反向等可改项，均进入下一版，不反复审计。派发 V0.3。

- 2026-11-29：V0.3 PR #3 集中验收，CI 成功、拓扑/交互基本通过，发现 MPLS L3VPN 实验验证与 RT 理论一项 P1；保留当前 PR，要求一次定向修正，不发起全面复审或提前扩课。

- 2026-11-29：MPLS P1 补交后定向复核、CI #12 通过；PR #3 squash merge，main CI #13 五项成功，V0.3 DELIVERED。冻结并派发 V0.4 企业网络实战课扩充；不重审其他已通过项。

- 2026-11-29：V0.4 PR #4 集中验收，三门新课主体、UI/路径和 CI 成功；HA 实验验证设计存在一项 P1，要求一次定向修正后合并。其他非阻断事项入 backlog，暂不派发 V0.5。

- 2026-11-29：HA/VRRP P1 补交后定向验收；CI #18 成功、PR #4 squash merge、main CI #19 五项成功，V0.4 DELIVERED。派发 V0.5 两新两升级，旧 P2 随版小修、不重复审计。

## 状态顺序
PLANNED → DISPATCHED → IN_DEVELOPMENT（有事实）→ READY → REVIEWING → ACCEPTED / CHANGES_REQUIRED → MERGED_PENDING_CI → DELIVERED。只按实际完整交付集中审查，非阻断 backlog 不拖慢交付。

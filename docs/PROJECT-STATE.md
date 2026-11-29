# NetOps 项目状态（唯一事实源）

更新：2026-11-29  
维护：架构师；工人不可自行修改本文件。

## 当前路线
- 全新 NetOps 仓库 ID `1475446073`。产品定位延续 [蓝图](../蓝图.md)：基于 27 图本地解析的独立合成拓扑教学、开放式硬核阶梯学习、自由画布和笔记、eNSP/EVE-NG 外部实验，不做网络协议/流量模拟器。
- V0.1 **DELIVERED**：[PR #1](https://github.com/nathanxiangang-web/NetOps/pull/1) 合并 `99966c67535055b8b221d7f4175e40836fca6806`，[main CI #3](https://github.com/nathanxiangang-web/NetOps/actions/runs/46149000425) 成功；13 课程/13 合成拓扑/78 步/5 级/49 topic ID/19 图标，52 单测/6 Chromium E2E。
- V0.2 **DELIVERED**：[PR #2](https://github.com/nathanxiangang-web/NetOps/pull/2) Ready 集中审查 head `387cade534ccc2b14a2dc1da9caf2f3fa9833381`；[PR CI #6](https://github.com/nathanxiangang-web/NetOps/actions/runs/46153062358) 5/5 成功且实核日志 57 单测/8 Chromium E2E。已 squash merge 业务 commit `ef7d419b64a70d629c1c25555ba5e3f550dcf022`，[main CI #7](https://github.com/nathanxiangang-web/NetOps/actions/runs/46158610841) 核实 5/5 任务完成 success。首屏紧凑、开放阶梯、完成/挑战回看、对象关系、画布离开保存/错误提示、13 课校订（5 实改、8 复核）、21 前后对照截图。未新增课程或换图标。详情 [交付报告](DELIVERY-V0.2.md)、[内容复核](CONTENT-REVIEW-V0.2.md)、[架构师 review](https://github.com/nathanxiangang-web/NetOps/pull/2#pullrequestreview-6098618470)。
- V0.2 验收依据：架构师实际抽查提交截图及关键源码、检查 CI 日志/任务；13 课遍历、视口尺寸及本地使用为工人记录，未独立启动网站、未获真实试学或取得原始 27 项，未验证所有外部实验。当前 12 guide-only 与 1 个 OpenSSL 有实测记录，无正式部署证据。
- 负责人优先产品 UI/交互/内容，不为普通蓝色图标许可文本缺失阻断或返工，保留来源真实记录；真实网络资料、密钥基本边界不变。只按完整交付版本集中审查，现有 CI 保持。
- V0.3 **CHANGES_REQUIRED（仅 MPLS 课 P1）**：依据 [V0.3 专业拓扑与可跟做实验计划](V0.3-PLAN.md)，从最新 main 建 `feat/netops-v0.3-topology-labs`，优先“图即实验、图即讲解”五门精品课 Ping/VLAN/静态路由/OSPF/MPLS。默认图布局保留区域和路径、避免网格化/绕线/交叉/过暗，修复旧缩放 +/- 反向、标题裁切、全屏控件和手机可读性；与实验设备、链路、接口、地址、命令及结果统一；旧课程入口和个人画布兼容。其余 8 课校订差异，更新 27 图通用知识覆盖缺口供后续扩课。坚持不模拟、不加后端、不重构，不为实机环境缺失阻断但如实标注。工人一次 Ready PR，不自行合并、不改本状态文档。
- V0.3 集中验收：[PR #3](https://github.com/nathanxiangang-web/NetOps/pull/3) head `be770eda8441db42ddb83b77581f1fdecac3b7d7`；[CI #10](https://github.com/nathanxiangang-web/NetOps/actions/runs/46166158765) 5/5 tasks success，实核 86 单测 / 9 Chromium E2E。通过专业拓扑、五课布局及交互的提交证据、缩放与学习进度改进；工人记录 13 课 / 78 步 / 26 挑战 / 19 图标、42 张前后对照截图及 27 解析覆盖矩阵。架构师实际抽查四张截图与关键源码，未独立启动网站，未获取全部原始解析，未实测 eNSP/EVE-NG。
- 唯一合并阻断：MPLS L3VPN 实验接口表、站点端点正反向验证、同网段 ping 不能证明隔离、RT 误导入机制错误、设备级故障注入/恢复不清；同属一项教学准确性修正。[架构师集中 review](https://github.com/nathanxiangang-web/NetOps/pull/3#pullrequestreview-6100920823) 给出精确范围。工人只在既有 PR #3 补一次修正提交（同步对应图、步骤、挑战及报告；guide-only 如实标注）；本次未合并。修正后仅核实该 P1 和现有 CI，其他课、UI 不重新审查。
- V0.4 候选：依据覆盖矩阵优先考虑高可用/VRRP、WAN/BGP 双出口选路及防火墙/ACL，以基础到企业场景的连贯实验推进；最终范围待 V0.3 DELIVERED 再冻结，不提前开发。
 
| 版本 | 状态 | 交付目标 |
|---|---|---|
| V0.1 | DELIVERED | 集成可运行学习 MVP，PR #1 / main CI #3 成功 |
| V0.2 | DELIVERED | [UI/交互与内容提升](V0.2-PLAN.md)，PR #2 / main CI #7 成功 |
| V0.3 | CHANGES_REQUIRED | [专业拓扑与五门可跟做实验](V0.3-PLAN.md)，PR #3 仅剩 MPLS 教学 P1 |
| V0.4+ | PLANNED | 试学反馈、27 解析知识点缺口、优质扩课与外部实证 |

## 历史
- 2026-11-28：废止旧模拟器路线、重建仓库，冻结基础蓝图；工人一次完成 V0.1，负责人调整优先级（图标来源记录非阻断），PR #1 合并并确认 CI，派发 V0.2。
- 2026-11-28：V0.2 提交 PR #2，集中产品体验验收通过，完成 squash merge 与 main CI 复核；发现默认拓扑网格弱化区域/链路阅读、实验与图地址不一、缩放按钮反向等可改项，均进入下一版，不反复审计。派发 V0.3。

- 2026-11-29：V0.3 PR #3 集中验收，CI 成功、拓扑/交互基本通过，发现 MPLS L3VPN 实验验证与 RT 理论一项 P1；保留当前 PR，要求一次定向修正，不发起全面复审或提前扩课。

## 状态顺序
PLANNED → DISPATCHED → IN_DEVELOPMENT（有事实）→ READY → REVIEWING → ACCEPTED / CHANGES_REQUIRED → MERGED_PENDING_CI → DELIVERED。只按实际完整交付集中审查，非阻断 backlog 不拖慢交付。

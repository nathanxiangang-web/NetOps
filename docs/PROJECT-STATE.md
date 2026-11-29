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
- V0.4 **CHANGES_REQUIRED（仅 HA/VRRP P1）**：[企业网络实战课程扩充计划](V0.4-PLAN.md)。从最新 main 建 `feat/netops-v0.4-enterprise-labs`，三门新课（BGP 基础、WAN 双上联、防火墙/ACL）+ 既有 VRRP/高可用升级，目标 16 门/16 合成图、九门达 V0.3 图即实验标准。依据 27 解析的高频主题和基础缺口优先打通 L3–L4 实战路线；保持 UI、图标、架构与本地数据兼容，不开发协议模拟器或后端。内容准确、通俗默认、专业进阶、配置/验证/故障恢复闭环，开放不锁关。一次完整 Ready PR，现有 CI，不为无实机或普通图标许可阻断。
- V0.4 集中验收：[PR #4](https://github.com/nathanxiangang-web/NetOps/pull/4) Ready head `4dae6b6bf3e8a6908f5b27758f161773d13755b5`，[CI #16](https://github.com/nathanxiangang-web/NetOps/actions/runs/46221924452) 5/5 success，实核日志 96 单测 / 11 Chromium E2E。16 课 / 16 图 / 96 步 / 32 挑战 / 6 路径 / 57 topic ID / 19 图标为提交记录；抽查四张课程截图和关键源码，BGP、WAN、Firewall 主体与企业路径/UI 通过，MPLS LAN 前置条件已补；未独立启动网站、未实测 eNSP/EVE-NG（15 guide-only，1 既有 OpenSSL verified）、未获原始解析或真实试学。
- 唯一合并阻断（同一 HA 实验问题）：同 /24 的 adm-pc 与 app-srv 不经 VRRP；须以跨网段业务和双向路径为证据、把同网段作为对照；两故障独立恢复基线；共享 L2 上游静态下一跳不保证自动切换，区分回程联动；纯 AR 转发并不要求会话同步，已有 TCP 不必然断。统一拓扑逻辑/物理连线、抢占延迟与挑战条件。详见 [架构师 review](https://github.com/nathanxiangang-web/NetOps/pull/4#pullrequestreview-6101317330)。保留 PR #4，一次定向修正后仅查 P1 和 CI，不重审其他三课；本次未合并。
- P2 非阻断 backlog：WAN 故障步骤高亮真正的 ISP-B 备路径；Firewall 测试服务启动、规则变更后新建连接（避免已有会话干扰）。后续课程小修，不在本 PR 扩大范围。
- V0.5+ **PLANNED**：IPv6/双栈、管理面与告警、STP 与其他示意课按知识矩阵/试学反馈安排，之后考虑移动专网、跨域、虚拟化等。未派工。
 
| 版本 | 状态 | 交付目标 |
|---|---|---|
| V0.1 | DELIVERED | 集成可运行学习 MVP，PR #1 / main CI #3 成功 |
| V0.2 | DELIVERED | [UI/交互与内容提升](V0.2-PLAN.md)，PR #2 / main CI #7 成功 |
| V0.3 | DELIVERED | [专业拓扑与五门可跟做实验](V0.3-PLAN.md)，PR #3 / main CI #13 成功 |
| V0.4 | CHANGES_REQUIRED | [企业网络实战课程扩充](V0.4-PLAN.md)，PR #4 仅 HA/VRRP 实验 P1 |
| V0.5+ | PLANNED | 试学反馈、27 解析知识点缺口、优质扩课与外部实证 |

## 历史
- 2026-11-28：废止旧模拟器路线、重建仓库，冻结基础蓝图；工人一次完成 V0.1，负责人调整优先级（图标来源记录非阻断），PR #1 合并并确认 CI，派发 V0.2。
- 2026-11-28：V0.2 提交 PR #2，集中产品体验验收通过，完成 squash merge 与 main CI 复核；发现默认拓扑网格弱化区域/链路阅读、实验与图地址不一、缩放按钮反向等可改项，均进入下一版，不反复审计。派发 V0.3。

- 2026-11-29：V0.3 PR #3 集中验收，CI 成功、拓扑/交互基本通过，发现 MPLS L3VPN 实验验证与 RT 理论一项 P1；保留当前 PR，要求一次定向修正，不发起全面复审或提前扩课。

- 2026-11-29：MPLS P1 补交后定向复核、CI #12 通过；PR #3 squash merge，main CI #13 五项成功，V0.3 DELIVERED。冻结并派发 V0.4 企业网络实战课扩充；不重审其他已通过项。

- 2026-11-29：V0.4 PR #4 集中验收，三门新课主体、UI/路径和 CI 成功；HA 实验验证设计存在一项 P1，要求一次定向修正后合并。其他非阻断事项入 backlog，暂不派发 V0.5。

## 状态顺序
PLANNED → DISPATCHED → IN_DEVELOPMENT（有事实）→ READY → REVIEWING → ACCEPTED / CHANGES_REQUIRED → MERGED_PENDING_CI → DELIVERED。只按实际完整交付集中审查，非阻断 backlog 不拖慢交付。

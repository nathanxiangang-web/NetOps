# NetOps 项目状态（唯一事实源）

更新：2026-11-28  
维护：架构师；工人不可自行修改本文件。

## 当前路线
- V0.1 **DELIVERED**：全新仓库 ID `1475446073`；[PR #1](https://github.com/nathanxiangang-web/NetOps/pull/1) 已 squash merge 至 main，业务交付 commit `99966c67535055b8b221d7f4175e40836fca6806`，[合并后 main CI #3](https://github.com/nathanxiangang-web/NetOps/actions/runs/46149000425) 已确认成功；未声称已部署或独立运行生产站点。
- [V0.1 PR CI #2](https://github.com/nathanxiangang-web/NetOps/actions/runs/46142656317) 5/5 任务成功、52 单测与 6 Chromium E2E 通过。工人报告清点 27 个输入条目，发布 13 门课、13 套独立合成拓扑、78 步、5 个能力层级、49 topic ID、1 个 OpenSSL 有实测记录/12 个仅指导。架构师抽查代码、课程截图与实际 CI 日志，未独立取得原始 27 张图或实机验证全部实验。
- 2026-11-28 负责人明确：不要安全过度，普通设备图标许可文本缺失不作发布阻断；保留 19 个现有蓝色图标，不为其返工，来源按 ASSETS 真实记录、不虚构授权。如后来明确存在权利限制再针对处理。保留真实生产网络资料/密钥不入库等基本边界，不增加安全治理流程。 [更新审查意见](https://github.com/nathanxiangang-web/NetOps/pull/1#pullrequestreview-6097992755) 替代此前图标阻断结论。
- V0.2 **DISPATCHED**：负责人要求优先产品 UI、交互、内容；按 [V0.2 学习体验提升计划](V0.2-PLAN.md) 从 main 建 `feat/netops-v0.2-learning-experience`，一次完成。聚焦课程首屏拓扑及讲解、开放的阶梯路径、个人画布体验、13 门课内容校订（重点 Ping/OSPF/MPLS）。不扩大课程数量、不重构、不开发模拟器/后端/账号。
- V0.2 验收：真实学习+画布操作的闭环、专业准确性、可读性、真实截图与现有 CI 通过；不重复审计非阻断细节。后续从实际产品试学中确定 V0.3。

| 版本 | 状态 | 交付目标 |
|---|---|---|
| V0.1 | DELIVERED | 集成可运行学习 MVP；PR #1 和 main CI #3 成功 |
| V0.2 | DISPATCHED | [产品 UI、交互与教学内容体验优化](V0.2-PLAN.md) |
| V0.3+ | PLANNED | 真实体验反馈、27 图知识缺口、外部实证与更多优质课程 |

## 历史
- 2026-11-28：废止旧模拟器路线、重建仓库并冻结 [基础蓝图](../蓝图.md)；工人一次集成交付 13 门课与画布。
- 2026-11-28：完成 V0.1 集中审查，PR CI 全绿；初步列图标来源证据为阻断。
- 2026-11-28：负责人调整优先级，撤销普通图标许可阻断、保留现有图标；PR #1 已合并，main CI #3 成功。治理与蓝图同步更新，派发 V0.2 学习体验提升。

## 状态顺序
PLANNED → DISPATCHED → IN_DEVELOPMENT（有事实）→ READY → REVIEWING → ACCEPTED / CHANGES_REQUIRED → MERGED_PENDING_CI → DELIVERED。只对完整版本集中审查，P2 backlog 不拖慢交付。

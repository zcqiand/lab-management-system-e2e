# 更新日志

格式照 `v<MAJOR>.<MINOR>.<PATCH>-<YYYYMMDD>`（tag 即放行：全量回归绿后打 tag）。

历史版本（tag 底账，明细见 git log）：

- `v0.1.1-20260923`（2026-09-23）— docs(e2e): ARCHITECTURE.md / e2e-runtime.md / function-tree.md 文档收口 + 3 spec 增补
- `v0.1.0-20260913`（2026-09-13）— docs(state): /handoff session.json（ADR-0033 阶段三收工归档）

## [Unreleased]

- test(session): AC-2 登出步骤 nextjs 分支改两步点击（2026-11-18 随 lab nextjs 用户菜单下拉化）——登出收进用户菜单后 `user-menu-logout` 初始不在 DOM，先点 `user-menu-trigger` 开菜单再点菜单项；react/vue 独立登出按钮 superset 直点不变。session.spec nextjs project 2 passed 实证。
- chore(rename): 系统显示名统一（suite 全家族批）——「实验室管理系统」→「建筑工程实验室管理系统」；「身份平台」名称位（标题/品牌/包描述/UI 标签）→「SaaS 多租户多应用身份平台」，行文短称保留。同批兄弟仓同节奏提交。

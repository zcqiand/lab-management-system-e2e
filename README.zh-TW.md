# 建築工程實驗室管理系統前端E2E一致性

[English](README.md) | [简体中文](README.zh-CN.md) | 繁體中文 | [日本語](README.ja.md)

同一套 Playwright 用例，引數化三個前端地址（react/vue/nextjs）——驗證三端互動、狀態與異常路徑對使用者不可區分（ADR-0030；lab 家族落地見 ADR-0033 階段三）。

本倉為《（書稿資訊待補）》案例（待補）的可執行配套工程，是書稿程式碼塊的 **source of truth**。

## 快速開始

```bash
npm install                 # 安装依赖（registry 走 npmmirror）
cp .env.example .env.local  # 填真值（fail-fast，禁兜底）
# 外部起好 4 个被测进程（nextjs:5201 真 API 后端 + rules:5214 浏览器直连后端 + react:5202 + vue:5203；另有 saas:5101 隐藏 IdP 依赖）+ migrate/seed 灌好的 PG 库
# 起服约定见 docs/conventions/e2e-runtime.md
npm run e2e                 # 三 project 各跑一遍同一套 spec
```

## 功能特性

按特性分點描述核心功能（見 `docs/functions/function-tree.md`）。

## 技術棧

| 技術 | 版本 |
| :--- | :--- |
| Playwright（@playwright/test） | ^1.63.0 |
| TypeScript | ^7.0.2 |

> 依賴版本與 `version-lock.json` 的 `version_lock` 一致，不引入 lock 外的庫。

## 配套書籍及章節對映

| 章 | 主題 | 對應原始檔 |
| :--- | :--- | :--- |
| （待補） | | |

## 快速連結

- [CLAUDE.md](CLAUDE.md) — 開發約定與編碼規範
- [系統架構.md](docs/ARCHITECTURE.md) — 結構 / 邊界 / 資料流 / 決策
- [功能規格.md](docs/functions/function-tree.md) — 功能名稱、描述與驗收標準
- [E2E 執行時約定](docs/conventions/e2e-runtime.md) — 起服清單 / env / 資料生命週期
- [未來開發計劃](PLAN.md) — 待辦與迭代方向
- [更新日誌](CHANGELOG.md) — 版本變更記錄

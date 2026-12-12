# 建築エンジニアリング実験室管理システム フロントエンド E2E 整合性

[English](README.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | 日本語

同一の Playwright テストケースを 3 つのフロントエンドアドレス（react/vue/nextjs）にパラメータ化し、3 実装間でインタラクション・状態・異常系パスがユーザーから区別できないことを検証します（ADR-0030。lab ファミリーでの展開は ADR-0033 フェーズ 3 参照）。

本リポジトリは『（書籍情報未定）』のケース（未定）向けの実行可能な付属プロジェクトであり、書籍コードブロックの **source of truth** です。

## クイックスタート

```bash
npm install                 # 依存インストール（registry は npmmirror 経由）
cp .env.example .env.local  # 実値を記入（fail-fast、フォールバック禁止）
# 外部で 4 つの被テストプロセスを起動（nextjs:5201 実 API バックエンド + rules:5214 ブラウザ直結バックエンド + react:5202 + vue:5203。別途 saas:5101 の隠れ IdP 依存あり）+ migrate/seed 済みの PG DB
# 起動規約は docs/conventions/e2e-runtime.md 参照
npm run e2e                 # 3 プロジェクトそれぞれで同一 spec を実行
```

## 機能

コア機能を特性ごとに箇条書きで記述します（`docs/functions/function-tree.md` 参照）。

## 技術スタック

| 技術 | バージョン |
| :--- | :--- |
| Playwright（@playwright/test） | ^1.63.0 |
| TypeScript | ^7.0.2 |

> 依存バージョンは `version-lock.json` の `version_lock` と一致しており、lock 外のライブラリは導入しません。

## 関連書籍と章マッピング

| 章 | テーマ | 対応ソースファイル |
| :--- | :--- | :--- |
| （未定） | | |

## クイックリンク

- [CLAUDE.md](CLAUDE.md) —— 開発規約とコーディング規範
- [システムアーキテクチャ](docs/ARCHITECTURE.md) —— 構造 / 境界 / データフロー / 意思決定
- [機能仕様](docs/functions/function-tree.md) —— 機能名・説明・受入基準
- [E2E ランタイム規約](docs/conventions/e2e-runtime.md) —— 起動チェックリスト / env / データライフサイクル
- [今後の開発計画](PLAN.md) —— TODO とイテレーションの方向性
- [更新履歴](CHANGELOG.md) —— バージョン変更記録

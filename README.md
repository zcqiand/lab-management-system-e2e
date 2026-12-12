# Construction Engineering Lab Management System Frontend E2E Consistency

English | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

One set of Playwright cases, parameterized over three frontend addresses (react/vue/nextjs) — verifying that interactions, states, and error paths are indistinguishable to the user across the three frontends (ADR-0030; for the lab family rollout see ADR-0033 Phase 3).

This repository is the runnable companion project for the case (TBD) of the book "(book info TBD)" and serves as the **source of truth** for the book's code blocks.

## Quick Start

```bash
npm install                 # Install dependencies (registry via npmmirror)
cp .env.example .env.local  # Fill in real values (fail-fast, no fallbacks)
# Start the 4 target processes externally (nextjs:5201 real API backend + rules:5214 browser-direct backend + react:5202 + vue:5203; plus a hidden saas:5101 IdP dependency) + a PG database loaded via migrate/seed
# For service startup conventions see docs/conventions/e2e-runtime.md
npm run e2e                 # Run the same spec once per project across the three projects
```

## Features

Describe the core features point by point (see `docs/functions/function-tree.md`).

## Tech Stack

| Technology | Version |
| :--- | :--- |
| Playwright (@playwright/test) | ^1.63.0 |
| TypeScript | ^7.0.2 |

> Dependency versions match the `version_lock` in `version-lock.json`; no libraries outside the lock are introduced.

## Companion Book and Chapter Mapping

| Chapter | Topic | Source files |
| :--- | :--- | :--- |
| (TBD) | | |

## Quick Links

- [CLAUDE.md](CLAUDE.md) — Development conventions and coding standards
- [System Architecture](docs/ARCHITECTURE.md) — Structure / boundaries / data flow / decisions
- [Function Spec](docs/functions/function-tree.md) — Feature names, descriptions, and acceptance criteria
- [E2E Runtime Conventions](docs/conventions/e2e-runtime.md) — Startup checklist / env / data lifecycle
- [Future Development Plan](PLAN.md) — Backlog and iteration direction
- [Changelog](CHANGELOG.md) — Version change history

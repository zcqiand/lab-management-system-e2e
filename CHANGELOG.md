# 更新日志

格式照 `v<MAJOR>.<MINOR>.<PATCH>-<YYYYMMDD>`（tag 即放行：全量回归绿后打 tag）。

历史版本（tag 底账，明细见 git log）：

- `v0.1.1-20260923`（2026-09-23）— docs(e2e): ARCHITECTURE.md / e2e-runtime.md / function-tree.md 文档收口 + 3 spec 增补
- `v0.1.0-20260913`（2026-09-13）— docs(state): /handoff session.json（ADR-0033 阶段三收工归档）

## [Unreleased]

- feat(ui-review): **截图审核 tour（批① lab 侧，saas e2e 同构回放）**——`ui-review/` 四件：gallery.ts（纯函数对照画廊，nextjs 基准列）+ manifest.json（25 页流程序 + receipts/contracts 两弹窗态）+ screenshot-tour.spec.ts（单测试函数 × 四 project；lab 登录模型=API 登录 + localStorage 预置 loginAndSeed，全程拦 `/api/auth/sso/authorize` 防 /login 自动 SSO 跳走；会话失效 fail-fast 不留假截图）+ playwright.screenshots.config.ts（globalSetup 复用主套件 purge+reseed+nextjs 暖机，workers 1）。截图落 `_work/screenshots/web/<stack>/`（过程件），globalTeardown 重建 `_work/screenshots/gallery.html`。非门禁件、不挂 fn-ID；runbook 见 docs/conventions/e2e-runtime.md §2.1。配套：tsconfig resolveJsonModule + ui-review include、E2E_ANGULAR_URL 进 env 三件、gallery.spec 单测 5×3 project。首航指纹：①config 60s timeout 对 25 页单函数不够→spec 内 setTimeout(600_000)；②angular 首航全白屏=lab-angular CJS 插件 interop 伤（修复在 app 仓同批 commit）；③angular angular.json 补 serve target :5212（Phase 1 骨架无 dev server，app 仓同批）；④nextjs CORS 白名单补 5212（app 仓同批）。兄弟仓同步清单：无（saas e2e 已同构落地）。
- fix(ci): **react/vue .env.local 补 VITE_SAAS_CLIENT_ID（2026-12-14 批③，ADR-0019 fail-fast 命中）**——e2e CI 写的前端 env 缺该键，react/vue LoginPage 模块初始化查 undefined 即 throw：react App.tsx eager import LoginPage→整 app 死（38 用例「元素找不到」），vue 懒加载仅 /login 死（3 用例）——run 49192584689 形状（91 passed / 41 failed 全 react+vue-login）实锤。本地 sim（fresh clone+npm ci+CI 同款 env）复现→补键后 2/2 绿定性。brothers 同步清单：无（CI-only）。
- fix(ci): **前端 gen:shared 步进 lab e2e CI（2026-12-14 批③，镜像 CT ci.yml 正典形状）**——nextjs/vue 的 orval 生成物 `src/api/endpoints/` 整目录 gitignored，e2e 全新克隆缺生成物：nextjs login 页 `Module not found: Can't resolve '@/api/endpoints/auth/auth'` 编译失败把 dev server 打进坏态（全路由 ~20.5s 500 波 + login 永久快速 500），vue vite `Pre-transform error` 同族；react 生成物 235 文件入库无此坑故不跑。Start 4 servers 前补 `npm run gen:shared`（nextjs+vue，依赖 shared/rules sibling 已 checkout）。run 49190686208 实锤。兄弟仓同步清单：contract-test（CI 已有 nextjs 同款步，无改动）。
- fix(ci): **saas IdP 基座进 lab e2e CI（REQ-2026-044 批③ 2026-12-14，镜像 CT CI 批② 正典形状）**——nextjs .env.example LAB_SAAS_* 指 :5101，REQ-2026-023 起登录代理 saas IdP，CI 无 IdP = globalSetup purge 登录 502 连红（dispatch 49183784061 实锤：migrate-db DATABASE_URL→PG_* 修复已生效 26 表灌库成功， purge 卡登录）。新增：saas shared+nextjs sibling checkout → saas_e2e scratch 库（uuid-ossp 显式启用）→ saas shared migrate+seed（DATABASE_URL 显式覆盖防 job 级 lab_e2e 串库，CT 49155092420 同指纹）→ saas-nextjs :5101 + /api/health healthcheck。dispatch 49183784061 根修。兄弟仓同步清单：contract-test（CI 已有同款基座，无改动）。
- test(report-workflow): 16 连红根修三连（2026-12-14 批③ e2e 复跑，三端 24/24 绿实证）——①首行断言竞态：`toBeVisible` 对「加载中…」占位行即真 + `textContent` 只读一次抢在数据水合前（nextjs 8 连红形状「行文本应含 WS-*：加载中...」）→ 改 `toContainText(/WS-…/)` 重试断言等真数据；②行锚过时：react 数据行已不带 `data-fn`（FlowStagePage 行级锚只剩查看详情/提交钮），`fnRows` 的容器后代臂 `[data-fn] tr` 把表头混进来且 DOM 序在前（56 次重试全命中表头）→ 三端锚位实测分歧落 `firstRow`：vue=行级 `fnRow`（ReportPhasePage TableRow :data-fn=i01），nextjs/react=容器内 `tbody tr`（表头在 thead 不混）；③act 锚翻转：react `M03.F05.I02` 现为行级「查看详情」（点它导航离页，act 永不发出）→ react act 走行级 `nextActionFn`（I07；「退回」钮无 data-fn 不致误点），批量勾选路径仅保留 vue。伴生取证：网络层无挂起（响应级 A/B 对照 200/total=25，此前 DBG「REQ 发出 RES 不回」为 dev 编译负载伪影）。
- test(ui-parity): AC-1 合同表头期望 委托日期→签订日期（2026-12-12 用户裁定三端对齐收尾）——nextjs/vue 已落地裁定，react 为漂移端（app 侧随批补齐 src/features/contracts/ContractsList.tsx 表头+表单 label）；字段线名 entrustedDate 三端不变。
- chore: techreq/report-workflow DEBUG-PROBE 取证块拆除 + `_netprobe`/`_rw-copy` 临时 spec 删除（根因收口件）。
- test(dict-crud): 两级树 helper 重写（2026-12-12 码表页左树两级化适配）+ nextjs 水合重挂竞态等待（SSR 首屏树带数据→hydration 重挂清空→重灌，等计数非零且稳定再分派）；三端 9/9 绿。
- fix(test): login.spec AC-2 配套——nextjs 登录页 state mismatch 分支 StrictMode 重入回归根修在 app 仓（lab-nextjs 同批 commit），e2e 侧 nextjs 3/3 绿实证。

- test(session): AC-2 登出步骤 nextjs 分支改两步点击（2026-11-18 随 lab nextjs 用户菜单下拉化）——登出收进用户菜单后 `user-menu-logout` 初始不在 DOM，先点 `user-menu-trigger` 开菜单再点菜单项；react/vue 独立登出按钮 superset 直点不变。session.spec nextjs project 2 passed 实证。
- chore(rename): 系统显示名统一（suite 全家族批）——「实验室管理系统」→「建筑工程实验室管理系统」；「身份平台」名称位（标题/品牌/包描述/UI 标签）→「SaaS 多租户多应用身份平台」，行文短称保留。同批兄弟仓同节奏提交。
- test(techreq): techreq-crud nextjs 分支创建流重锚（2026-12-14 REQ-2026-044 批③ e2e 复跑定性）——(a) rules POST dup 预查按 9 键（三段键+6 变体列，REQ-2026-043 语义），固定选首项变体撞种子行 400 → 检测参数随机抽+保存失败换参重试；(b) rules DELETE 只删 '' 哨兵行（sentinelWhere，变体族保留）→ 四码表全部不选建哨兵行；(c) nextjs 二级树 toggleExpand 是开关 → `li:has(> button)` 读展开态防收起；行可见改走「点子树标准节点落 (obj,std) 双过滤键」。
- test(data-entry): data-entry 录入控件双形态适配（2026-12-14 批③复跑定性，非批回归）——DynamicFormRenderer 双路（ADR-0056 schema 派发）：plain=无 interface 绑定通用采集卡（placeholder 录入检测结果）；schema=绑定专属卡（input[aria-label=第 N 行 …]，值存 record.data）。种子 pi_interfaces 播种覆盖扩张（R 批，2026-11-30~12-02）后 data_entry 面实际全走 schema 形态（批②期间 e2e-batch2-run.log 已同形状红，nextjs+react 同实锤）——findEntryControl 双形态分派+轮询等待，schema 路径按 aria-label 回读，plain 路径保留作三端回退（vue 未接 schema 时仍走旧路）。

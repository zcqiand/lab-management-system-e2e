// M95.F02.I11 Summary 用例（覆盖 BASE M05.F01 现状面）。已查实三端锚（2026-09-22 recon，
// 2026-12-14 批③复跑对齐更新）：
//   - react/vue=[data-fn="M05.F01.I01"] 汇总表（react/nextjs 真 <table>、vue [role=table]）；
//   - **nextjs I01 已整体退役（2026-11-28 用户指令：汇总表+见证取样跟踪下线，只留
//     核心指标 I03+任务状态 I04；nextjs 仓 9577089）**——AC-1 按端分叉：nextjs 断言
//     退役面（I01 锚不存在 + 仪表盘指标在位），react/vue 断言汇总表；
//   - 汇总表列头由后端 data.columns 动态渲染（三端同构）——禁逐字列头，断言表头/行在位；
//   - 统计面分歧：react/vue=[data-fn="M05.F01.I02"] 统计卡 grid（合同数/接样数/样品数/
//     待办任务/按状态分布）；nextjs=I02 仪表盘容器 + I03 指标卡（data-testid=dashboard-metrics）
//     + I04 漏斗（data-testid=dashboard-funnel）——按 project 分叉断言；
//   - 禁数字 parity 断言：跨端数字不同源，只断结构与在位性。
// 偏离登记（2026-09-22 实测，对 brief 骨架的增补，均沿家族先例）：
//   ① 原 installCorsBridge 测试缝已删（2026-09-22 CORS 治本：lab-nextjs
//     src/middleware.ts 落地 LAB_CORS_ALLOWED_ORIGINS，跨源直连不再被拦）。
//   ② 表 DOM 形态三分——vue Table 原语 shadcn 迁移后**故意 div-based**（Table.vue:5-7
//     注释查实：role=table/row/columnheader/cell，无 <table>/<thead>/<tbody> 元素），
//     brief 骨架的 page.locator("table")+thead th+tbody tr 对 vue 恒 0。改 I01 容器内
//     「真 table ∪ [role=table]」union + 「th ∪ [role=columnheader]」+「tbody tr ∪
//     含 [role=cell] 的 [role=row]」superset（report-workflow stageTable 同款先例）。
//   ③ spec 局部 timeout 放宽 90s——vue vite dev 冷编译首导航可超 config 默认 30s
//     （波1/Task1 同款先例，report-workflow 偏离登记⑥），本文件级放宽吸收。
import { test, expect, type Page } from "@playwright/test";
import { loginAndSeed, armNativeDialogAccept } from "./helpers";

test.setTimeout(90_000); // 偏离登记③（vue 冷编译，spec 局部不动全局）

test.beforeEach(async ({ page, request }) => {
  await armNativeDialogAccept(page);
  // CORS 治本（2026-09-22）：原 installCorsBridge 已删，跨源直连 :5201 由后端中间件放行。
  await loginAndSeed(page, request);
  await page.goto("/summary");
});

/** I01 汇总表定位（偏离登记②）：react/nextjs=真 <table>，vue=[role="table"] div——
 *  锚 I01 容器内双路 union，.first() 按 DOM 序取（本页仅此一表，序唯一）。 */
function summaryTable(page: Page) {
  return page
    .locator('[data-fn="M05.F01.I01"] table, [data-fn="M05.F01.I01"] [role="table"]')
    .first();
}

/** 汇总表数据行 superset（偏离登记②）：tbody tr（react/nextjs）∪ 含 [role=cell] 的
 *  [role=row]（vue 数据行；表头行只含 [role=columnheader]，天然排除）。 */
function dataRows(table: ReturnType<Page["locator"]>) {
  return table.locator('tbody tr, [role="row"]:has([role="cell"])');
}

test("AC-1 /summary 汇总表结构与种子行在位 M95.F02.I11 覆盖 M05.F01.I01", async ({ page }) => {
  if (test.info().project.name === "nextjs") {
    // nextjs I01 退役（2026-11-28 用户指令）：断言退役面——I01 锚不存在，
    // 仪表盘指标/漏斗在位（退役后页面唯一活体）。
    await expect(page.locator('[data-fn="M05.F01.I01"]')).toHaveCount(0);
    await expect(page.locator('[data-fn="M05.F01.I02"]')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('[data-testid="dashboard-metrics"]')).toBeVisible();
    return;
  }
  await expect(page.locator('[data-fn="M05.F01.I01"]')).toBeVisible({ timeout: 15_000 });
  // 列头动态渲染：断言表头单元格非空 + 至少一行数据（结构性断言，禁逐字列头/禁计数）
  const table = summaryTable(page);
  await expect(table.locator('th, [role="columnheader"]').first()).toBeVisible({ timeout: 15_000 });
  await expect(dataRows(table).first()).toBeVisible({ timeout: 15_000 });
  // 种子行可见（spec §3.2：commissionCode 行）：首行含接样单号前缀 WS-2026-（结构性，禁逐字列头/禁计数）
  await expect(dataRows(table).first()).toContainText(/WS-2026-/, { timeout: 15_000 });
});

test("AC-2 统计面在位：卡/漏斗 superset M95.F02.I11 覆盖 M05.F01.I02", async ({ page }) => {
  if (test.info().project.name === "nextjs") {
    await expect(page.locator('[data-fn="M05.F01.I02"]')).toBeVisible({ timeout: 15_000 }); // 仪表盘容器
    await expect(page.locator('[data-testid="dashboard-metrics"]')).toBeVisible(); // I03 指标卡
    await expect(page.locator('[data-testid="dashboard-funnel"]')).toBeVisible();  // I04 漏斗
    await expect(page.getByText("今日试验总数")).toBeVisible();
    return;
  }
  const cards = page.locator('[data-fn="M05.F01.I02"]'); // react/vue 统计卡 grid
  await expect(cards).toBeVisible({ timeout: 15_000 });
  await expect(cards.getByText("合同数")).toBeVisible();
  await expect(cards.getByText("接样数")).toBeVisible();
  await expect(cards.getByText("样品数")).toBeVisible();
});

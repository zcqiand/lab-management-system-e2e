// M95.F02.I06 技术要求 CRUD（覆盖 BASE M06.F06，/inspection-technical-requirements）。
// 锚对齐功能树（2026-11-02）：I01=列表、I02=详情 GET、I03=创建、I04=更新、I05=删除。
// 已登记分歧（三种同源实现）：
//   - react/vue：平铺 <Table>（tbody tr），radix Select 表单（含「未选择」哨兵）；
//   - nextjs：TwoLevelObjectStandardTree 二级树（检测项目→检测标准，aside 按钮）+
//     ul[data-testid] li 拖拽行，ConfirmModal 原生 select 表单，删除走原生 confirm。
// 行数据形状差异由 installTechReqShapeAdapter 在测试缝桥接（后端保持契约裸数组）。
// spec 不分叉：superset 行定位 + 「字段存在才填」同一代码路径三分端。
import { test, expect, type Locator, type Page } from "@playwright/test";
import {
  loginAndSeed,
  armNativeDialogAccept,
  confirmDeletion,
  uniqueCode,
  formDialog,
  pickFirstSelectOption,
  fillByLabel,
  fillByLabelIfPresent,
  installRefShapeAdapters,
} from "./helpers";
import { requireE2eEnv } from "../src/env";

/** rules 直连 base（批③ ADR-0061 后 M06/M04 端点浏览器直连 rules，
 *  契约键 VITE_LAB_RULES_API_URL=5214；e2e 侧真码取数走同一 base）。 */
function rulesBase(): string {
  return requireE2eEnv("E2E_RULES_API_URL");
}

/** 从 rules standards 列表取真判定标准码。
 *  rules POST 判定标准带 FK（tech_req_judgment_standard_fk，2026-12-14 react
 *  探针实锤：伪码 500 FK violation）——伪码策略退役，改取 seed 真码。
 *  token 读法双键：react/vue=lab.accessToken、nextjs=lab.token（本 helper 只被
 *  react/vue 分支调用）。 */
async function pickRealStandardCode(page: Page): Promise<string> {
  const token = await page.evaluate(
    () =>
      window.localStorage.getItem("lab.accessToken") ??
      window.localStorage.getItem("lab.token") ??
      "",
  );
  const res = await page.request.get(`${rulesBase()}/api/inspection/standards?page=1&pageSize=500`, {
    headers: { authorization: `Bearer ${token}` },
  });
  const body = (await res.json()) as { items?: Array<{ code?: string }> };
  const codes = (body.items ?? [])
    .map((s) => s.code ?? "")
    // 路径安全过滤：std 是 DELETE URL 的第三段（/obj/param/std），含 "/" 的码
    // （GB/T xxx）会把路径拆成四段 → 404（2026-12-14 react AC-3 NET 实锤）
    .filter((c) => c && !/[/?#%]/.test(c));
  if (codes.length === 0) throw new Error("standards 列表无路径安全码，无法取真判定标准码");
  // 随机取（前 60 个内）：撞 (obj,param,std) 既有行时换码重试，避免固定码必撞
  return codes[Math.floor(Math.random() * Math.min(codes.length, 60))]!;
}

// AC 用例要完整开关弹窗两三轮（dev 编译下首个请求可达数秒，重载/冷路由更甚）——
// 全局 30s 预算在序列尾部必爆（2026-11-02 react techreq AC-3 Test timeout 实证：
// revealRows+createRow+两段 15s 断言 >30s）。data-entry.spec 同款先例，spec 局部
// 放宽，不动全局。
test.setTimeout(90_000);

const CONTAINER = '[data-fn="M06.F06.I01"]';
/** superset 行：react 表格行 vs vue div[role=row]（shadcn 迁移后无 tr 元素，
 *  且行级不带 data-fn——仅容器 I01，已登记分歧）vs nextjs 树右列 li 行。
 *  「行内不含 columnheader」排除表头行（react/nextjs 表头在 thead，本就不配）。 */
const ROWS =
  'tbody tr, [role="row"]:not(:has([role="columnheader"])), [data-testid$="-list"] li';

test.beforeEach(async ({ page, request }) => {
  await armNativeDialogAccept(page);
  await installRefShapeAdapters(page);
  await loginAndSeed(page, request);
  await page.goto("/inspection-technical-requirements");
  await expect(page.locator(CONTAINER).first()).toBeVisible({ timeout: 15_000 });
});

/** nextjs 二级树需选检测项目→检测标准右列才出数据（react/vue 平铺表格无此步，
 *  aside 不存在时跳过）。返回的行定位器由调用方断言可见。
 *  返回值：展开选中的标准 code（createRow 用它判「对象×标准」挂链）。 */
async function revealRows(page: Page): Promise<{ stdCode: string }> {
  const objBtn = page.locator(`${CONTAINER} aside button`).first();
  // 树是异步渲染的：count() 快照在首帧常为 0（2026-09-13 probe3 nextjs 实证：
  // 对象列表未回来时 count=0 直接跳过整块 → 行断言必红），waitFor 等它出现
  await objBtn.waitFor({ state: "visible", timeout: 10_000 }).catch(() => {
    // react/vue 平铺表格无 aside（已登记分歧）
  });
  let stdCode = "";
  if ((await objBtn.count()) > 0) {
    await objBtn.click();
    // 二级标准节点同样异步（「加载中...」先渲染）
    const stdBtn = page.locator('[data-testid^="standard-"]').first();
    await stdBtn.waitFor({ state: "visible", timeout: 10_000 }).catch(() => {
      // 无二级标准节点：行断言会按本端实际形态裁决
    });
    if ((await stdBtn.count()) > 0) {
      stdCode = ((await stdBtn.getAttribute("data-testid")) ?? "").slice(
        "standard-".length,
      );
      await stdBtn.click();
    }
  }
  await expect(page.locator(ROWS).first()).toBeVisible({ timeout: 15_000 });
  return { stdCode };
}

/** 唯一行锚（2026-12-14 批③复跑对齐）：三端「上限」列都原样渲染数值进行文本——
 *  唯一小数当行指纹。替代已退役的「牌号唯一码」策略：nextjs 四字段 2026-11-14
 *  下拉化（DictSelect，只能选字典现有项），自由文本唯一牌号不再可行。
 *  尾位非 0：上限存 Number(marker)（"183.590"→183.59），行文本按存储值渲染，
 *  尾 0 指纹 hasText 对不上（2026-12-14 react AC-2 实锤）。 */
function uniqueMax(): string {
  const d = Math.floor(Math.random() * 9) + 1;
  const m = Math.floor(Math.random() * 10);
  const c = Math.floor(Math.random() * 9) + 1;
  return `183.${d}${m}${c}`;
}

/** 随机选一个非占位 option（value 非空才算真选项）。下拉不存在或全占位时
 *  返回 false 不抛——码表字段（牌号等）可能无覆盖，属合法形态。 */
async function pickRandomOption(
  page: Page,
  scope: Locator,
  label: string,
): Promise<boolean> {
  const sel = scope.locator(`select[aria-label="${label}"]`).first();
  if ((await sel.count()) === 0) return false;
  const options = sel.locator("option");
  const n = await options.count();
  const real: string[] = [];
  for (let i = 0; i < n; i++) {
    const v = await options.nth(i).getAttribute("value");
    if (v) real.push(v);
  }
  if (real.length === 0) return false;
  await sel.selectOption(real[Math.floor(Math.random() * real.length)]);
  return true;
}

/** 打开新建弹窗并创建一条带唯一「上限」指纹的技术要求。
 *  nextjs 流程（2026-12-14 复跑定性）：树列表按 (选中标准, 选中项目) 双键过滤，
 *  弹窗判定标准取 openCreate 时的 selectedStandard（新建时不重选）。行按
 *  (obj, std) 建在树选中的子树上（任一有标准节点的对象都合格——挂链对象 48 个，
 *  不必要求 specs 覆盖）。
 *  react/vue 流程（2026-12-14 批③复跑定性，两条后端语义钉死形状）：
 *  1) rules POST 判定标准带 FK（tech_req_judgment_standard_fk）——伪码 500
 *     FK violation（2026-12-14 探针实锤），判定标准改填 standards 列表真码；
 *  2) 四码表全空 → '' 哨兵行：rules DELETE 只删哨兵行（sentinelWhere，变体族
 *     保留——REQ-2026-043 I-1 终审语义），带 variant 行 UI 删不掉（AC-3 必红）。
 *  撞 (obj,param,std) 既有行 → dup 400「技术要求已存在」弹窗停留 → 关掉换
 *  随机标准码重试（上限 4 次）。 */
async function createRow(page: Page, marker: string): Promise<void> {
  const isNextjs = test.info().project.name === "nextjs";
  if (!isNextjs) {
    for (let attempt = 0; attempt < 4; attempt++) {
      await page.locator('[data-fn="M06.F06.I03"]').first().click();
      const dialog = formDialog(page);
      await expect(dialog.first()).toBeVisible();
      await pickFirstSelectOption(page, dialog, "检测项目");
      await pickFirstSelectOption(page, dialog, "检测参数");
      // 判定标准=seed 真码（伪码 500，见 doc #1）；空串会让 DELETE URL 尾段为空
      await fillByLabelIfPresent(dialog, "判定标准", await pickRealStandardCode(page));
      // 四码表（牌号/型号/等级/规格）全部不填：建 '' 哨兵行（见 doc #2）
      await fillByLabelIfPresent(dialog, "上限", marker);
      await dialog.getByRole("button", { name: "保存", exact: true }).first().click();
      // 成功判据=弹窗消失（react/vue 保存成功自动关）；失败（dup/FK）弹窗停留
      const closed = await dialog
        .first()
        .waitFor({ state: "hidden", timeout: 5000 })
        .then(() => true)
        .catch(() => false);
      if (closed) return;
      await dialog
        .getByRole("button", { name: /取消|关闭/ })
        .last()
        .click();
      await expect(dialog.first()).toBeHidden({ timeout: 5000 });
    }
    throw new Error("连续 4 次建行未成功（dup 400 / FK 校验未过）——检测项目×参数×标准无空哨兵位");
  }

  const objBtns = page.locator(`${CONTAINER} aside button[data-testid^="object-"]`);
  const objCount = await objBtns.count();
  for (let i = 0; i < objCount; i++) {
    const btn = objBtns.nth(i);
    const objCode = ((await btn.getAttribute("data-testid")) ?? "").slice(
      "object-".length,
    );
    // toggleExpand 是开关不是单向展开（revealRows 已点开过首个对象）——盲目点击
    // 会把已展开的收起。先读展开态：子 ul 只在 isOpen 时渲染，无 ul=收起。
    const li = page
      .locator(`li:has(> button[data-testid="object-${objCode}"])`)
      .first();
    if ((await li.locator("ul").count()) === 0) {
      await btn.click();
      // 子树标准异步加载（standardsByObject 未决时渲染「加载中」行）
      await li.locator("ul").waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
    }
    // 该子树有任一标准节点就选它：点击同时落 selectedStandard+selectedObject
    // （两个列表过滤键），新行建在这对 (obj, std) 上必然可见
    const stdBtn = li.locator('button[data-testid^="standard-"]').first();
    if ((await stdBtn.count()) === 0) continue;
    await stdBtn.click();
    const objSelSel = 'select[aria-label="检测项目"]';
    let created = false;
    for (let attempt = 0; attempt < 4 && !created; attempt++) {
      await page.locator('[data-fn="M06.F06.I03"]').first().click();
      const dialog = formDialog(page);
      await expect(dialog.first()).toBeVisible();
      const objSel = dialog.locator(objSelSel).first();
      await objSel.selectOption(objCode);
      const hasParam = await pickRandomOption(page, dialog, "检测参数");
      if (!hasParam) {
        // 检测参数必填且该对象无可选项：关弹窗换下一个对象
        await dialog
          .getByRole("button", { name: /取消|关闭/ })
          .last()
          .click();
        await expect(dialog.first()).toBeHidden({ timeout: 5000 });
        break;
      }
      // 四码表（规格/型号/等级/牌号）全部不选：建 '' 哨兵行——rules DELETE
      // 只删哨兵行，带 variant 的行删不掉（createRow doc 注释 #2）
      await fillByLabelIfPresent(dialog, "上限", marker);
      await dialog.getByRole("button", { name: "保存", exact: true }).first().click();
      // 成功判据=弹窗消失；「技术要求已存在」（同参数哨兵撞种子行）时弹窗仍在
      // ——关掉换参数重试
      const closed = await dialog
        .first()
        .waitFor({ state: "hidden", timeout: 5000 })
        .then(() => true)
        .catch(() => false);
      if (closed) {
        created = true;
        break;
      }
      await dialog
        .getByRole("button", { name: /取消|关闭/ })
        .last()
        .click();
      await expect(dialog.first()).toBeHidden({ timeout: 5000 });
    }
    if (created) return;
  }
  throw new Error("没有找到可建行又可删行的检测项目");
}

test("AC-1 技术要求列表渲染 seed 行 M95.F02.I06 覆盖 M06.F06.I01", async ({ page }) => {
  await revealRows(page);
});

test("AC-2 新建技术要求：保存成功、行数增长 M95.F02.I06 覆盖 M06.F06.I03", async ({ page }) => {
  await revealRows(page);
  const marker = uniqueMax();
  await createRow(page, marker);
  // 唯一「上限」指纹定位新行（三端共享真后端串行跑，计数断言会被其他 project 的写入污染）
  await expect(page.locator(ROWS).filter({ hasText: marker }).first()).toBeVisible({
    timeout: 15_000,
  });
});

test("AC-3 删除技术要求：确认后行数回落 M95.F02.I06 覆盖 M06.F06.I05", async ({ page }) => {
  await revealRows(page);
  const marker = uniqueMax();
  await createRow(page, marker);
  const mine = page.locator(ROWS).filter({ hasText: marker }).first();
  await expect(mine).toBeVisible({ timeout: 15_000 });
  // 删掉刚建的那条（上限指纹唯一）：行内 I05，确认（原生 confirm 已预挂 accept）
  await mine.locator('[data-fn="M06.F06.I05"]').click();
  await confirmDeletion(page);
  await expect(page.locator(ROWS).filter({ hasText: marker })).toHaveCount(0, {
    timeout: 15_000,
  });
});

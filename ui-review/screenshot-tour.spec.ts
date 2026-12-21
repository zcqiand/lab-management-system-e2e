// 截图审核 tour（批①，设计 2026-12-21 §5.2；saas e2e 同构回放，登录模型差异见下）。
// 单测试函数 × 四 project。manifest 只收路由级页面；slug==="login" 特殊处理。
// 会话失效守卫：落回 /login 即 fail-fast（设计 Review Focus 2），不留假截图。
// 截图只落 _work/screenshots/web/<stack>/（过程件，gitignore）。非门禁件、不挂 fn-ID。
//
// lab 与 saas 的登录差异：三前端 /login 是 SSO orchestrator（无密码表单），会话
// 用 API 登录 + localStorage 预置（tests/helpers loginAndSeed，同主套件约定）。
// /login 截图前挂 authorize abort（session.spec 先例：模拟「无用户交互不发 code」，
// 否则 /login 挂载即自动 SSO roundtrip 跳去 saas IdP，截不到本仓登录页）。
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { test, type Page } from "@playwright/test";
import { loginAndSeed } from "../tests/helpers";
import manifestJson from "./manifest.json";
import type { ManifestPage, ManifestStep } from "./gallery";

const SHOTS_ROOT = resolve(__dirname, "../_work/screenshots/web");

/** goto 后的两段退化等待（设计 Review Focus 1）：networkidle 尽等，锚可见兜底，
 *  都超时也照截——宁可晚截不截白屏，白屏由画廊人工审发现。 */
async function settle(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
  await page
    .locator("main, [data-fn]")
    .first()
    .waitFor({ state: "visible", timeout: 10_000 })
    .catch(() => {});
}

async function shot(page: Page, dir: string, file: string): Promise<void> {
  await page.screenshot({ path: resolve(dir, file), fullPage: true });
}

async function shotPage(page: Page, dir: string, p: ManifestPage): Promise<void> {
  await page.goto(p.route);
  await settle(page);
  if (page.url().includes("/login")) {
    throw new Error(`会话失效，中止截图（见 ${p.slug}）`);
  }
  await shot(page, dir, `${p.slug}.png`);
}

/** 声明式状态步执行器：click/fill 的 target 均为 data-fn 值（设计 §3 锚纪律）。 */
async function applyStep(page: Page, s: ManifestStep): Promise<void> {
  if (s.click !== undefined) {
    await page.click(`[data-fn="${s.click}"]`);
  } else if (s.goto !== undefined) {
    await page.goto(s.goto);
    await settle(page);
  } else if (s.press !== undefined) {
    await page.keyboard.press(s.press);
  } else if (s.fill !== undefined) {
    await page.fill(`[data-fn="${s.fill.selector}"]`, s.fill.value);
  }
}

test("screenshot tour", async ({ page, request }, testInfo) => {
  // lab manifest 25 页（saas 8 页），单测试函数整轮跑：60s 默认档不够，
  // 首航实证 60s 整体超时把 goto 一并掐断（ERR_ABORTED）——放宽到 600s
  test.setTimeout(600_000);
  const stackDir = resolve(SHOTS_ROOT, testInfo.project.name);
  mkdirSync(stackDir, { recursive: true });

  // 整个 tour 全程拦 SSO authorize（session.spec probe5/6/8/11 三机制先例）：
  // /login 截图不被跳走；中途会话失效时页面落 /login 并停留 → 会话守卫能接住
  await page.route(/\/api\/auth\/sso\/authorize/, (r) => r.abort());

  // 登录页（未登录态）——manifest 首项 slug=login
  await page.goto("/login");
  await settle(page);
  await shot(page, stackDir, "login.png");

  // 整个 tour 只登录一次：API 登录 + localStorage 预置（lab 登录模型，无密码表单）
  await loginAndSeed(page, request);

  for (const p of manifestJson.pages) {
    if (p.slug === "login") continue;
    await shotPage(page, stackDir, p);
    for (const st of p.states) {
      await page.goto(p.route); // 每状态前复位页面
      await settle(page);
      for (const s of st.steps) {
        await applyStep(page, s);
      }
      await settle(page);
      await shot(page, stackDir, `${p.slug}__${st.key}.png`);
    }
  }
});

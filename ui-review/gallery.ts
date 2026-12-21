// 截图审核对照画廊生成器（批①，设计 docs/superpowers/specs/2026-12-21-frontend-screenshot-review-design.md §5.3）。
// 纯函数拼 HTML：行=功能页（状态行缩进其下），列=栈（基准在最前），缺格显「缺」。
// 截图命名=功能子项编号+序号（2026-12-21 人裁：M03.F01.I03-01.png，未挂编号页回退 slug）；
// gallery.html 落 _work/screenshots/，截图相对路径 web/<stack>/<file>；正式件分发进各栈仓
// docs/screenshots/（copyShotsToRepos）。非门禁件。
import { existsSync, readdirSync, copyFileSync, mkdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";

export interface ManifestStep {
  click?: string;
  goto?: string;
  press?: string;
  fill?: { selector: string; value: string };
}

export interface ManifestState {
  key: string;
  /** 状态截图命名桩（子项编号+序号，如 M03.F01.I03-01）；缺省回退 `${page.slug}__${key}` */
  id?: string;
  label: string;
  steps: ManifestStep[];
}

export interface ManifestPage {
  route: string;
  name: string;
  slug: string;
  /** 页面截图命名桩（子项编号+序号，如 M03.F01.I01-01）；缺省回退 slug（树未挂编号的页不编造 ID） */
  id?: string;
  states: ManifestState[];
}

export interface ManifestJson {
  pages: ManifestPage[];
}

export interface GalleryInput {
  /** 列序即渲染列序，基准在前 */
  stacks: string[];
  baseline: string;
  pages: ManifestPage[];
  /** stack -> 命名桩（pageShotStem/stateShotStem）-> 截图文件名 */
  shots: Record<string, Record<string, string[]>>;
  generatedAt: string;
}

/** web 截图根相对 gallery.html 的路径前缀（gallery.html 在 _work/screenshots/ 下） */
const WEB_DIR_PREFIX = "web";

/** 页面截图文件名桩：子项编号+序号优先，未挂编号回退 slug */
export function pageShotStem(p: ManifestPage): string {
  return p.id ?? p.slug;
}

/** 状态截图文件名桩：状态子项编号+序号优先，回退 `${slug}__${key}`（旧形状兼容） */
export function stateShotStem(p: ManifestPage, st: ManifestState): string {
  return st.id ?? `${p.slug}__${st.key}`;
}

function esc(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** 单格：有图出缩略图（相对路径，点击看全图），无图出「缺」 */
function cell(stack: string, files: string[] | undefined): string {
  if (!files || files.length === 0) return `<td class="miss">缺</td>`;
  const shots = files
    .map(
      (f) =>
        `<a href="${WEB_DIR_PREFIX}/${esc(stack)}/${esc(f)}" target="_blank"><img src="${WEB_DIR_PREFIX}/${esc(stack)}/${esc(f)}" alt="${esc(f)}" loading="lazy"></a>`,
    )
    .join("");
  return `<td>${shots}</td>`;
}

function buildMobilePlaceholder(): string {
  // 批②（android）/ 批③（miniprogram）接入；RN/flutter 待 native 面补挂（设计 §2 非目标）
  const rows: Array<[string, string]> = [
    ["android（基准）", "批② 接入"],
    ["react-native", "待 native 工程面补挂"],
    ["flutter", "待 native 构建线人裁"],
    ["miniprogram", "批③ 接入"],
  ];
  return `
  <section>
    <h2>移动端（基准 android）</h2>
    <table class="mobile">
      <tr><th>栈</th><th>状态</th></tr>
      ${rows.map(([s, t]) => `<tr><td>${esc(s)}</td><td class="miss">${esc(t)}</td></tr>`).join("\n")}
    </table>
  </section>`;
}

export function buildGallery(input: GalleryInput): string {
  const header = `<tr><th>功能页</th><th>路由</th>${input.stacks
    .map((s) => `<th${s === input.baseline ? ' class="baseline"' : ""}>${esc(s)}</th>`)
    .join("")}</tr>`;

  const rows = input.pages
    .map((p) => {
      const main = `<tr class="page-row"><td>${esc(p.name)}</td><td class="mono">${esc(p.route)}</td>${input.stacks
        .map((s) => cell(s, input.shots[s]?.[pageShotStem(p)]))
        .join("")}</tr>`;
      const states = p.states
        .map(
          (st) =>
            `<tr class="state-row"><td>└ ${esc(st.label)}</td><td class="mono">${esc(p.route)}</td>${input.stacks
              .map((s) => cell(s, input.shots[s]?.[stateShotStem(p, st)]))
              .join("")}</tr>`,
        )
        .join("\n");
      return [main, states].filter(Boolean).join("\n");
    })
    .join("\n");

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>前端截图审核画廊</title>
<style>
  :root { color-scheme: light dark; }
  body { font-family: system-ui, sans-serif; margin: 16px; background: #f8fafc; color: #0f172a; }
  h1 { font-size: 1.3rem; } h2 { font-size: 1.1rem; margin-top: 2rem; }
  .meta { color: #64748b; font-size: .85rem; }
  table { border-collapse: collapse; width: 100%; background: #fff; }
  th, td { border: 1px solid #e2e8f0; padding: 6px 10px; vertical-align: top; }
  th { background: #f1f5f9; text-align: left; }
  th.baseline { background: #dbeafe; }
  td.miss { color: #cbd5e1; text-align: center; }
  td.mono, .mono { font-family: ui-monospace, monospace; font-size: .8rem; }
  tr.state-row td { background: #f8fafc; font-size: .85rem; }
  img { max-width: 240px; max-height: 180px; display: block; border: 1px solid #e2e8f0; }
  a:hover img { outline: 2px solid #3b82f6; }
  @media (prefers-color-scheme: dark) {
    body { background: #0f172a; color: #e2e8f0; }
    table { background: #1e293b; }
    th { background: #0b1220; } th.baseline { background: #1e3a5f; }
    tr.state-row td { background: #16202f; }
    th, td { border-color: #334155; } td.miss { color: #475569; }
  }
</style>
</head>
<body>
<h1>前端截图审核画廊（web · 基准 ${esc(input.baseline)}）</h1>
<p class="meta">生成时间：${esc(input.generatedAt)} ｜ 截图过程件落 _work/，复跑 <code>npx --no -- playwright test --config ui-review/playwright.screenshots.config.ts</code> 重建</p>
<section>
  <table>
    ${header}
    ${rows}
  </table>
</section>
${buildMobilePlaceholder()}
</body>
</html>`;
}

/** web 截图栈固定序（设计 §5.4：基准 nextjs 最前）；有目录才收录 */
const STACK_ORDER = ["nextjs", "react", "vue", "angular"] as const;
const BASELINE_STACK = "nextjs";

/** 扫 webDir/<stack>/<命名桩>.png 组装 GalleryInput.shots；目录不存在 → 全空（teardown 无截图也照写画廊）。
 *  桩=精确匹配文件名（子项编号+序号桩与 slug 桩均精确），不匹配的文件不入画廊。 */
export function buildGalleryFromDir(manifest: ManifestJson, webDir: string): GalleryInput {
  const shots: GalleryInput["shots"] = {};
  for (const stack of STACK_ORDER) {
    const stackDir = join(webDir, stack);
    const byStem: Record<string, string[]> = {};
    if (existsSync(stackDir)) {
      const files = readdirSync(stackDir).filter((f) => f.endsWith(".png")).sort();
      for (const page of manifest.pages) {
        const stems = [pageShotStem(page), ...page.states.map((st) => stateShotStem(page, st))];
        for (const stem of stems) {
          const hit = files.filter((f) => f === `${stem}.png`);
          if (hit.length > 0) byStem[stem] = hit;
        }
      }
    }
    shots[stack] = byStem;
  }
  return {
    stacks: [...STACK_ORDER],
    baseline: BASELINE_STACK,
    pages: manifest.pages,
    shots,
    generatedAt: new Date().toISOString(),
  };
}

/** manifest 派生命名桩全集（页面桩 + 状态桩）。分发白名单的唯一真源。 */
export function manifestStems(manifest: ManifestJson): Set<string> {
  const stems = new Set<string>();
  for (const page of manifest.pages) {
    stems.add(pageShotStem(page));
    for (const st of page.states) stems.add(stateShotStem(page, st));
  }
  return stems;
}

/** 会话失效检测（设计 Review Focus 2，终审 I-2）：SPA 被踢回 /login 即失效。
 *  按 pathname 精确匹配——含 login 字样的业务路由（/login-history 等）不误伤。
 *  页面截图步与状态截图步共用同一守卫；非法 URL 退化子串匹配不抛。 */
export function isSessionLost(url: string): boolean {
  try {
    return new URL(url).pathname === "/login";
  } catch {
    return url.includes("/login");
  }
}

/** 正式件分发：webDir/<stack>/<manifest 桩>.png 复制进 outRoot/<family>-<stack>/docs/screenshots/。
 *  白名单=manifest 派生桩（2026-12-21 lab 首轮实锤：_work 工作集混增补前 slug 桩
  * 陈旧件，全量拷贝带进正式区——正式区边界只认 manifest）。
 *  全绿门控（终审 I-1，saas 同构回放）：Playwright globalTeardown 在测试红/超时后
 *  照跑，失败轮的 _work 同桩旧图会静默回流——每栈要求本轮完成标记
 *  `<stack>/.complete`（tour spec 测试体末尾写、开跑先清），缺标记栈跳过分发且
 *  **不清理正式区**（陈旧正式件保留原状待人工复核），原因进 skipped 暴露。
 *  仓目录不在的栈跳过（skipped=repo-missing）；缺源目录同样跳过。
 *  返回 { copied: 各栈拷贝文件数, skipped: 各栈跳过原因 }。 */
export function copyShotsToRepos(
  webDir: string,
  family: string,
  outRoot: string,
  manifest: ManifestJson,
): { copied: Record<string, number>; skipped: Record<string, string> } {
  const allow = manifestStems(manifest);
  const copied: Record<string, number> = {};
  const skipped: Record<string, string> = {};
  for (const stack of STACK_ORDER) {
    const srcDir = join(webDir, stack);
    const repoDir = join(outRoot, `${family}-${stack}`);
    if (!existsSync(repoDir)) {
      skipped[stack] = "repo-missing";
      continue;
    }
    if (!existsSync(srcDir)) {
      skipped[stack] = "src-missing";
      continue;
    }
    if (!existsSync(join(srcDir, ".complete"))) {
      skipped[stack] = "no-complete-marker";
      continue;
    }
    const destDir = join(repoDir, "docs", "screenshots");
    mkdirSync(destDir, { recursive: true });
    for (const f of readdirSync(destDir).filter((f) => f.endsWith(".png"))) {
      unlinkSync(join(destDir, f)); // 陈旧 png 先清，分发面与画廊同源
    }
    const files = readdirSync(srcDir)
      .filter((f) => f.endsWith(".png"))
      .filter((f) => allow.has(f.replace(/\.png$/, "")));
    for (const f of files) copyFileSync(join(srcDir, f), join(destDir, f));
    copied[stack] = files.length;
  }
  return { copied, skipped };
}

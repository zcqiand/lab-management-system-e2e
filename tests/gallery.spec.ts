// 截图审核画廊生成器单测（批①，设计 2026-12-21 §5.3）。纯函数，无浏览器 fixture。
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, expect } from "@playwright/test";
import {
  buildGallery,
  buildGalleryFromDir,
  copyShotsToRepos,
  pageShotStem,
  stateShotStem,
  type GalleryInput,
  type ManifestJson,
} from "../ui-review/gallery";

function fixtureInput(): GalleryInput {
  return {
    stacks: ["nextjs", "react", "vue", "angular"],
    baseline: "nextjs",
    generatedAt: "2026-12-21T10:00:00.000Z",
    pages: [
      { route: "/login", name: "登录页", slug: "login", states: [] },
      {
        route: "/tenants",
        name: "租户列表",
        slug: "tenants",
        states: [{ key: "detail", label: "详情", steps: [{ click: "M02.F01.I01" }] }],
      },
    ],
    shots: {
      nextjs: { login: ["login.png"], tenants: ["tenants.png", "tenants__detail.png"] },
      react: { login: ["login.png"], tenants: ["tenants.png"] },
      vue: {},
      angular: { login: ["login.png"], tenants: ["tenants.png", "tenants__detail.png"] },
    },
  };
}

test("基准栈列渲染在最前（nextjs 在 react 之前）", () => {
  const html = buildGallery(fixtureInput());
  const nextjsIdx = html.indexOf(">nextjs<");
  const reactIdx = html.indexOf(">react<");
  expect(nextjsIdx).toBeGreaterThan(-1);
  expect(reactIdx).toBeGreaterThan(-1);
  expect(nextjsIdx).toBeLessThan(reactIdx);
});

test("每 manifest 页一行、状态行缩进其下", () => {
  const html = buildGallery(fixtureInput());
  expect(html).toContain("登录页");
  expect(html).toContain("租户列表");
  expect(html).toContain("tenants__detail.png");
});

test("shots 缺的格子渲染「缺」字样", () => {
  const html = buildGallery(fixtureInput());
  // vue 全缺（无目录）→ 租户列表行 vue 格应有「缺」
  expect(html).toContain("缺");
});

test("gallery.html 含生成时间且不引用 env", () => {
  const html = buildGallery(fixtureInput());
  expect(html).toContain("2026-12-21T10:00:00.000Z");
  expect(html).not.toMatch(/process\.env|E2E_/);
});

test("buildGalleryFromDir 扫描目录组装 shots（stacks 固定序）", () => {
  const manifest: ManifestJson = { pages: fixtureInput().pages };
  // 不存在的目录 → 返回全空 shots 而非抛异常（teardown 无截图也照写画廊）
  const dir = join(tmpdir(), `gallery-spec-${process.pid}-nonexistent`);
  const input = buildGalleryFromDir(manifest, dir);
  expect(input.stacks).toEqual(["nextjs", "react", "vue", "angular"]);
  expect(input.baseline).toBe("nextjs");
  expect(Object.keys(input.shots).length).toBeLessThanOrEqual(4);
});

// ── 批① 增补（2026-12-21 人裁）：截图按功能子项编号+序号命名、分发进各栈仓 ──

test("页面截图命名桩：子项编号 id 优先，未挂编号回退 slug", () => {
  const withId = { route: "/receipts", name: "接样", slug: "receipts", id: "M03.F01.I01-01", states: [] };
  const noId = { route: "/dashboard", name: "仪表盘", slug: "dashboard", states: [] };
  expect(pageShotStem(withId)).toBe("M03.F01.I01-01");
  expect(pageShotStem(noId)).toBe("dashboard");
});

test("状态截图命名桩：状态 id 优先，回退 slug__key", () => {
  const page = { route: "/receipts", name: "接样", slug: "receipts", states: [] };
  const withId = { key: "modal", label: "弹窗", id: "M03.F01.I03-01", steps: [] };
  const noId = { key: "modal", label: "弹窗", steps: [] };
  expect(stateShotStem(page, withId)).toBe("M03.F01.I03-01");
  expect(stateShotStem(page, noId)).toBe("receipts__modal");
});

test("buildGalleryFromDir 按命名桩精确收录子项编号截图", () => {
  const dir = join(tmpdir(), `gallery-spec-stem-${process.pid}`);
  const stackDir = join(dir, "nextjs");
  mkdirSync(stackDir, { recursive: true });
  writeFileSync(join(stackDir, "M03.F01.I01-01.png"), "x");
  writeFileSync(join(stackDir, "M03.F01.I03-01.png"), "x");
  writeFileSync(join(stackDir, "unmatched.png"), "x");
  try {
    const manifest: ManifestJson = {
      pages: [
        {
          route: "/receipts",
          name: "接样管理",
          slug: "receipts",
          id: "M03.F01.I01-01",
          states: [{ key: "modal", label: "新建接样弹窗", id: "M03.F01.I03-01", steps: [] }],
        },
      ],
    };
    const input = buildGalleryFromDir(manifest, dir);
    expect(input.shots.nextjs["M03.F01.I01-01"]).toEqual(["M03.F01.I01-01.png"]);
    expect(input.shots.nextjs["M03.F01.I03-01"]).toEqual(["M03.F01.I03-01.png"]);
    const html = buildGallery(input);
    expect(html).toContain("M03.F01.I01-01.png");
    expect(html).toContain("M03.F01.I03-01.png");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("copyShotsToRepos 分发截图到各栈仓 docs/screenshots（先清陈旧 png；缺仓跳过）", () => {
  const web = join(tmpdir(), `gallery-dist-web-${process.pid}`);
  const out = join(tmpdir(), `gallery-dist-out-${process.pid}`);
  mkdirSync(join(web, "nextjs"), { recursive: true });
  mkdirSync(join(web, "vue"), { recursive: true });
  writeFileSync(join(web, "nextjs", "login.png"), "new");
  writeFileSync(join(web, "vue", "login.png"), "d");
  const nextRepo = join(out, "testfamily-nextjs");
  const vueRepo = join(out, "testfamily-vue");
  mkdirSync(join(nextRepo, "docs", "screenshots"), { recursive: true });
  writeFileSync(join(nextRepo, "docs", "screenshots", "stale.png"), "old");
  mkdirSync(vueRepo, { recursive: true });
  const manifest = fixtureInput();
  try {
    copyShotsToRepos(web, "testfamily", out, manifest);
    expect(readFileSync(join(nextRepo, "docs", "screenshots", "login.png"), "utf8")).toBe("new");
    expect(existsSync(join(nextRepo, "docs", "screenshots", "stale.png"))).toBe(false);
    expect(existsSync(join(vueRepo, "docs", "screenshots", "login.png"))).toBe(true);
    // 仓目录不在的栈不建仓（缺仓只跳过不报错）
    expect(existsSync(join(out, "testfamily-angular"))).toBe(false);
  } finally {
    rmSync(web, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
});

test("copyShotsToRepos 只分发 manifest 桩白名单内的截图（陈旧 slug 桩不入正式区）", () => {
  // 2026-12-21 lab 首轮分发实锤：_work/web 里混着增补前的 slug 桩截图，
  // 全量拷贝把陈旧件带进各栈仓 docs/screenshots/（52 = 27 新 + 25 旧）。
  // 分发面=正式区，白名单=manifest 派生桩（slug 回退桩 dashboard 等合法）。
  const web = join(tmpdir(), `gallery-allow-web-${process.pid}`);
  const out = join(tmpdir(), `gallery-allow-out-${process.pid}`);
  mkdirSync(join(web, "nextjs"), { recursive: true });
  writeFileSync(join(web, "nextjs", "M02.F01.I01-01.png"), "fresh");
  writeFileSync(join(web, "nextjs", "dashboard.png"), "d");
  writeFileSync(join(web, "nextjs", "contracts.png"), "stale-slug");
  const manifest: ManifestJson = {
    pages: [
      { route: "/contracts", name: "合同", slug: "contracts", id: "M02.F01.I01-01", states: [] },
      // dashboard 无 id → slug 回退桩，合法
      { route: "/dashboard", name: "工作台", slug: "dashboard", states: [] },
    ],
  };
  const nextRepo = join(out, "testfamily-nextjs");
  mkdirSync(join(nextRepo, "docs", "screenshots"), { recursive: true });
  try {
    const copied = copyShotsToRepos(web, "testfamily", out, manifest);
    expect(copied["nextjs"]).toBe(2);
    expect(readFileSync(join(nextRepo, "docs", "screenshots", "M02.F01.I01-01.png"), "utf8")).toBe("fresh");
    expect(readFileSync(join(nextRepo, "docs", "screenshots", "dashboard.png"), "utf8")).toBe("d");
    expect(
      existsSync(join(nextRepo, "docs", "screenshots", "contracts.png")),
      "不在白名单的陈旧 slug 桩不得入正式区",
    ).toBe(false);
  } finally {
    rmSync(web, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
});


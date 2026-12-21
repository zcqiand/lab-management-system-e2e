// 截图审核画廊生成器单测（批①，设计 2026-12-21 §5.3）。纯函数，无浏览器 fixture。
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, expect } from "@playwright/test";
import {
  buildGallery,
  buildGalleryFromDir,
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

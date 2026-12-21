// 截图审核 tour 独立 config（批①，设计 2026-12-21 §5.1）。
// 与主 playwright.config.ts 完全隔离：testDir=ui-review 自身、只 match tour spec，
// 不进 L4 门禁面；project 顺序=画廊列序（基准 nextjs 最前）。
// 注意：本文件在 ui-review/ 下，相对路径以 ui-review/ 为基准（非仓根）。
// 起服约定见 docs/conventions/e2e-runtime.md（nextjs/react/vue/angular 四端全外部起）。
import { defineConfig, devices } from "@playwright/test";
import { requireE2eEnv } from "../src/env";

const TARGETS = [
  { name: "nextjs", urlEnv: "E2E_NEXTJS_URL" },
  { name: "react", urlEnv: "E2E_REACT_URL" },
  { name: "vue", urlEnv: "E2E_VUE_URL" },
  { name: "angular", urlEnv: "E2E_ANGULAR_URL" },
] as const;

export default defineConfig({
  testDir: ".",
  testMatch: /screenshot-tour\.spec\.ts$/,
  globalSetup: "../src/global-setup.ts",
  globalTeardown: "./gallery-teardown.ts",
  outputDir: "../test-results/ui-review",
  workers: 1,
  timeout: 60_000, // dev 冷编译余量（设计 Review Focus 1）
  retries: 0,
  reporter: [["list"]],
  projects: TARGETS.map((t) => ({
    name: t.name,
    use: { ...devices["Desktop Chrome"], baseURL: requireE2eEnv(t.urlEnv) },
  })),
});

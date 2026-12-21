// tour globalTeardown：从截图目录重建对照画廊（设计 §5.3）。无截图也照写（四列全「缺」）。
// 随批分发正式件：web/<stack>/*.png → 兄弟栈仓 docs/screenshots/（2026-12-21 人裁，
// 截图=书/课件天然素材，按功能子项编号+序号入各栈仓）。
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import manifestJson from "./manifest.json";
import { buildGallery, buildGalleryFromDir, copyShotsToRepos } from "./gallery";

export default async function globalTeardown(): Promise<void> {
  const shotsRoot = resolve(__dirname, "../_work/screenshots");
  const input = buildGalleryFromDir(manifestJson, resolve(shotsRoot, "web"));
  const outFile = resolve(shotsRoot, "gallery.html");
  mkdirSync(shotsRoot, { recursive: true });
  writeFileSync(outFile, buildGallery(input));
  console.log(`[gallery] 已写 ${outFile}`);
  // 家族前缀=本仓目录名去 -e2e（saas-identity-platform / lab-management-system）
  const family = basename(resolve(__dirname, "..")).replace(/-e2e$/, "");
  const { copied, skipped } = copyShotsToRepos(
    resolve(shotsRoot, "web"),
    family,
    resolve(__dirname, "../.."),
    manifestJson,
  );
  const total = Object.values(copied).reduce((a, b) => a + b, 0);
  console.log(`[screenshots] 已分发 ${total} 张到各栈仓 docs/screenshots/`, copied);
  if (Object.keys(skipped).length > 0) {
    // 终审 I-1（saas 同构回放）：缺本轮完成标记的栈不分发（失败轮 _work 同桩
    // 旧图不得回流正式区）；仓/源目录缺失也在此暴露（不再静默 no-op）。
    console.warn(`[screenshots] 跳过分发：`, skipped);
  }
}

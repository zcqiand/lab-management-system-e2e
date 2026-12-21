// tour globalTeardown：从截图目录重建对照画廊（设计 §5.3）。无截图也照写（四列全「缺」）。
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import manifestJson from "./manifest.json";
import { buildGallery, buildGalleryFromDir } from "./gallery";

export default async function globalTeardown(): Promise<void> {
  const shotsRoot = resolve(__dirname, "../_work/screenshots");
  const input = buildGalleryFromDir(manifestJson, resolve(shotsRoot, "web"));
  const outFile = resolve(shotsRoot, "gallery.html");
  mkdirSync(shotsRoot, { recursive: true });
  writeFileSync(outFile, buildGallery(input));
  console.log(`[gallery] 已写 ${outFile}`);
}

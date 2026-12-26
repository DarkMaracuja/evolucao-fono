import { mkdir, copyFile, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(root, "dist");
const url = process.env.SUPABASE_URL || "";
const key = process.env.SUPABASE_PUBLISHABLE_KEY || "";
if ((url || key) && (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) ||
    !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))) {
  throw new Error("Informe SUPABASE_URL (origem HTTPS do projeto) e SUPABASE_PUBLISHABLE_KEY (sb_publishable_…).");
}
await mkdir(out, { recursive: true });
for (const name of ["theme-init.js", "app.js", "note-editor.js", "cloud.js", "style.css", "retrato.svg"]) {
  await copyFile(path.join(root, name), path.join(out, name));
}
const html = await readFile(path.join(root, "index.html"), "utf8");
await writeFile(path.join(out, "index.html"), url ? html.replace("connect-src 'none'", "connect-src " + url) : html);
await writeFile(path.join(out, "config.js"), "window.fonoConfig = " + JSON.stringify(url ? { url, key } : null) + ";\n");

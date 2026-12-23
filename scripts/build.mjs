import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const outputPath = path.join(root, "dist/index.js");

const result = await build({
  absWorkingDir: root,
  entryPoints: ["src/index.ts"],
  bundle: true,
  format: "iife",
  globalName: "__profileTierPreview",
  target: "es2020",
  write: false,
  banner: { js: "vendetta => {" },
  footer: { js: "return __profileTierPreview;\n}" },
});

const bundle = result.outputFiles[0].text;
new Function(bundle);

const manifestPath = path.join(root, "manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
manifest.main = "dist/index.js";
manifest.hash = createHash("sha256").update(bundle).digest("hex");

await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(outputPath, bundle);
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

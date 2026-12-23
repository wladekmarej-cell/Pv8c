import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = path.dirname(fileURLToPath(import.meta.url));
const pluginDir = path.join(root, "plugins/ProfileTierPreview");
const outputDir = path.join(root, "dist/ProfileTierPreview");
const manifestPath = path.join(pluginDir, "manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const main = manifest.main;

const result = await build({
  absWorkingDir: root,
  entryPoints: ["plugins/ProfileTierPreview/src/index.ts"],
  bundle: true,
  format: "iife",
  globalName: "__profileTierPreview",
  target: "es2020",
  write: false,
  banner: { js: "vendetta => {" },
  footer: { js: "return __profileTierPreview;\n}" },
  external: ["@vendetta/*", "react", "react-native"],
});

const bundle = result.outputFiles[0].text;
new Function(bundle);

manifest.hash = createHash("sha256").update(bundle).digest("hex");

await mkdir(outputDir, { recursive: true });
await writeFile(path.join(outputDir, main), bundle);
await writeFile(
  path.join(outputDir, "manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`,
);

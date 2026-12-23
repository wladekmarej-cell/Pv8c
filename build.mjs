import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const root = path.dirname(fileURLToPath(import.meta.url));
const pluginDir = path.join(root, "plugins/ProfileTierPreview");
const outputDir = path.join(root, "dist/ProfileTierPreview");
const manifestPath = path.join(pluginDir, "manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const outputFile = path.resolve(outputDir, manifest.main);

if (path.relative(outputDir, outputFile).startsWith("..")) {
  throw new Error(`Manifest main must stay inside the plugin output directory: ${manifest.main}`);
}

await mkdir(path.dirname(outputFile), { recursive: true });
await esbuild.build({
  absWorkingDir: root,
  entryPoints: ["plugins/ProfileTierPreview/src/index.ts"],
  outfile: outputFile,
  bundle: true,
  format: "iife",
  globalName: "__profileTierPreview",
  target: "es2020",
  banner: { js: "vendetta => {" },
  footer: { js: "return __profileTierPreview;\n}" },
  external: ["@vendetta", "@vendetta/*", "react", "react-native"],
});

const bundle = await readFile(outputFile);
new Function(bundle.toString());
manifest.hash = createHash("sha256").update(bundle).digest("hex");

await writeFile(
  path.join(outputDir, "manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`,
);

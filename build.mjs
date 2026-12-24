import * as esbuild from "esbuild";
import { cp, mkdir, readFile } from "node:fs/promises";

const outDir = "dist/ProfileTierPreview";
await mkdir(outDir, { recursive: true });

await esbuild.build({
  entryPoints: ["plugins/ProfileTierPreview/src/index.ts"],
  outfile: `${outDir}/index.js`,
  bundle: true,
  format: "iife",
  globalName: "ProfileTierPreview",
  loader: {
    ".ts": "ts",
    ".tsx": "tsx",
  },
});

const built = await readFile(`${outDir}/index.js`, "utf8");
if (/require\(["']@vendetta/.test(built)) {
  throw new Error("Bundle still contains dynamic require(@vendetta/*)");
}

await cp("plugins/ProfileTierPreview/manifest.json", `${outDir}/manifest.json`);

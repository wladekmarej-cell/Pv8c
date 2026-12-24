import * as esbuild from "esbuild";
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";

const vendettaGlobalsPlugin = {
  name: "vendetta-globals",
  setup(build) {
    // Match the working scripts/build.mjs: map @vendetta/* to bare vendetta.*
    // so the loader's scoped vendetta.plugin (with persisted storage) is used directly.
    build.onResolve({ filter: /^@vendetta(\/.*)?$/ }, (args) => ({
      path: args.path,
      namespace: "vendetta-global",
    }));

    build.onLoad({ filter: /.*/, namespace: "vendetta-global" }, (args) => {
      const expr =
        args.path === "@vendetta"
          ? "vendetta"
          : `vendetta.${args.path.slice("@vendetta/".length).replace(/\//g, ".")}`;
      return {
        contents: `module.exports = ${expr};`,
        loader: "js",
      };
    });

    build.onResolve({ filter: /^react$/ }, () => ({
      path: "react",
      namespace: "react-global",
    }));
    build.onLoad({ filter: /.*/, namespace: "react-global" }, () => ({
      contents: "module.exports = globalThis.React;",
      loader: "js",
    }));

    build.onResolve({ filter: /^react-native$/ }, () => ({
      path: "react-native",
      namespace: "rn-global",
    }));
    build.onLoad({ filter: /.*/, namespace: "rn-global" }, () => ({
      contents: "module.exports = vendetta.metro.common.ReactNative;",
      loader: "js",
    }));
  },
};

const outDir = "dist/ProfileTierPreview";
await mkdir(outDir, { recursive: true });

await esbuild.build({
  entryPoints: ["plugins/ProfileTierPreview/src/index.ts"],
  outfile: `${outDir}/index.js`,
  bundle: true,
  format: "cjs",
  minify: true,
  plugins: [vendettaGlobalsPlugin],
  loader: {
    ".ts": "ts",
    ".tsx": "tsx",
  },
  // Wrap as a single self-contained IIFE expression returning { __esModule, default }
  // to match Rollup's `format: "iife", exports: "named"` output contract.
  banner: {
    js: '(function(){"use strict";var module={exports:{}};var exports=module.exports;',
  },
  footer: {
    js: ';return{__esModule:true,default:module.exports.default||module.exports};})();',
  },
});

const built = await readFile(`${outDir}/index.js`, "utf8");
if (/require\(["']@vendetta/.test(built)) {
  throw new Error("Bundle still contains dynamic require(@vendetta/*)");
}

const hash = createHash("sha256").update(built).digest("hex");
const manifest = JSON.parse(
  await readFile("plugins/ProfileTierPreview/manifest.json", "utf8")
);
manifest.version ??= "1.0.0";
manifest.main = "index.js";
manifest.hash = hash;

await writeFile(`${outDir}/manifest.json`, `${JSON.stringify(manifest)}\n`);
await cp("plugins/ProfileTierPreview/manifest.json", `${outDir}/manifest.raw.json`);

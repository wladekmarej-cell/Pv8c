import * as esbuild from "esbuild";
import { cp, mkdir, readFile } from "node:fs/promises";

const vendettaGlobalsPlugin = {
  name: "vendetta-globals",
  setup(build) {
    // @vendetta/plugin does not exist on this Revenge build, so shim it using vendetta.plugins + vendetta.storage
    build.onResolve({ filter: /^@vendetta\/plugin$/ }, () => ({
      path: "plugin-shim",
      namespace: "vendetta-plugin-shim",
    }));

    build.onLoad({ filter: /.*/, namespace: "vendetta-plugin-shim" }, () => ({
      contents: `
        const v = globalThis.vendetta;
        const registry = v?.plugins?.plugins ?? {};
        const key = Object.keys(registry).find((k) => k.includes("ProfileTierPreview")) ?? "ProfileTierPreview";
        const entry = registry[key] ?? {};
        const rawStorage = entry.storage ?? v?.storage?.createStorage?.(key) ?? {};
        const proxied = v?.storage?.createProxy ? v.storage.createProxy(rawStorage) : null;
        const storage = Array.isArray(proxied) ? proxied[0] : (proxied ?? rawStorage);
        module.exports = { storage, plugin: entry, id: key };
      `,
      loader: "js",
    }));

    build.onResolve({ filter: /^@vendetta(\/.*)?$/ }, (args) => ({
      path: args.path,
      namespace: "vendetta-global",
    }));

    build.onLoad({ filter: /.*/, namespace: "vendetta-global" }, (args) => {
      const expr =
        args.path === "@vendetta"
          ? "globalThis.vendetta"
          : `globalThis.vendetta.${args.path.slice("@vendetta/".length).replace(/\//g, ".")}`;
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
      contents: "module.exports = globalThis.vendetta.metro.common.ReactNative;",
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
  format: "iife",
  globalName: "ProfileTierPreview",
  footer: {
    js: "ProfileTierPreview = ProfileTierPreview.default ?? ProfileTierPreview;",
  },
  plugins: [vendettaGlobalsPlugin],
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

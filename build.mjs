import * as esbuild from "esbuild";
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";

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
  format: "cjs",
  plugins: [vendettaGlobalsPlugin],
  loader: {
    ".ts": "ts",
    ".tsx": "tsx",
  },
  footer: {
    js: `
if (module.exports && !module.exports.settings && module.exports.default?.settings) {
  module.exports.settings = module.exports.default.settings;
}
if (module.exports && !module.exports.onLoad && module.exports.default?.onLoad) {
  module.exports.onLoad = module.exports.default.onLoad;
}
if (module.exports && !module.exports.onUnload && module.exports.default?.onUnload) {
  module.exports.onUnload = module.exports.default.onUnload;
}
    `.trim(),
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
manifest.hash = hash;

await writeFile(`${outDir}/manifest.json`, `${JSON.stringify(manifest, null, 2)}\n`);
await cp("plugins/ProfileTierPreview/manifest.json", `${outDir}/manifest.raw.json`);

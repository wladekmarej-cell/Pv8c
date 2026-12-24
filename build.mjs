import * as esbuild from "esbuild";
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";

// Pure ESM shims avoid esbuild's __toESM/__copyProps helpers (which break under Hermes's for..of let closure handling).
const ESM_SHIMS = {
  "@vendetta/metro": `
    const m = vendetta.metro;
    export default m;
    export const modules = m.modules;
    export const find = m.find;
    export const findAll = m.findAll;
    export const findByProps = m.findByProps;
    export const findByPropsAll = m.findByPropsAll;
    export const findByName = m.findByName;
    export const findByNameAll = m.findByNameAll;
    export const findByDisplayName = m.findByDisplayName;
    export const findByDisplayNameAll = m.findByDisplayNameAll;
    export const findByTypeName = m.findByTypeName;
    export const findByTypeNameAll = m.findByTypeNameAll;
    export const findByStoreName = m.findByStoreName;
    export const common = m.common;
  `,
  "@vendetta/metro/common": `
    const c = vendetta.metro.common;
    export default c;
    export const constants = c.constants;
    export const channels = c.channels;
    export const i18n = c.i18n;
    export const url = c.url;
    export const toasts = c.toasts;
    export const stylesheet = c.stylesheet;
    export const clipboard = c.clipboard;
    export const assets = c.assets;
    export const invites = c.invites;
    export const commands = c.commands;
    export const navigation = c.navigation;
    export const navigationStack = c.navigationStack;
    export const NavigationNative = c.NavigationNative;
    export const Flux = c.Flux;
    export const FluxDispatcher = c.FluxDispatcher;
    export const React = c.React;
    export const ReactNative = c.ReactNative;
    export const moment = c.moment;
    export const chroma = c.chroma;
    export const lodash = c.lodash;
    export const util = c.util;
  `,
  "@vendetta/patcher": `
    const p = vendetta.patcher;
    export default p;
    export const before = p.before;
    export const after = p.after;
    export const instead = p.instead;
  `,
  "@vendetta/plugin": `
    const p = vendetta.plugin;
    export default p;
    export const storage = p?.storage;
    export const id = p?.id;
    export const manifest = p?.manifest;
    export const plugin = p;
  `,
  "@vendetta/storage": `
    const s = vendetta.storage;
    export default s;
    export const useProxy = s?.useProxy;
    export const createProxy = s?.createProxy;
    export const createStorage = s?.createStorage;
  `,
  "@vendetta/ui/components": `
    const c = vendetta.ui.components;
    export default c;
    export const Forms = c?.Forms;
    export const General = c?.General;
  `,
  react: `
    const r = globalThis.React;
    export default r;
    export const useState = r?.useState;
    export const useEffect = r?.useEffect;
    export const useMemo = r?.useMemo;
    export const useCallback = r?.useCallback;
    export const useRef = r?.useRef;
  `,
  "react-native": `
    export default vendetta.metro.common.ReactNative;
  `,
};

const vendettaGlobalsPlugin = {
  name: "vendetta-globals",
  setup(build) {
    build.onResolve(
      { filter: /^(@vendetta(\/.*)?|react|react-native)$/ },
      (args) => ({
        path: args.path,
        namespace: "vendetta-esm",
      })
    );

    build.onLoad({ filter: /.*/, namespace: "vendetta-esm" }, (args) => {
      const contents = ESM_SHIMS[args.path];
      if (!contents) {
        throw new Error(`Missing ESM shim for ${args.path}`);
      }
      return { contents, loader: "js" };
    });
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
  banner: {
    js: '(function(){"use strict";var module={exports:{}};var exports=module.exports;',
  },
  footer: {
    js: ';return{__esModule:true,default:module.exports.default||module.exports};})()',
  },
});

const built = await readFile(`${outDir}/index.js`, "utf8");
if (/require\(["']@vendetta/.test(built)) {
  throw new Error("Bundle still contains dynamic require(@vendetta/*)");
}
if (/\.exports\s*=\s*(?:globalThis\.)?(?:vendetta|React)/.test(built)) {
  throw new Error("Bundle still wraps vendetta/React globals as CJS");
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

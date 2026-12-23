import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = path.dirname(fileURLToPath(import.meta.url));
const pluginDir = path.join(root, "plugins/ProfileTierPreview");
const outputDir = path.join(root, "dist/ProfileTierPreview");
const main = "index.js";

const runtimeModules = {
  "@vendetta/plugin": {
    path: "vendetta.plugin",
    exports: ["storage"],
  },
  "@vendetta/metro/common": {
    path: "vendetta.metro.common",
    exports: ["FluxDispatcher"],
  },
  "@vendetta/metro": {
    path: "vendetta.metro",
    exports: ["findByProps", "findStore"],
  },
  "@vendetta/patcher": {
    path: "vendetta.patcher",
    exports: ["after"],
  },
  "@vendetta/storage": {
    path: "vendetta.storage",
    exports: ["useProxy"],
  },
  "@vendetta/ui/components": {
    path: "vendetta.ui.components",
    exports: ["Forms"],
  },
  react: {
    path: "vendetta.metro.common.React",
    exports: [],
  },
  "react-native": {
    path: "vendetta.metro.common.ReactNative",
    exports: ["ScrollView", "View"],
  },
};

function runtimeModule(modulePath) {
  const module = runtimeModules[modulePath];
  if (!module) {
    throw new Error(`Unsupported runtime import: ${modulePath}`);
  }

  return [
    `const runtime = ${module.path};`,
    "export default runtime;",
    ...module.exports.map((name) => `export const ${name} = runtime.${name};`),
  ].join("\n");
}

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
  plugins: [
    {
      name: "vendetta-runtime",
      setup(builder) {
        builder.onResolve(
          { filter: /^(?:@vendetta(?:\/.+)?|react(?:-native)?)$/ },
          ({ path }) => ({ path, namespace: "vendetta-runtime" }),
        );
        builder.onLoad(
          { filter: /.*/, namespace: "vendetta-runtime" },
          ({ path }) => ({
            contents: runtimeModule(path),
            loader: "js",
          }),
        );
      },
    },
  ],
});

const bundle = result.outputFiles[0].text;
new Function(bundle);

const manifest = JSON.parse(
  await readFile(path.join(pluginDir, "manifest.json"), "utf8"),
);
manifest.main = main;
manifest.hash = createHash("sha256").update(bundle).digest("hex");

await mkdir(outputDir, { recursive: true });
await writeFile(path.join(outputDir, main), bundle);
await writeFile(
  path.join(outputDir, "manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`,
);

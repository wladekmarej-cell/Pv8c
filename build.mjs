import * as esbuild from "esbuild";

const externals = [
  "react",
  "react-native",
  "@vendetta",
  "@vendetta/*",
];

await esbuild.build({
  entryPoints: ["plugins/ProfileTierPreview/src/index.ts"],
  outfile: "dist/ProfileTierPreview/index.js", // match your Pages/manifest output path
  bundle: true,
  format: "iife", // or "cjs" if your Revenge build expects CommonJS
  globalName: "ProfileTierPreview",
  external: externals,
  loader: {
    ".ts": "ts",
    ".tsx": "tsx",
  },
});

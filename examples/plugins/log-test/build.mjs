import path from "node:path";
import { build } from "esbuild";

const root = import.meta.dirname;

await build({
  entryPoints: [path.join(root, "src/index.ts")],
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node20",
  outfile: path.join(root, "index.js"),
  alias: {
    "@tempus/plugin-sdk": path.join(
      root,
      "../../../packages/plugin-sdk/src/index.ts",
    ),
  },
});

console.log("Built examples/plugins/log-test/index.js");

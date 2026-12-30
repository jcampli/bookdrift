import { build } from "esbuild";
import path from "node:path";

const root = process.cwd();

await build({
  entryPoints: [path.join(root, "src/workers/closeup-worker.ts")],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "es2022",
  outfile: path.join(root, "public/closeup-worker.js"),
  alias: { "@": path.join(root, "src") },
  logLevel: "info",
});

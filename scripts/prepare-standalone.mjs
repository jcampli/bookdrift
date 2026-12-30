import { cp, mkdir } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const standalone = path.join(root, ".next", "standalone");

await mkdir(path.join(standalone, ".next"), { recursive: true });
await cp(path.join(root, "public"), path.join(standalone, "public"), { recursive: true });
await cp(path.join(root, ".next", "static"), path.join(standalone, ".next", "static"), { recursive: true });
await cp(path.join(root, "migrations"), path.join(standalone, "migrations"), { recursive: true });
await cp(path.join(root, "strip-cover-vary.cjs"), path.join(standalone, "strip-cover-vary.cjs"));

console.log("prepare-standalone: copied public assets, static files, and migrations");

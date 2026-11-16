// Copies the static assets the standalone server needs next to it, producing a
// self-contained folder (.next/standalone) to upload to any Node host.
// Run after `next build`; start with `node .next/standalone/server.js`.
import { cpSync, existsSync } from "node:fs";

const out = ".next/standalone";
if (!existsSync(out)) {
  console.error(`${out} not found — run \`npm run build\` first.`);
  process.exit(1);
}
cpSync("public", `${out}/public`, { recursive: true });
cpSync(".next/static", `${out}/.next/static`, { recursive: true });
console.log(`Standalone bundle ready: node ${out}/server.js`);

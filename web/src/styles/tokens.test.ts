import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..");
const TOKENS = readFileSync(join(__dirname, "tokens.css"), "utf8");

// Variables injected at runtime rather than declared in tokens.css:
// --font-inter comes from next/font; --swatch/--sample are set inline by /styleguide.
const RUNTIME_VARS = new Set(["--font-inter", "--swatch", "--sample"]);

function cssFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return cssFiles(full);
    return name.endsWith(".css") ? [full] : [];
  });
}

const defined = new Set([...TOKENS.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));

describe("design tokens", () => {
  it.each(cssFiles(SRC).map((f) => [f.slice(SRC.length + 1), f]))(
    "%s only references tokens that exist",
    (_name, file) => {
      const used = [...readFileSync(file, "utf8").matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
      const missing = used.filter((v) => !defined.has(v) && !RUNTIME_VARS.has(v));
      expect(missing).toEqual([]);
    },
  );
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = dirname(fileURLToPath(import.meta.url));

// Which folders a folder may import from. "root" = files directly in src (index.ts and this test).
const ALLOWED: Record<string, string[]> = {
  core: [],
  testgen: ["core"],
  bugs: ["core"],
  jira: ["core", "bugs"],
  cli: ["core", "testgen", "bugs", "jira"],
  scripts: ["core", "testgen", "bugs", "jira", "cli"],
  root: ["core", "testgen", "bugs", "jira", "cli", "scripts"],
};

function importsOf(source: string): string[] {
  const re = /(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)["'](\.{1,2}\/[^"']+)["']/g;
  return [...source.matchAll(re)].map((m) => m[1]);
}

function listTs(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listTs(full));
    else if (name.endsWith(".ts")) out.push(full);
  }
  return out;
}

function layerOf(file: string): string {
  const parts = relative(SRC, file).split(sep);
  return parts.length > 1 ? parts[0] : "root";
}

const files = listTs(SRC);

test("scans a realistic number of source files", () => {
  assert.ok(files.length >= 30, `only ${files.length} files found`);
});

test("every relative import points to a file that exists", () => {
  const broken: string[] = [];
  for (const file of files) {
    for (const spec of importsOf(readFileSync(file, "utf-8"))) {
      const target = join(dirname(file), spec.replace(/\.js$/, ".ts"));
      if (!existsSync(target)) broken.push(`${relative(SRC, file)} -> ${spec}`);
    }
  }
  assert.deepEqual(broken, []);
});

test("folders only import from the folders the architecture allows", () => {
  const violations: string[] = [];
  for (const file of files) {
    const from = layerOf(file);
    const allowed = ALLOWED[from];
    if (!allowed) {
      violations.push(`${relative(SRC, file)}: unknown folder "${from}"`);
      continue;
    }
    for (const spec of importsOf(readFileSync(file, "utf-8"))) {
      const target = join(dirname(file), spec.replace(/\.js$/, ".ts"));
      const to = layerOf(target);
      if (to !== from && !allowed.includes(to)) {
        violations.push(`${relative(SRC, file)} (${from}) must not import ${spec} (${to})`);
      }
    }
  }
  assert.deepEqual(violations, []);
});

test("importsOf finds static, type, re-export and dynamic imports but not packages", () => {
  const sample = [
    'import { a } from "./a.js";',
    'import type { B } from "../b/b.js";',
    'export { c } from "./c.js";',
    'const d = await import("./d.js");',
    'import "dotenv/config";',
    'import { e } from "commander";',
  ].join("\n");
  assert.deepEqual(importsOf(sample), ["./a.js", "../b/b.js", "./c.js", "./d.js"]);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { buildProgram, type Runner } from "./cli-program.js";
import { registerAnalyze, type AnalyzeCliOptions } from "./cli-analyze.js";

const noopRunner: Runner = {
  generate: async () => {},
  all: async () => {},
  create: async () => {},
  list: async () => {},
};

async function run(argv: string[]) {
  const calls: { files: string[]; opts: AnalyzeCliOptions }[] = [];
  const program = buildProgram(noopRunner, { silent: true });
  registerAnalyze(program, async (files, opts) => {
    calls.push({ files, opts });
  });
  await program.parseAsync(argv, { from: "user" });
  return calls;
}

test("analyze parses files and options", async () => {
  const calls = await run(["analyze", "bugs/a.md", "bugs/b.md", "--out", "x", "--max-attempts", "2", "--pause", "0"]);
  assert.deepEqual(calls[0].files, ["bugs/a.md", "bugs/b.md"]);
  assert.equal(calls[0].opts.out, "x");
  assert.equal(calls[0].opts.maxAttempts, 2);
  assert.equal(calls[0].opts.pause, 0);
});

test("analyze uses sensible defaults", async () => {
  const calls = await run(["analyze", "bugs/a.md"]);
  assert.equal(calls[0].opts.out, "output/bugs");
  assert.equal(calls[0].opts.pause, 6);
  assert.equal(calls[0].opts.maxAttempts, undefined);
});

test("analyze rejects max-attempts 0", async () => {
  await assert.rejects(run(["analyze", "bugs/a.md", "--max-attempts", "0"]), /invalid/i);
});

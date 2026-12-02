import { test } from "node:test";
import assert from "node:assert/strict";
import { buildProgram, type GenerateCliOptions, type Runner } from "./cli-program.js";

type Call = { cmd: string; args: unknown[] };

function fakeRunner() {
  const calls: Call[] = [];
  const runner: Runner = {
    generate: async (files, opts) => {
      calls.push({ cmd: "generate", args: [files, opts] });
    },
    all: async (opts) => {
      calls.push({ cmd: "all", args: [opts] });
    },
    create: async (opts) => {
      calls.push({ cmd: "new", args: [opts] });
    },
    list: async (opts) => {
      calls.push({ cmd: "list", args: [opts] });
    },
  };
  return { runner, calls };
}

async function run(argv: string[]) {
  const { runner, calls } = fakeRunner();
  await buildProgram(runner, { silent: true }).parseAsync(argv, { from: "user" });
  return calls;
}

test("generate parses files and options", async () => {
  const calls = await run([
    "generate", "stories/a.md", "stories/b.md",
    "--positive", "5", "--focus", "security", "--prompt", "v1", "--max-attempts", "2",
  ]);
  assert.equal(calls[0].cmd, "generate");
  assert.deepEqual(calls[0].args[0], ["stories/a.md", "stories/b.md"]);
  const opts = calls[0].args[1] as GenerateCliOptions;
  assert.equal(opts.positive, 5);
  assert.equal(opts.focus, "security");
  assert.equal(opts.prompt, "v1");
  assert.equal(opts.maxAttempts, 2);
});

test("generate uses sensible defaults", async () => {
  const calls = await run(["generate", "stories/a.md"]);
  const opts = calls[0].args[1] as GenerateCliOptions;
  assert.equal(opts.positive, undefined);
  assert.equal(opts.out, "output");
  assert.equal(opts.specDir, "generated");
  assert.equal(opts.pause, 6);
});

test("rejects a non-numeric count", async () => {
  await assert.rejects(run(["generate", "stories/a.md", "--positive", "abc"]), /invalid/i);
});

test("rejects an unknown prompt version", async () => {
  await assert.rejects(run(["generate", "stories/a.md", "--prompt", "v3"]), /invalid/i);
});

test("rejects a request for zero test cases", async () => {
  await assert.rejects(
    run(["generate", "stories/a.md", "--positive", "0", "--negative", "0", "--edge", "0"]),
    /kam az kam/i,
  );
});

test("all accepts a custom stories dir and pause", async () => {
  const calls = await run(["all", "--stories-dir", "my-stories", "--pause", "0"]);
  const opts = calls[0].args[0] as GenerateCliOptions & { storiesDir: string };
  assert.equal(opts.storiesDir, "my-stories");
  assert.equal(opts.pause, 0);
});

test("list uses default folders", async () => {
  const calls = await run(["list"]);
  assert.deepEqual(calls[0].args[0], { storiesDir: "stories", out: "output", specDir: "generated" });
});

test("generate without a story file is an error", async () => {
  await assert.rejects(run(["generate"]), /missing required argument/i);
});

test("unknown command is an error", async () => {
  await assert.rejects(run(["banana"]), /unknown command/i);
});

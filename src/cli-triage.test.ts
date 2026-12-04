import { test } from "node:test";
import assert from "node:assert/strict";
import { buildProgram, type Runner } from "./cli-program.js";
import { registerTriage, type TriageCliOptions } from "./cli-triage.js";

const noopRunner: Runner = {
  generate: async () => {},
  all: async () => {},
  create: async () => {},
  list: async () => {},
};

async function parse(argv: string[]) {
  const calls: TriageCliOptions[] = [];
  const program = buildProgram(noopRunner, { silent: true });
  registerTriage(program, async (opts) => {
    calls.push(opts);
  });
  await program.parseAsync(argv, { from: "user" });
  return calls;
}

test("triage defaults: dry run, runs the tests, 6 second pause", async () => {
  const [o] = await parse(["triage"]);
  assert.equal(o.send, false);
  assert.equal(o.force, false);
  assert.equal(o.fresh, false);
  assert.equal(o.skipTests, false);
  assert.equal(o.only, undefined);
  assert.equal(o.out, "output/triage");
  assert.equal(o.ledger, "output/triage-ledger.json");
  assert.equal(o.pause, 6);
});

test("triage accepts the flags", async () => {
  const [o] = await parse(["triage", "--send", "--force", "--fresh", "--skip-tests", "--pause", "0", "--max-attempts", "2"]);
  assert.equal(o.send, true);
  assert.equal(o.force, true);
  assert.equal(o.fresh, true);
  assert.equal(o.skipTests, true);
  assert.equal(o.pause, 0);
  assert.equal(o.maxAttempts, 2);
});

test("triage --only parses a comma list in lowercase", async () => {
  const [o] = await parse(["triage", "--only", "f1,F3"]);
  assert.deepEqual(o.only, ["f1", "f3"]);
});

test("triage --only rejects anything that is not an f-number", async () => {
  await assert.rejects(parse(["triage", "--only", "banana"]), /invalid/i);
});

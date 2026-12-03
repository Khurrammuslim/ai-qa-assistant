import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildProgram, type Runner } from "./cli-program.js";
import { registerJiraCreate, runJiraCreate, type JiraCreateOptions } from "./cli-jira.js";
import { JiraClient } from "./jira-client.js";
import type { JiraConfig } from "./jira-config.js";

const noopRunner: Runner = {
  generate: async () => {},
  all: async () => {},
  create: async () => {},
  list: async () => {},
};

async function parse(argv: string[]) {
  const calls: { files: string[]; opts: JiraCreateOptions }[] = [];
  const program = buildProgram(noopRunner, { silent: true });
  registerJiraCreate(program, async (files, opts) => {
    calls.push({ files, opts });
  });
  await program.parseAsync(argv, { from: "user" });
  return calls;
}

test("jira-create is a dry run by default", async () => {
  const calls = await parse(["jira-create", "a.json", "b.json"]);
  assert.deepEqual(calls[0].files, ["a.json", "b.json"]);
  assert.equal(calls[0].opts.send, false);
  assert.equal(calls[0].opts.force, false);
  assert.equal(calls[0].opts.ledger, "output/jira-created.json");
});

test("jira-create accepts --send, --force and --ledger", async () => {
  const calls = await parse(["jira-create", "a.json", "--send", "--force", "--ledger", "x.json"]);
  assert.equal(calls[0].opts.send, true);
  assert.equal(calls[0].opts.force, true);
  assert.equal(calls[0].opts.ledger, "x.json");
});

const validAnalysis = {
  title: "Checkout: order fails with 500",
  summary: "Some customers get a 500 on Pay now.",
  category: "functional",
  severity: "critical",
  severityReason: "Customers are charged without an order.",
  priority: "P1",
  component: "Checkout",
  environment: "production",
  reproducibility: "intermittent",
  reproSteps: ["Click Pay now"],
  expected: "Order is created",
  actual: "500 error",
  missingInfo: [],
  hypotheses: [],
  regressionTests: ["Order with missing postal code", "Order with full address"],
  tags: ["checkout", "500"],
};

const cfg: JiraConfig = {
  baseUrl: "https://demo.atlassian.net",
  email: "me@example.com",
  apiToken: "SECRET-TOKEN-123",
  projectKey: "QAD",
};

async function setup(content: string = JSON.stringify(validAnalysis)) {
  const root = await mkdtemp(join(tmpdir(), "jira-"));
  const file = join(root, "demo.analysis.json");
  await writeFile(file, content);
  const calls: string[] = [];
  const client = new JiraClient(cfg, async (url) => {
    calls.push(url);
    return new Response(JSON.stringify({ id: "10001", key: "QAD-1" }), { status: 201 });
  });
  return { file, ledger: join(root, "ledger.json"), calls, jira: { client, cfg } };
}

test("dry run sends nothing, writes no ledger and shows a preview", async () => {
  const { file, ledger, calls, jira } = await setup();
  const rows = await runJiraCreate([file], { send: false, force: false, ledger }, jira);
  assert.equal(rows[0].status, "DRY-RUN");
  assert.match(rows[0].preview ?? "", /Summary: Checkout: order fails with 500/);
  assert.equal(calls.length, 0);
  await assert.rejects(readFile(ledger, "utf-8"));
});

test("send creates the issue and records it; a second run is skipped; --force creates again", async () => {
  const { file, ledger, calls, jira } = await setup();

  const first = await runJiraCreate([file], { send: true, force: false, ledger }, jira);
  assert.equal(first[0].status, "CREATED");
  assert.equal(first[0].key, "QAD-1");
  assert.match(await readFile(ledger, "utf-8"), /QAD-1/);
  assert.equal(calls.length, 1);

  const second = await runJiraCreate([file], { send: true, force: false, ledger }, jira);
  assert.equal(second[0].status, "SKIPPED");
  assert.equal(calls.length, 1);

  const forced = await runJiraCreate([file], { send: true, force: true, ledger }, jira);
  assert.equal(forced[0].status, "CREATED");
  assert.equal(calls.length, 2);
});

test("an invalid analysis file gives an ERROR row and sends nothing", async () => {
  const { file, ledger, calls, jira } = await setup("{ not valid json");
  const rows = await runJiraCreate([file], { send: true, force: false, ledger }, jira);
  assert.equal(rows[0].status, "ERROR");
  assert.equal(calls.length, 0);
});

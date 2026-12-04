import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AnalyzeResult } from "./analyzer.js";
import type { BugAnalysis } from "./bug-schema.js";
import { JiraClient } from "./jira-client.js";
import type { JiraConfig } from "./jira-config.js";
import type { PwReport, PwSpec } from "./real-logs.js";
import { runTriage, type TriageDeps, type TriageOptions } from "./triage.js";

const env = { playwright: "1.99.0", node: "v22.0.0", os: "Linux 6.1", baseUrl: "http://localhost:3100" };

function spec(title: string, line: number, status: "failed" | "passed", message = ""): PwSpec {
  return {
    title,
    file: "api.spec.ts",
    line,
    tests: [
      {
        projectName: "chromium",
        status: status === "failed" ? "unexpected" : "expected",
        results: [{ status, duration: 40, errors: message ? [{ message }] : [] }],
      },
    ],
  };
}

const report: PwReport = {
  suites: [
    {
      title: "api.spec.ts",
      specs: [
        spec("F2: login API accepts the email in any letter case", 10, "failed", "Expected: 200\nReceived: 500"),
        spec("F4: cart total adds 20% VAT exactly once", 20, "failed", "Expected: 36\nReceived: 43.2"),
        spec("F9: this one passes", 30, "passed"),
      ],
    },
  ],
};

const analysis: BugAnalysis = {
  title: "Bug found in a failing test",
  summary: "A test fails against the demo app.",
  category: "functional",
  severity: "major",
  severityReason: "An important feature is broken.",
  priority: "P2",
  component: "Demo",
  environment: "unknown",
  reproducibility: "unknown",
  reproSteps: [],
  expected: "unknown",
  actual: "unknown",
  missingInfo: [],
  hypotheses: [],
  regressionTests: ["Check A", "Check B"],
  tags: ["demo"],
};

function fakeAnalyze(failWhen?: string) {
  const calls: string[] = [];
  const analyze = async (md: string): Promise<AnalyzeResult> => {
    calls.push(md);
    if (failWhen && md.includes(failWhen)) throw new Error("LLM down");
    return { analysis, meta: { attempts: 1, durationMs: 5, ungroundedHypotheses: [] } };
  };
  return { analyze, calls };
}

function fakeJira() {
  const bodies: { fields: Record<string, any> }[] = [];
  let n = 0;
  const cfg: JiraConfig = {
    baseUrl: "https://demo.atlassian.net",
    email: "me@example.com",
    apiToken: "SECRET-TOKEN-123",
    projectKey: "QAD",
  };
  const client = new JiraClient(cfg, async (_url, init) => {
    bodies.push(JSON.parse(init!.body as string));
    n++;
    return new Response(JSON.stringify({ id: String(10000 + n), key: `QAD-${n}` }), { status: 201 });
  });
  return { jira: { client, cfg }, bodies };
}

async function setup(over: Partial<TriageOptions> = {}) {
  const root = await mkdtemp(join(tmpdir(), "triage-"));
  const opts: TriageOptions = {
    send: false,
    force: false,
    fresh: false,
    out: join(root, "out"),
    ledger: join(root, "ledger.json"),
    pause: 6,
    ...over,
  };
  return opts;
}

function deps(analyze: TriageDeps["analyze"], jira?: TriageDeps["jira"], sleep?: (ms: number) => Promise<void>): TriageDeps {
  return { loadReport: async () => report, env, analyze, jira, sleep: sleep ?? (async () => {}) };
}

test("dry run: previews, writes reports, sends nothing, no ledger", async () => {
  const opts = await setup();
  const { analyze } = fakeAnalyze();
  const { jira, bodies } = fakeJira();
  const rows = await runTriage(opts, deps(analyze, jira));

  assert.deepEqual(rows.map((r) => r.status), ["DRY-RUN", "DRY-RUN"]);
  assert.equal(bodies.length, 0);
  assert.match(rows[0].preview ?? "", /Original failure output/);
  await readFile(join(opts.out, `${rows[0].bug}.analysis.json`), "utf-8");
  await readFile(join(opts.out, `${rows[0].bug}.bug.md`), "utf-8");
  assert.match(await readFile(join(opts.out, "summary.md"), "utf-8"), /DRY RUN/);
  await assert.rejects(readFile(opts.ledger, "utf-8"));
});

test("send: creates a ticket per failing test with labels and the original log", async () => {
  const opts = await setup({ send: true });
  const { analyze } = fakeAnalyze();
  const { jira, bodies } = fakeJira();
  const rows = await runTriage(opts, deps(analyze, jira));

  assert.deepEqual(rows.map((r) => r.status), ["CREATED", "CREATED"]);
  assert.deepEqual(rows.map((r) => r.key), ["QAD-1", "QAD-2"]);
  assert.equal(bodies.length, 2);

  const f4 = bodies[1].fields;
  const content = f4.description.content;
  const last = content[content.length - 1];
  assert.equal(last.type, "codeBlock");
  assert.match(last.content[0].text, /Expected: 36/);
  assert.ok(f4.labels.includes("autotest"));
  assert.ok(f4.labels.some((l: string) => l.startsWith("test-f4-cart-total")));

  const ledger = await readFile(opts.ledger, "utf-8");
  assert.match(ledger, /QAD-1/);
  assert.match(ledger, /QAD-2/);
  assert.match(await readFile(join(opts.out, "summary.md"), "utf-8"), /\[QAD-1\]/);
});

test("a second send skips tests that already have a ticket and never calls the LLM or Jira", async () => {
  const opts = await setup({ send: true });
  const { analyze, calls } = fakeAnalyze();
  const { jira, bodies } = fakeJira();
  await runTriage(opts, deps(analyze, jira));
  const again = await runTriage(opts, deps(analyze, jira));

  assert.deepEqual(again.map((r) => r.status), ["SKIPPED", "SKIPPED"]);
  assert.equal(calls.length, 2);
  assert.equal(bodies.length, 2);
});

test("dry run then send reuses the cached analysis (what you previewed is what is sent)", async () => {
  const opts = await setup();
  const { analyze, calls } = fakeAnalyze();
  const { jira, bodies } = fakeJira();
  await runTriage(opts, deps(analyze, jira));
  const rows = await runTriage({ ...opts, send: true }, deps(analyze, jira));

  assert.equal(calls.length, 2);
  assert.equal(bodies.length, 2);
  assert.match(rows[0].note ?? "", /cache/);
});

test("--fresh ignores the cache and calls the LLM again", async () => {
  const opts = await setup();
  const { analyze, calls } = fakeAnalyze();
  await runTriage(opts, deps(analyze));
  await runTriage({ ...opts, fresh: true }, deps(analyze));
  assert.equal(calls.length, 4);
});

test("--force creates tickets again, still using the cached analysis", async () => {
  const opts = await setup({ send: true });
  const { analyze, calls } = fakeAnalyze();
  const { jira, bodies } = fakeJira();
  await runTriage(opts, deps(analyze, jira));
  const rows = await runTriage({ ...opts, force: true }, deps(analyze, jira));

  assert.deepEqual(rows.map((r) => r.status), ["CREATED", "CREATED"]);
  assert.equal(bodies.length, 4);
  assert.equal(calls.length, 2);
});

test("--only filters the failing tests by id", async () => {
  const opts = await setup({ only: ["f4"] });
  const { analyze } = fakeAnalyze();
  const rows = await runTriage(opts, deps(analyze));
  assert.equal(rows.length, 1);
  assert.ok(rows[0].bug.startsWith("f4-"));
});

test("one failing analysis gives an ERROR row and the other bug is still processed", async () => {
  const opts = await setup();
  const { analyze } = fakeAnalyze("Expected: 200");
  const rows = await runTriage(opts, deps(analyze));
  assert.equal(rows[0].status, "ERROR");
  assert.match(rows[0].note ?? "", /LLM down/);
  assert.equal(rows[1].status, "DRY-RUN");
});

test("no failing test (or no match for --only) is an error", async () => {
  const opts = await setup({ only: ["f9"] });
  const { analyze } = fakeAnalyze();
  await assert.rejects(runTriage(opts, deps(analyze)), /Koi failing test/);
});

test("pauses between real LLM calls only", async () => {
  const slept: number[] = [];
  const opts = await setup();
  const { analyze } = fakeAnalyze();
  await runTriage(opts, deps(analyze, undefined, async (ms) => void slept.push(ms)));
  assert.deepEqual(slept, [6000]);

  const noPause = await setup({ pause: 0 });
  const none: number[] = [];
  await runTriage(noPause, deps(analyze, undefined, async (ms) => void none.push(ms)));
  assert.deepEqual(none, []);
});

test("summary.md has the table with the severity and priority", async () => {
  const opts = await setup();
  const { analyze } = fakeAnalyze();
  await runTriage(opts, deps(analyze));
  const summary = await readFile(join(opts.out, "summary.md"), "utf-8");
  assert.match(summary, /\| Bug \| Severity \| Priority \|/);
  assert.match(summary, /\| major \| P2 \|/);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeBug } from "./analyzer.js";
import { parseBugAnalysis } from "./bug-schema.js";
import { renderBugReport } from "./bug-report.js";
import { GenerationError } from "./structured.js";

const REPORT =
  "Account stays locked after 15 minutes. Log: unlock job skipped, scheduler lease not acquired.";

function analysisJson(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    title: "Auth: account stays locked after 15 minutes",
    summary: "The account stays locked after the 15 minute lockout has passed.",
    category: "functional",
    severity: "critical",
    severityReason: "Users cannot log in and there is no workaround without support.",
    priority: "P1",
    component: "Authentication",
    environment: "Chrome 131, macOS 14.5, production",
    reproducibility: "always",
    reproSteps: ["Enter a wrong password 5 times", "Wait 20 minutes", "Enter the correct password"],
    expected: "Login succeeds after 15 minutes",
    actual: "Account stays locked",
    missingInfo: [],
    hypotheses: [
      {
        cause: "Unlock job does not run",
        confidence: "high",
        evidence: "unlock job skipped, scheduler lease not acquired",
      },
    ],
    regressionTests: ["Account unlocks after 15 minutes", "Account stays locked at 14 minutes"],
    tags: ["login", "lockout", "scheduler"],
    ...overrides,
  });
}

const noSleep = async () => {};

test("returns a validated analysis with grounded hypotheses", async () => {
  const ask = async () => analysisJson();
  const r = await analyzeBug(REPORT, {}, { ask, sleep: noSleep });
  assert.equal(r.analysis.severity, "critical");
  assert.deepEqual(r.meta.ungroundedHypotheses, []);
  assert.equal(r.meta.attempts, 1);
});

test("flags a hypothesis whose evidence is not in the report", async () => {
  const ask = async () =>
    analysisJson({
      hypotheses: [
        { cause: "Pool is exhausted", confidence: "high", evidence: "database connection pool exhausted" },
      ],
    });
  const r = await analyzeBug(REPORT, {}, { ask, sleep: noSleep });
  assert.deepEqual(r.meta.ungroundedHypotheses, ["Pool is exhausted"]);
});

test("retries with a repair prompt after invalid JSON", async () => {
  const prompts: string[] = [];
  const answers = ["not json", analysisJson()];
  const ask = async (p: string) => {
    prompts.push(p);
    return answers.shift()!;
  };
  const r = await analyzeBug(REPORT, {}, { ask, sleep: noSleep });
  assert.equal(r.meta.attempts, 2);
  assert.match(prompts[1], /rejected/);
});

test("rejects a blocker with priority P4", async () => {
  const ask = async () => analysisJson({ severity: "blocker", priority: "P4" });
  await assert.rejects(
    analyzeBug(REPORT, { maxAttempts: 1 }, { ask, sleep: noSleep }),
    GenerationError,
  );
});

test("rejects an unknown severity value", async () => {
  const ask = async () => analysisJson({ severity: "huge" });
  await assert.rejects(
    analyzeBug(REPORT, { maxAttempts: 1 }, { ask, sleep: noSleep }),
    GenerationError,
  );
});

test("rejects an empty report", async () => {
  await assert.rejects(analyzeBug("   ", {}, { ask: async () => "" }), /Bug report/);
});

test("accepts a vague-report analysis with no steps and no hypotheses", () => {
  const parsed = parseBugAnalysis(
    analysisJson({
      reproSteps: [],
      hypotheses: [],
      missingInfo: ["Which screen is slow?", "How slow, in seconds?"],
      environment: "unknown",
      reproducibility: "unknown",
    }),
  );
  assert.equal(parsed.hypotheses.length, 0);
  assert.equal(parsed.missingInfo.length, 2);
});

test("the markdown report marks ungrounded hypotheses and escapes pipes", () => {
  const analysis = parseBugAnalysis(
    analysisJson({
      hypotheses: [{ cause: "A | B fails", confidence: "low", evidence: "x y z" }],
    }),
  );
  const md = renderBugReport("demo", {
    analysis,
    meta: { attempts: 1, durationMs: 10, ungroundedHypotheses: ["A | B fails"] },
  });
  assert.match(md, /A \\\| B fails/);
  assert.match(md, /\| NO \|/);
});

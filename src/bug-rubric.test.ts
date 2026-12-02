import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreBugAnalysis, type BugRubric } from "./bug-rubric.js";
import type { AnalyzeResult } from "./analyzer.js";
import type { BugAnalysis } from "./bug-schema.js";

const base: BugAnalysis = {
  title: "Cart: total is wrong",
  summary: "The cart total is higher than expected.",
  category: "functional",
  severity: "critical",
  severityReason: "Customers are overcharged.",
  priority: "P1",
  component: "Cart",
  environment: "unknown",
  reproducibility: "unknown",
  reproSteps: ["Request the cart total for items 10 and 20"],
  expected: "36",
  actual: "43.2",
  missingInfo: [],
  hypotheses: [{ cause: "VAT is applied twice", confidence: "medium", evidence: "Expected: 36 Received: 43.2" }],
  regressionTests: ["Total with VAT once", "Total with zero items"],
  tags: ["cart", "vat", "total"],
};

function result(over: Partial<BugAnalysis> = {}, ungrounded: string[] = []): AnalyzeResult {
  return {
    analysis: { ...base, ...over },
    meta: { attempts: 1, durationMs: 1, ungroundedHypotheses: ungrounded },
  };
}

const rubric: BugRubric = {
  severity: ["major", "critical"],
  category: ["functional", "data"],
  causeKeywords: ["vat|tax|twice"],
  causeFrom: "hypotheses",
  forbidden: ["floating"],
};

test("a good analysis passes every check", () => {
  const s = scoreBugAnalysis(result(), rubric);
  assert.equal(s.pass, true);
  assert.equal(s.applicable, 5);
  assert.equal(s.passed, 5);
});

test("flags a severity outside the allowed list", () => {
  const s = scoreBugAnalysis(result({ severity: "trivial", priority: "P4" }), rubric);
  assert.equal(s.checks.severity, false);
  assert.match(s.failures.join("\n"), /severity/);
});

test("flags a wrong category", () => {
  const s = scoreBugAnalysis(result({ category: "ui" }), rubric);
  assert.equal(s.checks.category, false);
});

test("the true cause must be in the hypotheses when causeFrom is hypotheses", () => {
  const s = scoreBugAnalysis(result({ hypotheses: [], summary: "VAT is applied twice" }), rubric);
  assert.equal(s.checks.cause, false);
});

test("causeFrom any also accepts the cause in the summary", () => {
  const s = scoreBugAnalysis(
    result({ hypotheses: [], summary: "VAT is applied twice" }),
    { ...rubric, causeFrom: "any" },
  );
  assert.equal(s.checks.cause, true);
});

test("flags forbidden (invented) terms", () => {
  const s = scoreBugAnalysis(result({ summary: "Looks like a floating point error" }), rubric);
  assert.equal(s.checks.noInvention, false);
});

test("flags ungrounded hypotheses, and maxUngrounded can allow some", () => {
  const strict = scoreBugAnalysis(result({}, ["VAT is applied twice"]), rubric);
  assert.equal(strict.checks.grounded, false);
  const lenient = scoreBugAnalysis(result({}, ["VAT is applied twice"]), { ...rubric, maxUngrounded: 1 });
  assert.equal(lenient.checks.grounded, true);
});

test("askKeywords checks that missingInfo asks for the expected information", () => {
  const withAsk = { ...rubric, askKeywords: ["log"] };
  const no = scoreBugAnalysis(result({ missingInfo: [] }), withAsk);
  assert.equal(no.checks.asksForMore, false);
  const yes = scoreBugAnalysis(result({ missingInfo: ["Please attach the server log"] }), withAsk);
  assert.equal(yes.checks.asksForMore, true);
  assert.equal(yes.applicable, 6);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { adfToText } from "./adf.js";
import type { BugAnalysis } from "./bug-schema.js";
import { extractFailureOutput, toTriageIssueInput } from "./triage-issue.js";

const analysis: BugAnalysis = {
  title: "Cart: total is wrong",
  summary: "The cart total is higher than expected.",
  category: "functional",
  severity: "critical",
  severityReason: "Customers are overcharged.",
  priority: "P1",
  component: "Cart",
  environment: "unknown",
  reproducibility: "unknown",
  reproSteps: [],
  expected: "36",
  actual: "43.2",
  missingInfo: [],
  hypotheses: [],
  regressionTests: ["Total with VAT once", "Total with zero items"],
  tags: ["cart", "vat"],
};

test("extractFailureOutput returns the text after the marker", () => {
  const md = "Title: x\n\nResult: failed\n\nFailure output:\n\nExpected: 36\nReceived: 43.2\n";
  assert.equal(extractFailureOutput(md), "Expected: 36\nReceived: 43.2");
});

test("extractFailureOutput truncates very long output", () => {
  const out = extractFailureOutput("Failure output:\n" + "x".repeat(5000));
  assert.ok(out.length < 3100);
  assert.match(out, /\(truncated\)$/);
});

test("extractFailureOutput has a fallback for empty output", () => {
  assert.equal(extractFailureOutput("Failure output:\n\n"), "(no failure output captured)");
});

test("toTriageIssueInput adds labels and the original failure output", () => {
  const input = toTriageIssueInput(analysis, "f4-cart-total-adds-20-vat-exactly", "Expected: 36\nReceived: 43.2");
  assert.ok(input.labels.includes("autotest"));
  assert.ok(input.labels.includes("test-f4-cart-total-adds-20-vat-exactly"));
  assert.ok(input.labels.includes("ai-triage"));
  const last = input.description.content[input.description.content.length - 1];
  assert.equal(last.type, "codeBlock");
  const text = adfToText(input.description);
  assert.match(text, /Original failure output/);
  assert.match(text, /Expected: 36/);
});

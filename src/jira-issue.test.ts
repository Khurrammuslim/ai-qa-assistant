import { test } from "node:test";
import assert from "node:assert/strict";
import type { AdfNode } from "./adf.js";
import type { BugAnalysis } from "./bug-schema.js";
import { JiraClient, JiraError, type FetchFn } from "./jira-client.js";
import type { JiraConfig } from "./jira-config.js";
import {
  buildLabels,
  bugAnalysisToAdf,
  createJiraIssue,
  sanitizeLabel,
  toIssueInput,
  validateIssueInput,
} from "./jira-issue.js";

const analysis: BugAnalysis = {
  title: "Checkout:   order fails\nwith 500",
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
  missingInfo: ["Which payment provider?"],
  hypotheses: [{ cause: "Postal code is null", confidence: "high", evidence: "postalCode is null" }],
  regressionTests: ["Order with missing postal code", "Order with full address"],
  tags: ["Checkout", "500 error", "ai-triage"],
};

const cfg: JiraConfig = {
  baseUrl: "https://demo.atlassian.net",
  email: "me@example.com",
  apiToken: "SECRET-TOKEN-123",
  projectKey: "QAD",
};

type Call = { url: string; init?: RequestInit };

function sequenceFetch(responses: { status: number; body: unknown }[], calls: Call[]): FetchFn {
  let i = 0;
  return async (url, init) => {
    calls.push({ url, init });
    const r = responses[Math.min(i++, responses.length - 1)];
    return new Response(JSON.stringify(r.body), { status: r.status });
  };
}

function walk(node: AdfNode, visit: (n: AdfNode) => void): void {
  visit(node);
  for (const child of node.content ?? []) walk(child, visit);
}

test("sanitizeLabel makes Jira-safe labels", () => {
  assert.equal(sanitizeLabel("Login Lockout!"), "login-lockout");
  assert.equal(sanitizeLabel("!!!"), "");
});

test("buildLabels starts with ai-triage, removes duplicates and spaces, max 10", () => {
  const labels = buildLabels(analysis);
  assert.equal(labels[0], "ai-triage");
  assert.equal(new Set(labels).size, labels.length);
  assert.ok(labels.every((l) => /^[a-z0-9_-]+$/.test(l)));
  assert.ok(labels.includes("500-error"));
  assert.ok(labels.length <= 10);
});

test("toIssueInput maps priority, makes a one-line summary and uses the Bug type", () => {
  const input = toIssueInput(analysis);
  assert.equal(input.priority, "Highest");
  assert.equal(input.issueType, "Bug");
  assert.equal(input.summary, "Checkout: order fails with 500");
});

test("the ADF description has no empty text nodes and no empty lists, even for sparse analyses", () => {
  const sparse: BugAnalysis = {
    ...analysis,
    reproSteps: [],
    missingInfo: [],
    hypotheses: [],
  };
  for (const a of [analysis, sparse]) {
    const d = bugAnalysisToAdf(a);
    for (const block of d.content) {
      walk(block, (n) => {
        if (n.type === "text") assert.ok((n.text ?? "").length > 0);
        if (n.type === "bulletList" || n.type === "orderedList") assert.ok((n.content ?? []).length > 0);
      });
    }
  }
  const headings = bugAnalysisToAdf(analysis).content.filter((n) => n.type === "heading");
  assert.ok(
    headings.some((h) => h.content?.[0].text === "Possible causes (hypotheses, not confirmed)"),
  );
});

test("createJiraIssue posts the right fields and returns the browse URL", async () => {
  const calls: Call[] = [];
  const client = new JiraClient(cfg, sequenceFetch([{ status: 201, body: { id: "10001", key: "QAD-1" } }], calls));
  const created = await createJiraIssue(client, cfg, toIssueInput(analysis));

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://demo.atlassian.net/rest/api/3/issue");
  assert.equal(calls[0].init?.method, "POST");
  const body = JSON.parse(calls[0].init!.body as string);
  assert.equal(body.fields.project.key, "QAD");
  assert.equal(body.fields.issuetype.name, "Bug");
  assert.equal(body.fields.priority.name, "Highest");
  assert.equal(body.fields.description.type, "doc");
  assert.ok(body.fields.labels.includes("ai-triage"));
  assert.equal(created.key, "QAD-1");
  assert.equal(created.url, "https://demo.atlassian.net/browse/QAD-1");
  assert.equal(created.prioritySkipped, false);
});

test("createJiraIssue retries once without priority when Jira rejects the priority field", async () => {
  const calls: Call[] = [];
  const client = new JiraClient(
    cfg,
    sequenceFetch(
      [
        { status: 400, body: { errors: { priority: "Field 'priority' cannot be set." } } },
        { status: 201, body: { id: "10002", key: "QAD-2" } },
      ],
      calls,
    ),
  );
  const created = await createJiraIssue(client, cfg, toIssueInput(analysis));

  assert.equal(calls.length, 2);
  const second = JSON.parse(calls[1].init!.body as string);
  assert.equal("priority" in second.fields, false);
  assert.equal(created.key, "QAD-2");
  assert.equal(created.prioritySkipped, true);
});

test("createJiraIssue does not retry other 400 errors", async () => {
  const calls: Call[] = [];
  const client = new JiraClient(
    cfg,
    sequenceFetch([{ status: 400, body: { errors: { summary: "Summary is required." } } }], calls),
  );
  await assert.rejects(createJiraIssue(client, cfg, toIssueInput(analysis)), JiraError);
  assert.equal(calls.length, 1);
});

test("validateIssueInput rejects bad summary and bad labels", () => {
  const good = toIssueInput(analysis);
  assert.throws(() => validateIssueInput({ ...good, summary: "  " }), /summary khali/);
  assert.throws(() => validateIssueInput({ ...good, summary: "x".repeat(300) }), /255/);
  assert.throws(() => validateIssueInput({ ...good, labels: ["bad label"] }), /label/);
});

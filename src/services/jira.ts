import "dotenv/config";
import { BugAnalysis } from "./bugAnalyzer";

export async function createJiraIssue(a: BugAnalysis, rawLog: string) {
  const { JIRA_BASE_URL, JIRA_EMAIL, JIRA_API_TOKEN, JIRA_PROJECT_KEY } = process.env;
  if (!JIRA_BASE_URL || !JIRA_EMAIL || !JIRA_API_TOKEN || !JIRA_PROJECT_KEY) {
    throw new Error("Jira ki values .env mein poori nahi hain");
  }
  const base = JIRA_BASE_URL.replace(/\/$/, "");
  const auth = Buffer.from(`${JIRA_EMAIL}:${JIRA_API_TOKEN}`).toString("base64");

  const text = [
    `Severity: ${a.severity}`,
    `Root cause: ${a.rootCause}`,
    `Steps to reproduce:`,
    ...a.stepsToReproduce.map((s, i) => `${i + 1}. ${s}`),
    `Expected: ${a.expected}`,
    `Actual: ${a.actual}`,
    `Suggested fix: ${a.suggestedFix}`,
    `Log:`,
    rawLog.slice(0, 2000),
  ];
  const description = {
    type: "doc",
    version: 1,
    content: text
      .filter((l) => l.trim())
      .map((l) => ({ type: "paragraph", content: [{ type: "text", text: l }] })),
  };

  const res = await fetch(`${base}/rest/api/3/issue`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      fields: {
        project: { key: JIRA_PROJECT_KEY },
        summary: a.summary.slice(0, 250),
        issuetype: { name: process.env.JIRA_ISSUE_TYPE || "Bug" },
        labels: ["ai-qa", `severity-${a.severity.toLowerCase()}`],
        description,
      },
    }),
  });
  if (!res.ok) throw new Error(`Jira error ${res.status}: ${await res.text()}`);

  const data = (await res.json()) as { key: string };
  return { key: data.key, url: `${base}/browse/${data.key}` };
}
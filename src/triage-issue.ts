import type { BugAnalysis } from "./bug-schema.js";
import { codeBlock, heading } from "./adf.js";
import { sanitizeLabel, toIssueInput, type IssueInput } from "./jira-issue.js";

const MAX_EVIDENCE = 3000;
const MARKER = "Failure output:";

export function extractFailureOutput(markdown: string): string {
  const i = markdown.indexOf(MARKER);
  const body = (i === -1 ? markdown : markdown.slice(i + MARKER.length)).trim();
  if (!body) return "(no failure output captured)";
  return body.length > MAX_EVIDENCE ? body.slice(0, MAX_EVIDENCE) + "\n... (truncated)" : body;
}

export function toTriageIssueInput(
  a: BugAnalysis,
  testName: string,
  evidence: string,
): IssueInput {
  const base = toIssueInput(a);
  const labels = [
    ...new Set([...base.labels, "autotest", sanitizeLabel(`test-${testName}`)].filter(Boolean)),
  ];
  const description = {
    ...base.description,
    content: [
      ...base.description.content,
      heading(3, "Original failure output"),
      codeBlock(evidence || "(no failure output captured)"),
    ],
  };
  return { ...base, labels, description };
}

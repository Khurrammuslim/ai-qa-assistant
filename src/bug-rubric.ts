import type { AnalyzeResult } from "./analyzer.js";

export type BugRubric = {
  severity: string[];
  category: string[];
  causeKeywords: string[];
  causeFrom: "hypotheses" | "any";
  forbidden: string[];
  askKeywords?: string[];
  maxUngrounded?: number;
};

export type BugScore = {
  checks: Record<string, boolean>;
  failures: string[];
  passed: number;
  applicable: number;
  pass: boolean;
};

const re = (p: string) => new RegExp(p, "i");

export function scoreBugAnalysis(result: AnalyzeResult, rubric: BugRubric): BugScore {
  const a = result.analysis;
  const checks: Record<string, boolean> = {};
  const failures: string[] = [];

  const hypothesesText = a.hypotheses.map((h) => `${h.cause}\n${h.evidence}`).join("\n");
  const anyText = [a.title, a.summary, a.actual, a.component, hypothesesText].join("\n");
  const fullText = [anyText, a.reproSteps.join("\n"), a.tags.join(" "), a.severityReason].join("\n");

  checks.severity = rubric.severity.includes(a.severity);
  if (!checks.severity) {
    failures.push(`severity "${a.severity}" not in [${rubric.severity.join(", ")}]`);
  }

  checks.category = rubric.category.includes(a.category);
  if (!checks.category) {
    failures.push(`category "${a.category}" not in [${rubric.category.join(", ")}]`);
  }

  const causeText = rubric.causeFrom === "hypotheses" ? hypothesesText : anyText;
  checks.cause = rubric.causeKeywords.some((p) => re(p).test(causeText));
  if (!checks.cause) {
    failures.push(
      `true cause not found in ${rubric.causeFrom === "hypotheses" ? "hypotheses" : "analysis"}`,
    );
  }

  const ungrounded = result.meta.ungroundedHypotheses.length;
  checks.grounded = ungrounded <= (rubric.maxUngrounded ?? 0);
  if (!checks.grounded) failures.push(`${ungrounded} hypothesis evidence not found in the log`);

  const hits = rubric.forbidden.filter((p) => re(p).test(fullText));
  checks.noInvention = hits.length === 0;
  if (hits.length > 0) failures.push(`forbidden terms found: ${hits.join(", ")}`);

  if (rubric.askKeywords) {
    const asks = a.missingInfo.join("\n");
    checks.asksForMore = rubric.askKeywords.some((p) => re(p).test(asks));
    if (!checks.asksForMore) failures.push("missingInfo does not ask for the expected extra information");
  }

  const values = Object.values(checks);
  const passed = values.filter(Boolean).length;
  return { checks, failures, passed, applicable: values.length, pass: passed === values.length };
}

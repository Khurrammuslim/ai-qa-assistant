import type { AnalyzeResult } from "./analyzer.js";

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();

export function renderBugReport(name: string, r: AnalyzeResult): string {
  const a = r.analysis;
  const out: string[] = [];

  out.push(`# Bug analysis: ${name}`, "", `**${a.title}**`, "", a.summary, "");

  out.push("| Field | Value |", "| --- | --- |");
  out.push(`| Category | ${a.category} |`);
  out.push(`| Severity | ${a.severity} - ${cell(a.severityReason)} |`);
  out.push(`| Priority | ${a.priority} |`);
  out.push(`| Component | ${cell(a.component)} |`);
  out.push(`| Environment | ${cell(a.environment)} |`);
  out.push(`| Reproducibility | ${a.reproducibility} |`, "");

  out.push("## Steps to reproduce");
  if (a.reproSteps.length) a.reproSteps.forEach((s, i) => out.push(`${i + 1}. ${s}`));
  else out.push("Not provided in the report.");
  out.push("");

  out.push("## Expected vs actual", `- Expected: ${a.expected}`, `- Actual: ${a.actual}`, "");

  out.push("## Missing information (ask the reporter)");
  if (a.missingInfo.length) for (const m of a.missingInfo) out.push(`- ${m}`);
  else out.push("none");
  out.push("");

  out.push("## Hypotheses (possible causes, not facts)");
  if (a.hypotheses.length) {
    out.push("| Cause | Confidence | Evidence | Found in report |", "| --- | --- | --- | --- |");
    for (const h of a.hypotheses) {
      const grounded = r.meta.ungroundedHypotheses.includes(h.cause) ? "NO" : "yes";
      out.push(`| ${cell(h.cause)} | ${h.confidence} | ${cell(h.evidence)} | ${grounded} |`);
    }
  } else {
    out.push("none (the report has no evidence for a cause)");
  }
  out.push("");

  out.push("## Regression test ideas");
  for (const t of a.regressionTests) out.push(`- ${t}`);
  out.push("");

  out.push("## Tags", a.tags.length ? a.tags.map((t) => `\`${t}\``).join(", ") : "none", "");
  out.push("## Run info", `- Attempts: ${r.meta.attempts} | Time: ${r.meta.durationMs} ms`, "");
  return out.join("\n");
}

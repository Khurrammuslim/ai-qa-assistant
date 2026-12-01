import type { PipelineResult } from "./pipeline.js";

const pct = (n: number) => `${Math.round(n * 100)}%`;
const cell = (s: string) => s.replace(/\|/g, "\\|");

export function renderReport(r: PipelineResult): string {
  const { suite, meta, score, coverage, files } = r;
  const out: string[] = [];

  out.push(`# Test generation report: ${r.name}`, "");
  out.push(`Status: ${r.status}`, "");
  out.push(`- Feature: ${suite.feature}`);
  out.push(
    `- Test cases: ${suite.testCases.length} (positive ${meta.counts.positive}, negative ${meta.counts.negative}, edge ${meta.counts.edge}); matches request: ${meta.countsOk ? "yes" : "no"}`,
  );
  out.push(`- Attempts: ${meta.attempts} | Time: ${meta.durationMs} ms`, "");

  out.push("## Rubric score");
  if (score) {
    out.push(`- Result: ${score.pass ? "PASS" : "FAIL"}`);
    out.push(`- Trace: ${pct(score.trace)} | Coverage: ${pct(score.coverage)}`);
    out.push(`- Missing: ${score.missing.length ? score.missing.join(", ") : "none"}`);
    out.push(`- Invented: ${score.forbiddenHits.length ? score.forbiddenHits.join(", ") : "none"}`);
    out.push(`- Assumptions ok: ${score.assumptionsOk ? "yes" : "no"}`);
  } else {
    out.push(`No rubric for this story (evals/${r.name}.json not found).`);
  }
  out.push("");

  out.push("## Requirement traceability");
  if (coverage.length === 0) {
    out.push("No acceptance criteria found in the story.");
  } else {
    out.push("| Criterion | Tests |", "| --- | --- |");
    for (const c of coverage) {
      out.push(`| ${cell(c.criterion)} | ${c.testIds.length ? c.testIds.join(", ") : "NOT COVERED"} |`);
    }
    const uncovered = coverage.filter((c) => c.testIds.length === 0).length;
    out.push("", `Uncovered criteria: ${uncovered}`);
  }
  out.push("");

  out.push("## Test cases", "| ID | Type | Priority | Title |", "| --- | --- | --- | --- |");
  for (const tc of suite.testCases) {
    out.push(`| ${tc.id} | ${tc.type} | ${tc.priority} | ${cell(tc.title)} |`);
  }
  out.push("");

  out.push("## Assumptions");
  if (suite.assumptions.length) for (const a of suite.assumptions) out.push(`- ${a}`);
  else out.push("none");
  out.push("");

  out.push("## Files", `- Suite: ${files.suite}`, `- Spec: ${files.spec}`, "");
  return out.join("\n");
}

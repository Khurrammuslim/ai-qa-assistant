import { loadPrompt, render } from "./template.js";
import { parseBugAnalysis, type BugAnalysis } from "./bug-schema.js";
import { askStructured, type Deps } from "./structured.js";

export type AnalyzeOptions = { maxAttempts?: number };

export type AnalyzeResult = {
  analysis: BugAnalysis;
  meta: {
    attempts: number;
    durationMs: number;
    ungroundedHypotheses: string[];
  };
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function evidenceFound(evidence: string, report: string): boolean {
  const reportWords = new Set(norm(report).split(" "));
  const words = norm(evidence).split(" ").filter(Boolean);
  if (words.length === 0) return false;
  const hit = words.filter((w) => reportWords.has(w)).length;
  return hit / words.length >= 0.7;
}

export async function analyzeBug(
  report: string,
  opts: AnalyzeOptions = {},
  deps: Deps = {},
): Promise<AnalyzeResult> {
  if (!report.trim()) throw new Error("Bug report empty hai");

  const system = await loadPrompt("bug-analysis.system.v1.md");
  const userTemplate = await loadPrompt("bug-analysis.user.md");
  const prompt = render(userTemplate, { report });

  const { value, attempts, durationMs } = await askStructured(
    {
      system,
      prompt,
      parse: parseBugAnalysis,
      maxAttempts: opts.maxAttempts ?? 3,
      what: "Bug analysis",
    },
    deps,
  );

  const ungroundedHypotheses = value.hypotheses
    .filter((h) => !evidenceFound(h.evidence, report))
    .map((h) => h.cause);

  return { analysis: value, meta: { attempts, durationMs, ungroundedHypotheses } };
}

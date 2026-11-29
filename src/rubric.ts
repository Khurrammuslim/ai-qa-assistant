import type { TestCase, TestSuite } from "./schema.js";

export type Rubric = {
  mustCover: string[];
  forbidden: string[];
  minAssumptions?: number;
};

export type Score = {
  trace: number;
  coverage: number;
  missing: string[];
  forbiddenHits: string[];
  assumptionsOk: boolean;
  pass: boolean;
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function traceFound(traceTo: string, requirement: string): boolean {
  const req = new Set(norm(requirement).split(" "));
  const words = norm(traceTo).split(" ").filter(Boolean);
  if (words.length === 0) return false;
  const hit = words.filter((w) => req.has(w)).length;
  return hit / words.length >= 0.7;
}

function tcText(tc: TestCase): string {
  return [tc.title, ...tc.preconditions, ...tc.steps, tc.expected, tc.traceTo].join("\n");
}

export function scoreSuite(suite: TestSuite, requirement: string, rubric: Rubric): Score {
  const all = suite.testCases.map(tcText).join("\n");

  const traced = suite.testCases.filter((tc) => traceFound(tc.traceTo, requirement)).length;
  const trace = traced / suite.testCases.length;

  const missing = rubric.mustCover.filter((p) => !new RegExp(p, "i").test(all));
  const coverage = rubric.mustCover.length
    ? (rubric.mustCover.length - missing.length) / rubric.mustCover.length
    : 1;

  const forbiddenHits = rubric.forbidden.filter((p) => new RegExp(p, "i").test(all));
  const assumptionsOk = suite.assumptions.length >= (rubric.minAssumptions ?? 0);

  const pass = trace >= 0.9 && coverage >= 0.8 && forbiddenHits.length === 0 && assumptionsOk;
  return { trace, coverage, missing, forbiddenHits, assumptionsOk, pass };
}

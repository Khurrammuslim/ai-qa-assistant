import type { TestSuite } from "./schema.js";

export type CriterionCoverage = { criterion: string; testIds: string[] };

const words = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean);

export function extractCriteria(requirement: string): string[] {
  const lines = requirement.split(/\r?\n/);
  const start = lines.findIndex((l) => /acceptance criteria/i.test(l));
  if (start === -1) return [];
  return lines
    .slice(start + 1)
    .map((l) => l.match(/^\s*[-*]\s+(.*\S)\s*$/)?.[1])
    .filter((x): x is string => Boolean(x));
}

function overlap(a: string, b: string): number {
  const A = new Set(words(a));
  const B = new Set(words(b));
  if (A.size === 0 || B.size === 0) return 0;
  let common = 0;
  for (const w of A) if (B.has(w)) common++;
  return common / Math.min(A.size, B.size);
}

export function mapCriteria(
  criteria: string[],
  suite: TestSuite,
  threshold = 0.7,
): CriterionCoverage[] {
  return criteria.map((criterion) => ({
    criterion,
    testIds: suite.testCases
      .filter((tc) => overlap(criterion, tc.traceTo) >= threshold)
      .map((tc) => tc.id),
  }));
}

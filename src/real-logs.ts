import { stripVTControlCharacters } from "node:util";

export type PwError = { message?: string };
export type PwResult = { status: string; duration: number; errors?: PwError[] };
export type PwTest = { projectName: string; status: string; results: PwResult[] };
export type PwSpec = { title: string; file: string; line: number; tests: PwTest[] };
export type PwSuite = { title: string; specs?: PwSpec[]; suites?: PwSuite[] };
export type PwReport = { suites: PwSuite[] };

export type Env = { playwright: string; node: string; os: string; baseUrl: string };
export type CollectedBug = { name: string; markdown: string };

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

function* allSpecs(suites: PwSuite[]): Generator<PwSpec> {
  for (const suite of suites) {
    for (const spec of suite.specs ?? []) yield spec;
    yield* allSpecs(suite.suites ?? []);
  }
}

export function reportToBugs(report: PwReport, env: Env): CollectedBug[] {
  const bugs: CollectedBug[] = [];

  for (const spec of allSpecs(report.suites)) {
    const test = spec.tests[0];
    const result = test?.results[test.results.length - 1];
    if (!test || !result) continue;
    if (result.status !== "failed" && result.status !== "timedOut") continue;

    const message = (result.errors ?? [])
      .map((e) => stripVTControlCharacters(e.message ?? ""))
      .filter(Boolean)
      .join("\n\n");

    const m = spec.title.match(/^(F\d+):\s*(.*)$/);
    const id = m ? m[1].toLowerCase() : "bug";
    const title = m ? m[2] : spec.title;
    const name = `${id}-${slugify(title).slice(0, 30).replace(/-+$/, "")}`;

    const markdown = [
      `Title: ${title}`,
      ``,
      `Source: Playwright test "${spec.file}:${spec.line}" in project ${test.projectName}`,
      `Environment: Playwright ${env.playwright}, Node ${env.node}, ${env.os}, base URL ${env.baseUrl}`,
      `Result: ${result.status} after ${result.duration} ms`,
      ``,
      `Failure output:`,
      ``,
      message,
      ``,
    ].join("\n");

    bugs.push({ name, markdown });
  }
  return bugs;
}

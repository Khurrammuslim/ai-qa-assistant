import { readFile, mkdir, writeFile } from "node:fs/promises";
import { basename } from "node:path";
import {
  generateTestCases,
  type Deps,
  type GenerateOptions,
  type GenerateResult,
} from "./generator.js";
import { renderSpec } from "./converter.js";
import { scoreSuite, type Rubric, type Score } from "./rubric.js";
import { extractCriteria, mapCriteria, type CriterionCoverage } from "./traceability.js";
import { renderReport } from "./report.js";
import type { TestSuite } from "./schema.js";

export type Dirs = { outDir: string; specDir: string; evalDir: string };

export type PipelineOptions = {
  dirs?: Partial<Dirs>;
  generate?: GenerateOptions;
};

export type PipelineResult = {
  name: string;
  status: "PASS" | "REVIEW";
  suite: TestSuite;
  meta: GenerateResult["meta"];
  score?: Score;
  coverage: CriterionCoverage[];
  files: { suite: string; spec: string; report: string };
};

const DEFAULT_DIRS: Dirs = { outDir: "output", specDir: "generated", evalDir: "evals" };

async function loadRubric(path: string): Promise<Rubric | undefined> {
  try {
    return JSON.parse(await readFile(path, "utf-8")) as Rubric;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw e;
  }
}

export async function runPipeline(
  storyFile: string,
  options: PipelineOptions = {},
  deps: Deps = {},
): Promise<PipelineResult> {
  const dirs: Dirs = { ...DEFAULT_DIRS, ...options.dirs };
  const name = basename(storyFile, ".md");
  const requirement = await readFile(storyFile, "utf-8");

  const { suite, meta } = await generateTestCases(requirement, options.generate, deps);

  const rubric = await loadRubric(`${dirs.evalDir}/${name}.json`);
  const score = rubric ? scoreSuite(suite, requirement, rubric) : undefined;
  const coverage = mapCriteria(extractCriteria(requirement), suite);
  const uncovered = coverage.filter((c) => c.testIds.length === 0).length;
  const status: PipelineResult["status"] = (!score || score.pass) && uncovered === 0 ? "PASS" : "REVIEW";

  const files = {
    suite: `${dirs.outDir}/${name}.suite.json`,
    spec: `${dirs.specDir}/${name}.spec.ts`,
    report: `${dirs.outDir}/${name}.report.md`,
  };

  await mkdir(dirs.outDir, { recursive: true });
  await mkdir(dirs.specDir, { recursive: true });
  await writeFile(files.suite, JSON.stringify(suite, null, 2));
  await writeFile(files.spec, renderSpec(suite, files.suite));

  const result: PipelineResult = { name, status, suite, meta, score, coverage, files };
  await writeFile(files.report, renderReport(result));
  return result;
}

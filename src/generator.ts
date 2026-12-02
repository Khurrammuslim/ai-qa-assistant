import { loadPrompt, render } from "./template.js";
import { parseSuite, type TestSuite } from "./schema.js";
import { askStructured, type Deps } from "./structured.js";

export { GenerationError } from "./structured.js";
export type { AskFn, Deps } from "./structured.js";

export type GenerateOptions = {
  positive?: number;
  negative?: number;
  edge?: number;
  focus?: string;
  maxAttempts?: number;
  promptVersion?: "v1" | "v2";
};

export type Counts = { positive: number; negative: number; edge: number };

export type GenerateResult = {
  suite: TestSuite;
  meta: {
    attempts: number;
    durationMs: number;
    counts: Counts;
    countsOk: boolean;
  };
};

function countByType(suite: TestSuite): Counts {
  const counts: Counts = { positive: 0, negative: 0, edge: 0 };
  for (const tc of suite.testCases) counts[tc.type]++;
  return counts;
}

export async function generateTestCases(
  requirement: string,
  opts: GenerateOptions = {},
  deps: Deps = {},
): Promise<GenerateResult> {
  if (!requirement.trim()) throw new Error("Requirement empty hai");

  const version = opts.promptVersion ?? "v2";
  const want: Counts = {
    positive: opts.positive ?? 3,
    negative: opts.negative ?? 3,
    edge: opts.edge ?? 2,
  };

  const system = await loadPrompt(`test-case.system.${version}.md`);
  const userTemplate = await loadPrompt("test-case.user.md");
  const prompt = render(userTemplate, {
    requirement,
    ...want,
    focus: opts.focus ?? "functional behaviour",
  });

  const {
    value: suite,
    attempts,
    durationMs,
  } = await askStructured(
    { system, prompt, parse: parseSuite, maxAttempts: opts.maxAttempts ?? 3, what: "Test cases" },
    deps,
  );

  const counts = countByType(suite);
  const countsOk =
    counts.positive === want.positive &&
    counts.negative === want.negative &&
    counts.edge === want.edge;

  return { suite, meta: { attempts, durationMs, counts, countsOk } };
}

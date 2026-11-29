import { loadPrompt, render } from "./template.js";
import { parseSuite, type TestSuite } from "./schema.js";

export type AskFn = (
  prompt: string,
  opts?: { system?: string; json?: boolean; temperature?: number },
) => Promise<string>;

export type Deps = {
  ask?: AskFn;
  sleep?: (ms: number) => Promise<void>;
};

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

export class GenerationError extends Error {
  constructor(
    message: string,
    public readonly attempts: number,
    public readonly lastOutput?: string,
  ) {
    super(message);
    this.name = "GenerationError";
  }
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

function isRetryable(message: string): boolean {
  return /429|503|RESOURCE_EXHAUSTED|UNAVAILABLE/i.test(message);
}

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

  const ask: AskFn = deps.ask ?? (await import("./llm.js")).ask;
  const sleep = deps.sleep ?? defaultSleep;
  const maxAttempts = opts.maxAttempts ?? 3;
  const version = opts.promptVersion ?? "v2";
  const want: Counts = {
    positive: opts.positive ?? 3,
    negative: opts.negative ?? 3,
    edge: opts.edge ?? 2,
  };

  const system = await loadPrompt(`test-case.system.${version}.md`);
  const userTemplate = await loadPrompt("test-case.user.md");
  const basePrompt = render(userTemplate, {
    requirement,
    ...want,
    focus: opts.focus ?? "functional behaviour",
  });

  const started = Date.now();
  let prompt = basePrompt;
  let lastRaw = "";
  let lastError = "";

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let raw: string;
    try {
      raw = await ask(prompt, { system, json: true });
    } catch (e) {
      if (isRetryable(errMsg(e)) && attempt < maxAttempts) {
        await sleep(2000 * attempt);
        continue;
      }
      throw e;
    }

    try {
      const suite = parseSuite(raw);
      const counts = countByType(suite);
      const countsOk =
        counts.positive === want.positive &&
        counts.negative === want.negative &&
        counts.edge === want.edge;
      return {
        suite,
        meta: { attempts: attempt, durationMs: Date.now() - started, counts, countsOk },
      };
    } catch (e) {
      lastRaw = raw;
      lastError = errMsg(e);
      prompt =
        basePrompt +
        `\n\nYour previous answer was rejected:\n${lastError}\nReturn corrected JSON only.`;
    }
  }

  throw new GenerationError(
    `Test cases generate nahi hue (${maxAttempts} attempts).\n${lastError}`,
    maxAttempts,
    lastRaw,
  );
}

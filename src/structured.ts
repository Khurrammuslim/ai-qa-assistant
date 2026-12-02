export type AskFn = (
  prompt: string,
  opts?: { system?: string; json?: boolean; temperature?: number },
) => Promise<string>;

export type Deps = {
  ask?: AskFn;
  sleep?: (ms: number) => Promise<void>;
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

export type StructuredRequest<T> = {
  system: string;
  prompt: string;
  parse: (raw: string) => T;
  maxAttempts: number;
  what: string;
};

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

function isRetryable(message: string): boolean {
  return /429|503|RESOURCE_EXHAUSTED|UNAVAILABLE/i.test(message);
}

export async function askStructured<T>(
  req: StructuredRequest<T>,
  deps: Deps = {},
): Promise<{ value: T; attempts: number; durationMs: number }> {
  const ask: AskFn = deps.ask ?? (await import("./llm.js")).ask;
  const sleep = deps.sleep ?? defaultSleep;

  const started = Date.now();
  let prompt = req.prompt;
  let lastRaw = "";
  let lastError = "";

  for (let attempt = 1; attempt <= req.maxAttempts; attempt++) {
    let raw: string;
    try {
      raw = await ask(prompt, { system: req.system, json: true });
    } catch (e) {
      if (isRetryable(errMsg(e)) && attempt < req.maxAttempts) {
        await sleep(2000 * attempt);
        continue;
      }
      throw e;
    }

    try {
      const value = req.parse(raw);
      return { value, attempts: attempt, durationMs: Date.now() - started };
    } catch (e) {
      lastRaw = raw;
      lastError = errMsg(e);
      prompt =
        req.prompt +
        `\n\nYour previous answer was rejected:\n${lastError}\nReturn corrected JSON only.`;
    }
  }

  throw new GenerationError(
    `${req.what} generate nahi hue (${req.maxAttempts} attempts).\n${lastError}`,
    req.maxAttempts,
    lastRaw,
  );
}

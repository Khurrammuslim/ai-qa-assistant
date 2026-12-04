export class AppError extends Error {
  readonly hint?: string;

  constructor(message: string, options: { hint?: string; cause?: unknown } = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = new.target.name;
    if (options.hint) this.hint = options.hint;
  }
}

export function describeError(e: unknown): string {
  if (e instanceof AppError) return e.hint ? `${e.message}\nTip: ${e.hint}` : e.message;
  if (e instanceof Error) return e.message;
  return String(e);
}

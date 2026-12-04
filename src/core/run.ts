import { describeError } from "./errors.js";

export type FatalIo = {
  error: (message: string) => void;
  exit: (code: number) => void;
};

const realIo: FatalIo = {
  error: (message) => console.error(message),
  exit: (code) => process.exit(code),
};

export function handleFatal(e: unknown, io: FatalIo = realIo): void {
  io.error(describeError(e));
  if (process.env.DEBUG && e instanceof Error && e.stack) io.error(e.stack);
  io.exit(1);
}

export function runMain(main: () => Promise<void>): void {
  main().catch((e) => handleFatal(e));
}

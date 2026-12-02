import { Command, InvalidArgumentError } from "commander";

export type GenerateCliOptions = {
  positive?: number;
  negative?: number;
  edge?: number;
  focus?: string;
  prompt?: "v1" | "v2";
  maxAttempts?: number;
  out: string;
  specDir: string;
  pause: number;
};

export type StoriesOption = { storiesDir: string };
export type ListOptions = StoriesOption & { out: string; specDir: string };

export type Runner = {
  generate: (files: string[], opts: GenerateCliOptions) => Promise<void>;
  all: (opts: GenerateCliOptions & StoriesOption) => Promise<void>;
  create: (opts: GenerateCliOptions & StoriesOption) => Promise<void>;
  list: (opts: ListOptions) => Promise<void>;
};

export function parseCount(value: string): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 20) {
    throw new InvalidArgumentError("number 0 se 20 ke beech hona chahiye.");
  }
  return n;
}

function parsePrompt(value: string): "v1" | "v2" {
  if (value !== "v1" && value !== "v2") {
    throw new InvalidArgumentError("v1 ya v2 hona chahiye.");
  }
  return value;
}

function parseAttempts(value: string): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 10) {
    throw new InvalidArgumentError("number 1 se 10 ke beech hona chahiye.");
  }
  return n;
}

function parsePause(value: string): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 60) {
    throw new InvalidArgumentError("seconds 0 se 60 ke beech hone chahiye.");
  }
  return n;
}

function addGenerateOptions(cmd: Command): Command {
  return cmd
    .option("--positive <n>", "number of positive test cases (default 3)", parseCount)
    .option("--negative <n>", "number of negative test cases (default 3)", parseCount)
    .option("--edge <n>", "number of edge test cases (default 2)", parseCount)
    .option("--focus <text>", 'focus area, e.g. "security" or "boundaries"')
    .option("--prompt <version>", "prompt version: v1 or v2 (default v2)", parsePrompt)
    .option("--max-attempts <n>", "max LLM attempts per story (default 3)", parseAttempts)
    .option("--out <dir>", "folder for suite.json and report.md", "output")
    .option("--spec-dir <dir>", "folder for generated .spec.ts files", "generated")
    .option("--pause <seconds>", "pause between stories (free tier friendly)", parsePause, 6);
}

function assertMix(opts: GenerateCliOptions, cmd: Command): void {
  const total = (opts.positive ?? 3) + (opts.negative ?? 3) + (opts.edge ?? 2);
  if (total === 0) cmd.error("Kam az kam ek test type 1 ya zyada hona chahiye.");
}

const EXAMPLES = `
Examples:
  $ npm run qagen -- generate stories/login.md
  $ npm run qagen -- generate stories/login.md --positive 5 --negative 5 --edge 3 --focus "security"
  $ npm run qagen -- all --pause 10
  $ npm run qagen -- new
  $ npm run qagen -- list
`;

export function buildProgram(run: Runner, settings: { silent?: boolean } = {}): Command {
  const program = new Command();
  if (settings.silent) {
    program.exitOverride();
    program.configureOutput({ writeOut: () => {}, writeErr: () => {} });
  }

  program
    .name("qagen")
    .description("Generate Playwright test skeletons from requirements using an LLM")
    .version("0.1.0")
    .showHelpAfterError()
    .addHelpText("after", EXAMPLES);

  addGenerateOptions(
    program
      .command("generate")
      .description("Generate tests for one or more story files")
      .argument("<stories...>", "story .md files"),
  ).action(async (stories: string[], opts: GenerateCliOptions, cmd: Command) => {
    assertMix(opts, cmd);
    await run.generate(stories, opts);
  });

  addGenerateOptions(
    program
      .command("all")
      .description("Generate tests for every story in the stories folder")
      .option("--stories-dir <dir>", "folder with story .md files", "stories"),
  ).action(async (opts: GenerateCliOptions & StoriesOption, cmd: Command) => {
    assertMix(opts, cmd);
    await run.all(opts);
  });

  addGenerateOptions(
    program
      .command("new")
      .description("Interactive: paste a requirement, answer a few questions, get tests")
      .option("--stories-dir <dir>", "folder where the new story is saved", "stories"),
  ).action(async (opts: GenerateCliOptions & StoriesOption, cmd: Command) => {
    assertMix(opts, cmd);
    await run.create(opts);
  });

  program
    .command("list")
    .description("Show every story and which outputs exist for it")
    .option("--stories-dir <dir>", "folder with story .md files", "stories")
    .option("--out <dir>", "folder with suite.json and report.md", "output")
    .option("--spec-dir <dir>", "folder with generated .spec.ts files", "generated")
    .action(async (opts: ListOptions) => {
      await run.list(opts);
    });

  return program;
}

import { Command, InvalidArgumentError } from "commander";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { basename } from "node:path";
import { analyzeBug } from "./analyzer.js";
import { renderBugReport } from "./bug-report.js";

export type AnalyzeCliOptions = { maxAttempts?: number; out: string; pause: number };
export type AnalyzeRunner = (files: string[], opts: AnalyzeCliOptions) => Promise<void>;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function intBetween(min: number, max: number, hint: string) {
  return (value: string): number => {
    const n = Number(value);
    if (!Number.isInteger(n) || n < min || n > max) throw new InvalidArgumentError(hint);
    return n;
  };
}

async function analyzeMany(files: string[], opts: AnalyzeCliOptions): Promise<void> {
  const rows: Record<string, string | number>[] = [];
  let errors = 0;
  await mkdir(opts.out, { recursive: true });

  for (const [i, file] of files.entries()) {
    const name = basename(file, ".md");
    console.log(`\n[${i + 1}/${files.length}] ${file}`);
    try {
      const report = await readFile(file, "utf-8");
      const result = await analyzeBug(report, { maxAttempts: opts.maxAttempts });
      await writeFile(`${opts.out}/${name}.analysis.json`, JSON.stringify(result.analysis, null, 2));
      await writeFile(`${opts.out}/${name}.analysis.md`, renderBugReport(name, result));
      const a = result.analysis;
      rows.push({
        bug: name,
        severity: a.severity,
        priority: a.priority,
        category: a.category,
        missingInfo: a.missingInfo.length,
        hypotheses: a.hypotheses.length,
        ungrounded: result.meta.ungroundedHypotheses.length,
        attempts: result.meta.attempts,
      });
    } catch (e) {
      errors++;
      const note = e instanceof Error ? e.message.split("\n")[0] : String(e);
      rows.push({
        bug: name,
        severity: "ERROR",
        priority: "-",
        category: "-",
        missingInfo: 0,
        hypotheses: 0,
        ungrounded: 0,
        attempts: 0,
      });
      console.error(`ERROR ${name}: ${note}`);
    }
    if (i < files.length - 1 && opts.pause > 0) await sleep(opts.pause * 1000);
  }

  console.log("");
  console.table(rows);
  console.log(`Reports: ${opts.out}/<bug>.analysis.md`);
  if (errors > 0) process.exitCode = 1;
}

export function registerAnalyze(program: Command, runner: AnalyzeRunner = analyzeMany): void {
  program
    .command("analyze")
    .description("Triage one or more bug reports (severity, priority, missing info, hypotheses)")
    .argument("<bugs...>", "bug report .md files")
    .option("--max-attempts <n>", "max LLM attempts per bug (default 3)", intBetween(1, 10, "number 1 se 10 ke beech hona chahiye."))
    .option("--out <dir>", "folder for analysis.json and analysis.md", "output/bugs")
    .option("--pause <seconds>", "pause between bugs (free tier friendly)", intBetween(0, 60, "seconds 0 se 60 ke beech hone chahiye."), 6)
    .addHelpText("after", "\nExamples:\n  $ npm run qagen -- analyze bugs/login-lockout.md\n  $ npm run qagen -- analyze bugs/*.md --pause 10\n")
    .action(async (files: string[], opts: AnalyzeCliOptions) => {
      await runner(files, opts);
    });
}

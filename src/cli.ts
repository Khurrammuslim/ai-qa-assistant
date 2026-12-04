import { readdir, mkdir, writeFile, access } from "node:fs/promises";
import { createInterface, type Interface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { basename } from "node:path";
import {
  buildProgram,
  parseCount,
  type GenerateCliOptions,
  type Runner,
} from "./cli-program.js";
import { runPipeline } from "./pipeline.js";
import { registerAnalyze } from "./cli-analyze.js";
import { registerJiraCreate } from "./cli-jira.js";
import { registerTriage } from "./cli-triage.js";

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

async function runMany(files: string[], opts: GenerateCliOptions): Promise<void> {
  const rows: Record<string, string | number>[] = [];
  let errors = 0;

  for (const [i, file] of files.entries()) {
    console.log(`\n[${i + 1}/${files.length}] ${file}`);
    const story = basename(file, ".md");
    try {
      const r = await runPipeline(file, {
        dirs: { outDir: opts.out, specDir: opts.specDir },
        generate: {
          positive: opts.positive,
          negative: opts.negative,
          edge: opts.edge,
          focus: opts.focus,
          maxAttempts: opts.maxAttempts,
          promptVersion: opts.prompt,
        },
      });
      const covered = r.coverage.filter((c) => c.testIds.length > 0).length;
      rows.push({
        story,
        status: r.status,
        tests: r.suite.testCases.length,
        attempts: r.meta.attempts,
        criteria: r.coverage.length ? `${covered}/${r.coverage.length}` : "n/a",
        rubric: r.score ? (r.score.pass ? "PASS" : "FAIL") : "n/a",
        seconds: Math.round(r.meta.durationMs / 1000),
      });
    } catch (e) {
      errors++;
      const note = e instanceof Error ? e.message.split("\n")[0] : String(e);
      rows.push({ story, status: "ERROR", tests: 0, attempts: 0, criteria: "-", rubric: "-", seconds: 0 });
      console.error(`ERROR ${story}: ${note}`);
    }
    if (i < files.length - 1 && opts.pause > 0) await sleep(opts.pause * 1000);
  }

  console.log("");
  console.table(rows);
  console.log(`Reports: ${opts.out}/<story>.report.md | Specs: ${opts.specDir}/<story>.spec.ts`);
  if (errors > 0) process.exitCode = 1;
}

function readUntilDot(rl: Interface): Promise<string[]> {
  return new Promise((resolve) => {
    const lines: string[] = [];
    const finish = () => {
      rl.off("line", onLine);
      resolve(lines);
    };
    const onLine = (line: string) => {
      if (line.trim() === ".") finish();
      else lines.push(line);
    };
    rl.on("line", onLine);
    rl.once("close", finish);
  });
}

async function askCount(rl: Interface, label: string, fallback: number): Promise<number> {
  for (;;) {
    const answer = (await rl.question(`${label} [${fallback}]: `)).trim();
    if (answer === "") return fallback;
    try {
      return parseCount(answer);
    } catch {
      console.log("Number 0 se 20 ke beech do.");
    }
  }
}

async function createInteractive(opts: GenerateCliOptions & { storiesDir: string }): Promise<void> {
  const rl = createInterface({ input: stdin, output: stdout });
  try {
    const rawName = (await rl.question("Story ka naam (e.g. checkout): ")).trim();
    const name = slugify(rawName);
    if (!name) throw new Error("Naam khali hai.");

    const target = `${opts.storiesDir}/${name}.md`;
    if (await exists(target)) {
      const ok = (await rl.question(`${target} pehle se hai. Overwrite? (y/N): `)).trim().toLowerCase();
      if (ok !== "y") {
        console.log("Cancel kiya.");
        return;
      }
    }

    console.log("\nRequirement paste karo.");
    console.log("Tip: 'Acceptance criteria:' likho aur uske neeche '- ' wali bullets, taake traceability chale.");
    console.log("Khatam karne ke liye ek alag line pe sirf '.' likho:\n");
    const lines = await readUntilDot(rl);
    if (lines.join("").trim() === "") throw new Error("Requirement khali hai.");

    const positive = await askCount(rl, "Positive tests", opts.positive ?? 3);
    const negative = await askCount(rl, "Negative tests", opts.negative ?? 3);
    const edge = await askCount(rl, "Edge tests", opts.edge ?? 2);
    if (positive + negative + edge === 0) throw new Error("Kam az kam ek test type 1 ya zyada hona chahiye.");
    const focusAnswer = (await rl.question("Focus area (Enter = default): ")).trim();

    const body = lines.join("\n").trim();
    const content = body.startsWith("#") ? `${body}\n` : `# ${rawName}\n\n${body}\n`;
    await mkdir(opts.storiesDir, { recursive: true });
    await writeFile(target, content);
    console.log(`\nSaved: ${target}`);

    rl.close();
    await runMany([target], { ...opts, positive, negative, edge, focus: focusAnswer || opts.focus });
  } finally {
    rl.close();
  }
}

const runner: Runner = {
  generate: (files, opts) => runMany(files, opts),

  all: async (opts) => {
    const files = (await readdir(opts.storiesDir))
      .filter((f) => f.endsWith(".md"))
      .sort()
      .map((f) => `${opts.storiesDir}/${f}`);
    if (files.length === 0) throw new Error(`${opts.storiesDir}/ mein koi .md story nahi mili.`);
    await runMany(files, opts);
  },

  create: createInteractive,

  list: async (opts) => {
    const stories = (await readdir(opts.storiesDir)).filter((f) => f.endsWith(".md")).sort();
    const rows: Record<string, string>[] = [];
    for (const file of stories) {
      const name = basename(file, ".md");
      rows.push({
        story: name,
        rubric: (await exists(`evals/${name}.json`)) ? "yes" : "no",
        suite: (await exists(`${opts.out}/${name}.suite.json`)) ? "yes" : "no",
        spec: (await exists(`${opts.specDir}/${name}.spec.ts`)) ? "yes" : "no",
        report: (await exists(`${opts.out}/${name}.report.md`)) ? "yes" : "no",
      });
    }
    console.table(rows);
  },
};

const program = buildProgram(runner);
registerAnalyze(program);
registerJiraCreate(program);
registerTriage(program);

program.parseAsync(process.argv).catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});

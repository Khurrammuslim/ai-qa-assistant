import { readdir } from "node:fs/promises";
import { basename } from "node:path";
import { runPipeline } from "./pipeline.js";

const PAUSE_MS = 6000;
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function main() {
  const args = process.argv.slice(2);
  let files: string[];
  if (args.includes("--all")) {
    files = (await readdir("stories"))
      .filter((f) => f.endsWith(".md"))
      .sort()
      .map((f) => `stories/${f}`);
  } else if (args.length > 0) {
    files = args;
  } else {
    files = ["stories/login.md"];
  }

  const rows: Record<string, string | number>[] = [];
  let errors = 0;

  for (const [i, file] of files.entries()) {
    console.log(`\n[${i + 1}/${files.length}] ${file}`);
    const story = basename(file, ".md");
    try {
      const r = await runPipeline(file);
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
    if (i < files.length - 1) await sleep(PAUSE_MS);
  }

  console.log("");
  console.table(rows);
  console.log("Reports: output/<story>.report.md | Specs: generated/<story>.spec.ts");
  if (errors > 0) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

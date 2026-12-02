import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { analyzeBug } from "./analyzer.js";
import { renderBugReport } from "./bug-report.js";
import { scoreBugAnalysis, type BugRubric } from "./bug-rubric.js";

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function intArg(value: string, name: string, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new Error(`--${name} ${min} se ${max} ke beech ka number hona chahiye.`);
  }
  return n;
}

type RunRow = {
  name: string;
  id: string;
  run: number;
  pass: boolean;
  severity: string;
  category: string;
  score: string;
  ungrounded: number;
  attempts: number;
  failures: string[];
};

async function main() {
  const { values } = parseArgs({
    options: {
      runs: { type: "string", default: "2" },
      pause: { type: "string", default: "6" },
    },
  });
  const runs = intArg(values.runs ?? "2", "runs", 1, 5);
  const pause = intArg(values.pause ?? "6", "pause", 0, 60);

  const files = (await readdir("bugs/real")).filter((f) => f.endsWith(".md")).sort();
  if (files.length === 0) throw new Error("bugs/real/ khali hai. Pehle chalao: npm run collect-logs");

  await mkdir("output/bug-eval", { recursive: true });
  const rows: RunRow[] = [];
  const total = files.length * runs;
  let n = 0;

  for (const file of files) {
    const name = file.replace(".md", "");
    const id = name.split("-")[0];
    const report = await readFile(`bugs/real/${file}`, "utf-8");
    const rubric = JSON.parse(await readFile(`evals-bugs/${id}.json`, "utf-8")) as BugRubric;

    for (let k = 1; k <= runs; k++) {
      n++;
      console.log(`[${n}/${total}] ${name} (run ${k})`);
      try {
        const r = await analyzeBug(report);
        const s = scoreBugAnalysis(r, rubric);
        await writeFile(`output/bug-eval/${name}.run${k}.analysis.md`, renderBugReport(name, r));
        rows.push({
          name,
          id,
          run: k,
          pass: s.pass,
          severity: r.analysis.severity,
          category: r.analysis.category,
          score: `${s.passed}/${s.applicable}`,
          ungrounded: r.meta.ungroundedHypotheses.length,
          attempts: r.meta.attempts,
          failures: s.failures,
        });
      } catch (e) {
        const note = e instanceof Error ? e.message.split("\n")[0] : String(e);
        rows.push({
          name,
          id,
          run: k,
          pass: false,
          severity: "ERROR",
          category: "-",
          score: "0/0",
          ungrounded: 0,
          attempts: 0,
          failures: [note],
        });
      }
      if (n < total && pause > 0) await sleep(pause * 1000);
    }
  }

  console.log("\nPer run:");
  console.table(
    rows.map((r) => ({
      case: r.id,
      run: r.run,
      result: r.pass ? "PASS" : "FAIL",
      score: r.score,
      severity: r.severity,
      category: r.category,
      ungrounded: r.ungrounded,
      attempts: r.attempts,
    })),
  );

  console.log("\nProblems:");
  for (const r of rows.filter((x) => !x.pass)) {
    console.log(`- ${r.id} run ${r.run}: ${r.failures.join(" | ")}`);
  }

  console.log("\nPer case (consistency across runs):");
  const ids = [...new Set(rows.map((r) => r.id))];
  console.table(
    ids.map((id) => {
      const r = rows.filter((x) => x.id === id);
      return {
        case: id,
        passed: `${r.filter((x) => x.pass).length}/${r.length}`,
        severities: [...new Set(r.map((x) => x.severity))].join(", "),
        categories: [...new Set(r.map((x) => x.category))].join(", "),
      };
    }),
  );

  const passedAll = rows.filter((r) => r.pass).length;
  console.log(`Overall: ${passedAll}/${rows.length} runs PASS`);

  await writeFile("output/bug-eval-report.json", JSON.stringify(rows, null, 2));
  console.log("Saved: output/bug-eval-report.json and output/bug-eval/*.analysis.md");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});

import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { generateTestCases } from "./generator.js";
import { scoreSuite, type Rubric } from "./rubric.js";

const VERSIONS = ["v1", "v2"] as const;
const PAUSE_MS = 6000;
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const pct = (n: number) => `${Math.round(n * 100)}%`;

type Row = {
  version: string;
  story: string;
  result: "PASS" | "FAIL" | "ERROR";
  attempts: number;
  countsOk: boolean;
  trace: number;
  coverage: number;
  missing: string[];
  forbiddenHits: string[];
  assumptionsOk: boolean;
  note?: string;
};

async function main() {
  const stories = (await readdir("stories")).filter((f) => f.endsWith(".md")).sort();
  await mkdir("output/eval", { recursive: true });
  const rows: Row[] = [];

  for (const version of VERSIONS) {
    for (const file of stories) {
      const story = file.replace(".md", "");
      const requirement = await readFile(`stories/${file}`, "utf-8");
      const rubric: Rubric = JSON.parse(await readFile(`evals/${story}.json`, "utf-8"));
      console.log(`Running ${version} / ${story} ...`);

      try {
        const { suite, meta } = await generateTestCases(requirement, { promptVersion: version });
        const s = scoreSuite(suite, requirement, rubric);
        await writeFile(`output/eval/${version}-${story}.json`, JSON.stringify(suite, null, 2));
        rows.push({
          version,
          story,
          result: s.pass ? "PASS" : "FAIL",
          attempts: meta.attempts,
          countsOk: meta.countsOk,
          trace: s.trace,
          coverage: s.coverage,
          missing: s.missing,
          forbiddenHits: s.forbiddenHits,
          assumptionsOk: s.assumptionsOk,
        });
      } catch (e) {
        rows.push({
          version,
          story,
          result: "ERROR",
          attempts: 0,
          countsOk: false,
          trace: 0,
          coverage: 0,
          missing: [],
          forbiddenHits: [],
          assumptionsOk: false,
          note: e instanceof Error ? e.message.split("\n")[0] : String(e),
        });
      }
      await sleep(PAUSE_MS);
    }
  }

  console.table(
    rows.map((r) => ({
      version: r.version,
      story: r.story,
      result: r.result,
      attempts: r.attempts,
      countsOk: r.countsOk,
      trace: pct(r.trace),
      coverage: pct(r.coverage),
      forbidden: r.forbiddenHits.length,
      assumptionsOk: r.assumptionsOk,
    })),
  );

  console.log("\nProblems:");
  for (const r of rows.filter((x) => x.result !== "PASS")) {
    console.log(
      `- ${r.version} ${r.story}: ${r.result}` +
        (r.missing.length ? ` | missing: ${r.missing.join(", ")}` : "") +
        (r.forbiddenHits.length ? ` | invented: ${r.forbiddenHits.join(", ")}` : "") +
        (r.note ? ` | ${r.note}` : ""),
    );
  }

  console.log("\nSummary:");
  for (const v of VERSIONS) {
    const r = rows.filter((x) => x.version === v);
    const passed = r.filter((x) => x.result === "PASS").length;
    const avg = (k: "trace" | "coverage") => pct(r.reduce((a, x) => a + x[k], 0) / r.length);
    console.log(`${v}: ${passed}/${r.length} PASS | avg trace ${avg("trace")} | avg coverage ${avg("coverage")}`);
  }

  await writeFile("output/eval-report.json", JSON.stringify(rows, null, 2));
  console.log("\nSaved: output/eval-report.json and output/eval/*.json");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

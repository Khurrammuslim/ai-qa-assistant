import { readFile, mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import { reportToBugs, type PwReport } from "./real-logs.js";

async function main() {
  let raw: string;
  try {
    raw = await readFile("demo-app/results.json", "utf-8");
  } catch {
    throw new Error("demo-app/results.json nahi mili. Pehle chalao: npm run demo:run");
  }

  const report = JSON.parse(raw) as PwReport;
  const pkg = JSON.parse(await readFile("node_modules/@playwright/test/package.json", "utf-8"));

  const bugs = reportToBugs(report, {
    playwright: pkg.version as string,
    node: process.version,
    os: `${os.type()} ${os.release()}`,
    baseUrl: "http://localhost:3100",
  });

  await mkdir("bugs/real", { recursive: true });
  for (const bug of bugs) {
    await writeFile(`bugs/real/${bug.name}.md`, bug.markdown);
    console.log(`bugs/real/${bug.name}.md`);
  }
  console.log(`\nCollected ${bugs.length} failing tests as bug reports.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});

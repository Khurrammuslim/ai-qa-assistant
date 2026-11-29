import { readFile, mkdir, writeFile } from "node:fs/promises";
import { generateTestCases } from "./generator.js";

async function main() {
  const file = process.argv[2] ?? "stories/login.md";
  const requirement = await readFile(file, "utf-8");

  const { suite, meta } = await generateTestCases(requirement);

  console.log(`Feature: ${suite.feature}`);
  console.log("Assumptions:", suite.assumptions.length ? suite.assumptions : "none");
  console.table(
    suite.testCases.map(({ id, title, type, priority }) => ({ id, title, type, priority })),
  );
  console.log("Counts:", meta.counts, "| matches request:", meta.countsOk);
  console.log(`Attempts: ${meta.attempts} | Time: ${meta.durationMs} ms`);

  await mkdir("output", { recursive: true });
  const name = file.split("/").pop()!.replace(".md", "");
  const outFile = `output/${name}.suite.json`;
  await writeFile(outFile, JSON.stringify(suite, null, 2));
  console.log(`Saved: ${outFile}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

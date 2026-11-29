import { readFile, mkdir, writeFile } from "node:fs/promises";
import { generateTestSuite } from "./generator.js";

async function main() {
  const file = process.argv[2] ?? "stories/login.md";
  const requirement = await readFile(file, "utf-8");
  const requested = { positive: 3, negative: 3, edge: 2 };

  const suite = await generateTestSuite(requirement, requested);

  const counts = { positive: 0, negative: 0, edge: 0 };
  for (const tc of suite.testCases) counts[tc.type]++;

  console.log(`Feature: ${suite.feature}`);
  console.log("Assumptions:", suite.assumptions.length ? suite.assumptions : "none");
  console.table(
    suite.testCases.map(({ id, title, type, priority }) => ({ id, title, type, priority })),
  );
  console.log("Counts:", counts, "| requested:", requested);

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

import { readFile, mkdir, writeFile } from "node:fs/promises";
import { ask } from "./llm.js";
import { TEST_CASE_SYSTEM, buildPrompt } from "./prompts.js";

type TestCase = {
  id: string;
  title: string;
  type: "positive" | "negative" | "edge";
  preconditions: string;
  steps: string[];
  expected: string;
};

function isTestCase(x: unknown): x is TestCase {
  const t = x as Partial<TestCase>;
  return (
    typeof t?.id === "string" &&
    typeof t.title === "string" &&
    ["positive", "negative", "edge"].includes(t.type as string) &&
    typeof t.preconditions === "string" &&
    Array.isArray(t.steps) &&
    typeof t.expected === "string"
  );
}

async function main() {
  const file = process.argv[2] ?? "stories/login.md";
  const story = await readFile(file, "utf-8");

  const raw = await ask(buildPrompt(story), { system: TEST_CASE_SYSTEM, json: true });
  const parsed: unknown = JSON.parse(raw);

  if (!Array.isArray(parsed) || !parsed.every(isTestCase)) {
    throw new Error("Model output ki shape galat hai:\n" + raw);
  }

  console.table(parsed.map(({ id, title, type }) => ({ id, title, type })));

  await mkdir("output", { recursive: true });
  const name = file.split("/").pop()!.replace(".md", "");
  const outFile = `output/${name}.testcases.json`;
  await writeFile(outFile, JSON.stringify(parsed, null, 2));
  console.log(`Saved: ${outFile} (${parsed.length} test cases)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

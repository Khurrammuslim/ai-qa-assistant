import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runPipeline } from "./pipeline.js";

const STORY = `# Demo

Acceptance criteria:
- Valid credentials redirect the user to /dashboard.
- Invalid credentials show an error.
`;

const CRITERIA = [
  "Valid credentials redirect the user to /dashboard.",
  "Invalid credentials show an error.",
];

function suiteJson(traces: string[]): string {
  return JSON.stringify({
    feature: "Demo",
    assumptions: ["Session length is unknown"],
    testCases: traces.map((traceTo, i) => ({
      id: `TC-${String(i + 1).padStart(3, "0")}`,
      title: `Sample test ${i + 1}`,
      type: i === 0 ? "positive" : "negative",
      priority: "P1",
      preconditions: [],
      steps: ["Do something"],
      expected: "Something happens",
      traceTo,
    })),
  });
}

async function setup() {
  const root = await mkdtemp(join(tmpdir(), "flow-"));
  const storyFile = join(root, "demo.md");
  await writeFile(storyFile, STORY);
  const dirs = {
    outDir: join(root, "output"),
    specDir: join(root, "generated"),
    evalDir: join(root, "evals"),
  };
  return { storyFile, dirs };
}

const noSleep = async () => {};

test("happy path writes suite, spec and report and returns PASS", async () => {
  const { storyFile, dirs } = await setup();
  const ask = async () => suiteJson(CRITERIA);
  const r = await runPipeline(storyFile, { dirs }, { ask, sleep: noSleep });

  assert.equal(r.status, "PASS");
  assert.match(await readFile(r.files.spec, "utf-8"), /test\.fixme\(/);
  const report = await readFile(r.files.report, "utf-8");
  assert.match(report, /Status: PASS/);
  assert.match(report, /TC-001/);
  assert.equal(JSON.parse(await readFile(r.files.suite, "utf-8")).feature, "Demo");
});

test("an uncovered criterion makes the status REVIEW", async () => {
  const { storyFile, dirs } = await setup();
  const ask = async () => suiteJson([CRITERIA[0], CRITERIA[0]]);
  const r = await runPipeline(storyFile, { dirs }, { ask, sleep: noSleep });

  assert.equal(r.status, "REVIEW");
  assert.deepEqual(r.coverage[1].testIds, []);
  assert.match(await readFile(r.files.report, "utf-8"), /NOT COVERED/);
});

test("a failing rubric makes the status REVIEW", async () => {
  const { storyFile, dirs } = await setup();
  await mkdir(dirs.evalDir, { recursive: true });
  await writeFile(
    join(dirs.evalDir, "demo.json"),
    JSON.stringify({ mustCover: ["nonexistent-thing"], forbidden: [] }),
  );
  const ask = async () => suiteJson(CRITERIA);
  const r = await runPipeline(storyFile, { dirs }, { ask, sleep: noSleep });

  assert.equal(r.status, "REVIEW");
  assert.equal(r.score?.pass, false);
});

test("a generation error propagates and writes no spec", async () => {
  const { storyFile, dirs } = await setup();
  const ask = async () => {
    throw new Error("401 API key not valid");
  };
  await assert.rejects(runPipeline(storyFile, { dirs }, { ask, sleep: noSleep }), /401/);
  await assert.rejects(readFile(join(dirs.specDir, "demo.spec.ts"), "utf-8"));
});

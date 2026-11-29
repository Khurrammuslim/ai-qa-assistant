import { test } from "node:test";
import assert from "node:assert/strict";
import { generateTestCases, GenerationError } from "./generator.js";

type T = "positive" | "negative" | "edge";

function makeSuite(types: T[]): string {
  return JSON.stringify({
    feature: "Login",
    assumptions: [],
    testCases: types.map((type, i) => ({
      id: `TC-${String(i + 1).padStart(3, "0")}`,
      title: `Sample ${type} test ${i + 1}`,
      type,
      priority: "P2",
      preconditions: [],
      steps: ["Do something"],
      expected: "Something happens",
      traceTo: "Some requirement",
    })),
  });
}

const GOOD: T[] = [
  "positive", "positive", "positive",
  "negative", "negative", "negative",
  "edge", "edge",
];
const noSleep = async () => {};

test("returns a validated suite on the first attempt", async () => {
  const ask = async () => makeSuite(GOOD);
  const { suite, meta } = await generateTestCases("some requirement", {}, { ask, sleep: noSleep });
  assert.equal(suite.testCases.length, 8);
  assert.equal(meta.attempts, 1);
  assert.equal(meta.countsOk, true);
});

test("retries with a repair prompt after invalid JSON", async () => {
  const prompts: string[] = [];
  const answers = ["not json", makeSuite(GOOD)];
  const ask = async (p: string) => {
    prompts.push(p);
    return answers.shift()!;
  };
  const { meta } = await generateTestCases("req", {}, { ask, sleep: noSleep });
  assert.equal(meta.attempts, 2);
  assert.match(prompts[1], /rejected/);
});

test("throws GenerationError after maxAttempts invalid answers", async () => {
  let calls = 0;
  const ask = async () => {
    calls++;
    return "{}";
  };
  await assert.rejects(
    generateTestCases("req", { maxAttempts: 3 }, { ask, sleep: noSleep }),
    (e: unknown) => e instanceof GenerationError && e.attempts === 3,
  );
  assert.equal(calls, 3);
});

test("retries on a 429 rate limit error", async () => {
  let calls = 0;
  let slept = 0;
  const ask = async () => {
    calls++;
    if (calls === 1) throw new Error("429 RESOURCE_EXHAUSTED");
    return makeSuite(GOOD);
  };
  const { meta } = await generateTestCases("req", {}, {
    ask,
    sleep: async () => {
      slept++;
    },
  });
  assert.equal(meta.attempts, 2);
  assert.equal(slept, 1);
});

test("does not retry a 401 error", async () => {
  let calls = 0;
  const ask = async () => {
    calls++;
    throw new Error("401 API key not valid");
  };
  await assert.rejects(generateTestCases("req", {}, { ask, sleep: noSleep }), /401/);
  assert.equal(calls, 1);
});

test("rejects an empty requirement", async () => {
  await assert.rejects(generateTestCases("   ", {}, { ask: async () => "" }), /Requirement/);
});

test("reports countsOk=false when the mix differs from the request", async () => {
  const ask = async () => makeSuite(["positive", "negative"]);
  const { meta } = await generateTestCases("req", {}, { ask, sleep: noSleep });
  assert.equal(meta.countsOk, false);
});

test("rejects duplicate test case ids", async () => {
  const dup = JSON.parse(makeSuite(GOOD));
  dup.testCases[1].id = "TC-001";
  const ask = async () => JSON.stringify(dup);
  await assert.rejects(
    generateTestCases("req", { maxAttempts: 1 }, { ask, sleep: noSleep }),
    GenerationError,
  );
});

test("loads the requested prompt version", async () => {
  const systems: string[] = [];
  const ask = async (_p: string, o?: { system?: string }) => {
    systems.push(o?.system ?? "");
    return makeSuite(GOOD);
  };
  await generateTestCases("req", { promptVersion: "v1" }, { ask, sleep: noSleep });
  await generateTestCases("req", { promptVersion: "v2" }, { ask, sleep: noSleep });
  assert.ok(!systems[0].includes("Cover EVERY"));
  assert.ok(systems[1].includes("Cover EVERY"));
});

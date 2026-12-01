import { test } from "node:test";
import assert from "node:assert/strict";
import { extractCriteria, mapCriteria } from "./traceability.js";
import type { TestSuite } from "./schema.js";

const story = `# Demo

Some intro text.
- This bullet is before the criteria and must be ignored

Acceptance criteria:
- Valid credentials redirect the user to /dashboard.
- Invalid credentials show an error.
`;

function suiteWithTraces(traces: string[]): TestSuite {
  return {
    feature: "Demo",
    assumptions: [],
    testCases: traces.map((traceTo, i) => ({
      id: `TC-00${i + 1}`,
      title: `Sample test ${i + 1}`,
      type: "positive" as const,
      priority: "P1" as const,
      preconditions: [],
      steps: ["Do something"],
      expected: "Something happens",
      traceTo,
    })),
  };
}

test("extractCriteria returns only the bullets after the criteria heading", () => {
  assert.deepEqual(extractCriteria(story), [
    "Valid credentials redirect the user to /dashboard.",
    "Invalid credentials show an error.",
  ]);
});

test("extractCriteria returns an empty list when there are no criteria", () => {
  assert.deepEqual(extractCriteria("# Password reset\n\nUsers should be able to reset their password."), []);
});

test("mapCriteria links tests to criteria and leaves gaps empty", () => {
  const criteria = extractCriteria(story);
  const suite = suiteWithTraces(["Valid credentials redirect the user to /dashboard."]);
  const result = mapCriteria(criteria, suite);
  assert.deepEqual(result[0].testIds, ["TC-001"]);
  assert.deepEqual(result[1].testIds, []);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreSuite, type Rubric } from "./rubric.js";
import type { TestSuite } from "./schema.js";

const requirement =
  "Valid credentials redirect the user to /dashboard. Invalid credentials show the error Invalid email or password.";

function suiteWith(
  overrides: Partial<TestSuite["testCases"][number]> = {},
  assumptions: string[] = [],
): TestSuite {
  return {
    feature: "Login",
    assumptions,
    testCases: [
      {
        id: "TC-001",
        title: "Valid login redirects",
        type: "positive",
        priority: "P1",
        preconditions: [],
        steps: ["Submit valid credentials"],
        expected: "User lands on /dashboard",
        traceTo: "Valid credentials redirect the user to /dashboard",
        ...overrides,
      },
      {
        id: "TC-002",
        title: "Invalid login shows error",
        type: "negative",
        priority: "P1",
        preconditions: [],
        steps: ["Submit wrong password"],
        expected: "Error Invalid email or password is shown",
        traceTo: "Invalid credentials show the error Invalid email or password",
      },
    ],
  };
}

const rubric: Rubric = { mustCover: ["/dashboard", "Invalid email or password"], forbidden: ["captcha"] };

test("passes a grounded suite that covers everything", () => {
  const s = scoreSuite(suiteWith(), requirement, rubric);
  assert.equal(s.pass, true);
  assert.equal(s.trace, 1);
  assert.equal(s.coverage, 1);
});

test("flags missing coverage", () => {
  const r: Rubric = { mustCover: ["/dashboard", "Invalid email or password", "lock"], forbidden: [] };
  const s = scoreSuite(suiteWith(), requirement, r);
  assert.deepEqual(s.missing, ["lock"]);
  assert.equal(s.pass, false);
});

test("flags forbidden (invented) content", () => {
  const s = scoreSuite(suiteWith({ steps: ["Solve the captcha"] }), requirement, rubric);
  assert.deepEqual(s.forbiddenHits, ["captcha"]);
  assert.equal(s.pass, false);
});

test("flags an invented traceTo", () => {
  const s = scoreSuite(
    suiteWith({ traceTo: "Users can log in with fingerprint scanner" }),
    requirement,
    rubric,
  );
  assert.equal(s.trace, 0.5);
  assert.equal(s.pass, false);
});

test("needs the minimum number of assumptions", () => {
  const r: Rubric = { ...rubric, minAssumptions: 2 };
  const s = scoreSuite(suiteWith({}, ["only one"]), requirement, r);
  assert.equal(s.assumptionsOk, false);
  assert.equal(s.pass, false);
});

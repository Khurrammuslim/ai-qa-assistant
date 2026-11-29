import { test } from "node:test";
import assert from "node:assert/strict";
import { renderSpec } from "./converter.js";
import type { TestSuite } from "./schema.js";

function suite(overrides: Partial<TestSuite["testCases"][number]> = {}, assumptions: string[] = []): TestSuite {
  return {
    feature: "Login",
    assumptions,
    testCases: [
      {
        id: "TC-001",
        title: "Valid login redirects",
        type: "positive",
        priority: "P1",
        preconditions: ["User exists"],
        steps: ["Open /login", "Submit valid credentials"],
        expected: "User lands on /dashboard",
        traceTo: "Valid credentials redirect the user to /dashboard",
        ...overrides,
      },
      {
        id: "TC-002",
        title: "Wrong password shows error",
        type: "negative",
        priority: "P2",
        preconditions: [],
        steps: ["Submit wrong password"],
        expected: "Error is shown",
        traceTo: "Invalid credentials show the error",
      },
    ],
  };
}

test("creates a describe block and one test.fixme per test case", () => {
  const out = renderSpec(suite(), "output/login.suite.json");
  assert.match(out, /test\.describe\("Login"/);
  assert.equal((out.match(/test\.fixme\(/g) ?? []).length, 2);
});

test("adds tags and the traceTo annotation", () => {
  const out = renderSpec(suite(), "output/login.suite.json");
  assert.match(out, /tag: \["@P1","@positive"\]/);
  assert.match(out, /type: "traceTo", description: "Valid credentials redirect the user to \/dashboard"/);
});

test("renders every step as a numbered test.step plus an expectation step", () => {
  const out = renderSpec(suite(), "output/login.suite.json");
  assert.match(out, /test\.step\("1\. Open \/login"/);
  assert.match(out, /test\.step\("2\. Submit valid credentials"/);
  assert.match(out, /test\.step\("Expect: User lands on \/dashboard"/);
});

test("escapes quotes in titles", () => {
  const out = renderSpec(suite({ title: 'Say "hi" now' }), "output/login.suite.json");
  assert.ok(out.includes('"TC-001: Say \\"hi\\" now"'));
});

test("a newline in a precondition cannot inject code", () => {
  const out = renderSpec(
    suite({ preconditions: ["line1\nconsole.log('pwned')"] }),
    "output/login.suite.json",
  );
  assert.ok(!/^\s*console\.log/m.test(out));
});

test("lists assumptions as comments and output is deterministic", () => {
  const s = suite({}, ["Reset link expiry is unknown"]);
  const a = renderSpec(s, "output/login.suite.json");
  const b = renderSpec(s, "output/login.suite.json");
  assert.match(a, /\/\/   - Reset link expiry is unknown/);
  assert.equal(a, b);
});

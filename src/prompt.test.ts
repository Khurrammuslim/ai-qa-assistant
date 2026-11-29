import { test } from "node:test";
import assert from "node:assert/strict";
import { render } from "./template.js";
import { parseSuite } from "./schema.js";

const valid = {
  feature: "Login",
  assumptions: [],
  testCases: [
    {
      id: "TC-001",
      title: "Valid login redirects to dashboard",
      type: "positive",
      priority: "P1",
      preconditions: ["User exists"],
      steps: ["Open /login", "Submit valid credentials"],
      expected: "User lands on /dashboard",
      traceTo: "Valid credentials redirect the user to /dashboard",
    },
  ],
};

test("render replaces all variables", () => {
  assert.equal(render("Hi {{a}} and {{b}}", { a: "x", b: 2 }), "Hi x and 2");
});

test("render throws when a variable is missing", () => {
  assert.throws(() => render("Hi {{a}}", {}), /Template variable missing: a/);
});

test("parseSuite accepts a valid suite", () => {
  assert.equal(parseSuite(JSON.stringify(valid)).feature, "Login");
});

test("parseSuite rejects an unknown test type", () => {
  const bad = structuredClone(valid);
  (bad.testCases[0] as { type: string }).type = "weird";
  assert.throws(() => parseSuite(JSON.stringify(bad)), /Schema validation fail/);
});

test("parseSuite rejects non-JSON output", () => {
  assert.throws(() => parseSuite("not json at all"), /valid JSON nahi/);
});

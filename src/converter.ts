import type { TestCase, TestSuite } from "./schema.js";

const q = (s: string) => JSON.stringify(s);
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

function renderTest(tc: TestCase): string {
  const tags = [`@${tc.priority}`, `@${tc.type}`];
  const lines: string[] = [];

  lines.push(`  test.fixme(${q(`${tc.id}: ${oneLine(tc.title)}`)}, {`);
  lines.push(`    tag: ${JSON.stringify(tags)},`);
  lines.push(`    annotation: [{ type: "traceTo", description: ${q(oneLine(tc.traceTo))} }],`);
  lines.push(`  }, async ({ page }) => {`);

  if (tc.preconditions.length > 0) {
    lines.push(`    // Preconditions:`);
    for (const p of tc.preconditions) lines.push(`    //   - ${oneLine(p)}`);
  }

  tc.steps.forEach((step, i) => {
    lines.push(`    await test.step(${q(`${i + 1}. ${oneLine(step)}`)}, async () => {`);
    lines.push(`      // TODO: implement this step`);
    lines.push(`    });`);
  });

  lines.push(`    await test.step(${q(`Expect: ${oneLine(tc.expected)}`)}, async () => {`);
  lines.push(`      // TODO: add assertion`);
  lines.push(`    });`);
  lines.push(`  });`);

  return lines.join("\n");
}

export function renderSpec(suite: TestSuite, source: string): string {
  const out: string[] = [];
  out.push(`// AUTO-GENERATED from ${oneLine(source)} by ai-qa-assistant. Do not edit by hand.`);
  out.push(`import { test } from "@playwright/test";`);
  out.push(``);
  out.push(`test.describe(${q(oneLine(suite.feature))}, () => {`);

  if (suite.assumptions.length > 0) {
    out.push(`  // Assumptions made by the generator:`);
    for (const a of suite.assumptions) out.push(`  //   - ${oneLine(a)}`);
    out.push(``);
  }

  out.push(suite.testCases.map(renderTest).join("\n\n"));
  out.push(`});`);
  out.push(``);
  return out.join("\n");
}

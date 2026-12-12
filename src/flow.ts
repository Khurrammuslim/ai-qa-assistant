import * as fs from "node:fs";
import * as path from "node:path";
import { generateTestCases } from "./services/testGenerator";
import { toPlaywrightSpec } from "./services/specWriter";

export async function runGenerateFlow(reqFile: string, outDir = "generated") {
  const requirement = fs.readFileSync(reqFile, "utf-8");
  const suite = await generateTestCases(requirement);

  fs.mkdirSync(outDir, { recursive: true });
  const name = path.basename(reqFile, path.extname(reqFile));
  fs.writeFileSync(path.join(outDir, `${name}.json`), JSON.stringify(suite, null, 2));
  const specPath = path.join(outDir, `${name}.spec.ts`);
  fs.writeFileSync(specPath, toPlaywrightSpec(suite));

  return { specPath, count: suite.testCases.length };
}
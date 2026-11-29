import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { parseSuite } from "./schema.js";
import { renderSpec } from "./converter.js";

async function main() {
  const files = (await readdir("output")).filter((f) => f.endsWith(".suite.json")).sort();
  if (files.length === 0) throw new Error("output/ mein koi *.suite.json nahi mila. Pehle npm run generate chalao.");

  await mkdir("generated", { recursive: true });

  for (const file of files) {
    const name = file.replace(".suite.json", "");
    const suite = parseSuite(await readFile(`output/${file}`, "utf-8"));
    const spec = renderSpec(suite, `output/${file}`);
    await writeFile(`generated/${name}.spec.ts`, spec);
    console.log(`${name}: ${suite.testCases.length} test cases -> generated/${name}.spec.ts`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

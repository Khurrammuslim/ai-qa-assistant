import * as fs from "node:fs";
import { analyzeBug } from "./services/bugAnalyzer";

async function main() {
  const log = fs.readFileSync("logs/sample-failure.log", "utf-8");
  console.log(JSON.stringify(await analyzeBug(log), null, 2));
}
main();
import * as fs from "node:fs";
import { Command } from "commander";
import { runGenerateFlow } from "./flow";
import { analyzeBug } from "./services/bugAnalyzer";
import { createJiraIssue } from "./services/jira";

const program = new Command();
program.name("ai-qa").description("AI QA Assistant").version("1.0.0");

program
  .command("generate <file>")
  .description("Requirement file se Playwright spec banao")
  .action(async (file: string) => {
    const { specPath, count } = await runGenerateFlow(file);
    console.log(`${count} test cases ban gaye -> ${specPath}`);
  });

program
  .command("analyze <logfile>")
  .description("Failure log analyze karo")
  .action(async (logfile: string) => {
    const a = await analyzeBug(fs.readFileSync(logfile, "utf-8"));
    console.log(JSON.stringify(a, null, 2));
  });

program
  .command("ticket <logfile>")
  .description("Failure log analyze karo aur Jira ticket banao")
  .action(async (logfile: string) => {
    const log = fs.readFileSync(logfile, "utf-8");
    const a = await analyzeBug(log);
    console.log(`Bug: ${a.summary} (${a.severity})`);
    const { key, url } = await createJiraIssue(a, log);
    console.log(`Jira ticket ban gaya: ${key} -> ${url}`);
  });

program.parseAsync().catch((e) => {
  console.error("Error:", e.message);
  process.exit(1);
});
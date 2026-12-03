import "dotenv/config";
import { loadJiraConfig, JiraConfigError } from "./jira-config.js";
import { JiraClient, JiraError } from "./jira-client.js";

async function main() {
  const cfg = loadJiraConfig();
  const client = new JiraClient(cfg);

  console.log(`Site: ${cfg.baseUrl}`);

  const me = await client.getMyself();
  console.log(`Logged in as: ${me.displayName} (${cfg.email})`);

  const project = await client.getProject(cfg.projectKey);
  console.log(`Project: ${project.key} - ${project.name}`);

  const names = project.issueTypes.map((t) => t.name);
  console.log(`Issue types: ${names.join(", ")}`);

  let missing = false;
  for (const needed of ["Bug", "Task"]) {
    const ok = names.includes(needed);
    console.log(`${needed}: ${ok ? "OK" : "MISSING"}`);
    if (!ok) missing = true;
  }

  if (missing) {
    console.log(
      "\nAage ke din ke liye Bug aur Task dono chahiye. Jira mein: Project settings -> Issue types -> Add issue type, aur missing wala add karo. Phir yeh check dobara chalao.",
    );
    process.exitCode = 1;
    return;
  }
  console.log("\nJira connection theek hai.");
}

main().catch((e) => {
  if (e instanceof JiraConfigError || e instanceof JiraError) {
    console.error(e.message);
  } else {
    console.error(e);
  }
  process.exit(1);
});

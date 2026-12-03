export type JiraConfig = {
  baseUrl: string;
  email: string;
  apiToken: string;
  projectKey: string;
};

export class JiraConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JiraConfigError";
  }
}

export function loadJiraConfig(
  env: Record<string, string | undefined> = process.env,
): JiraConfig {
  const get = (key: string) => (env[key] ?? "").trim();
  const problems: string[] = [];

  const rawUrl = get("JIRA_BASE_URL");
  const email = get("JIRA_EMAIL");
  const apiToken = get("JIRA_API_TOKEN");
  const projectKey = get("JIRA_PROJECT_KEY");

  let baseUrl = "";
  if (!rawUrl) {
    problems.push("JIRA_BASE_URL missing hai");
  } else {
    try {
      const u = new URL(rawUrl);
      if (u.protocol !== "https:") {
        problems.push("JIRA_BASE_URL https:// se shuru hona chahiye");
      } else if (!u.hostname.endsWith(".atlassian.net")) {
        problems.push("JIRA_BASE_URL ka host *.atlassian.net hona chahiye (token galat server ko nahi bhejna)");
      } else if (u.pathname !== "/" && u.pathname !== "") {
        problems.push("JIRA_BASE_URL mein path nahi hona chahiye, sirf https://<site>.atlassian.net");
      } else {
        baseUrl = u.origin;
      }
    } catch {
      problems.push("JIRA_BASE_URL valid URL nahi hai");
    }
  }

  if (!email) problems.push("JIRA_EMAIL missing hai");
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.push("JIRA_EMAIL valid email nahi hai");

  if (!apiToken) problems.push("JIRA_API_TOKEN missing hai");
  else if (/\s/.test(apiToken)) problems.push("JIRA_API_TOKEN mein space ya newline nahi hona chahiye");

  if (!projectKey) problems.push("JIRA_PROJECT_KEY missing hai");
  else if (!/^[A-Z][A-Z0-9_]{1,9}$/.test(projectKey)) {
    problems.push("JIRA_PROJECT_KEY capital letters mein hona chahiye (jaise QAD)");
  }

  if (problems.length > 0) {
    throw new JiraConfigError("Jira config theek nahi:\n" + problems.map((p) => `- ${p}`).join("\n"));
  }
  return { baseUrl, email, apiToken, projectKey };
}

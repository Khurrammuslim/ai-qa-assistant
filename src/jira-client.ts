import type { JiraConfig } from "./jira-config.js";

export type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

export type JiraUser = { accountId: string; displayName: string; emailAddress?: string };
export type JiraIssueType = { id: string; name: string; subtask: boolean };
export type JiraProject = { id: string; key: string; name: string; issueTypes: JiraIssueType[] };

export class JiraError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body?: string,
  ) {
    super(message);
    this.name = "JiraError";
  }
}

const TIMEOUT_MS = 10_000;

function friendly(status: number, body: string): string {
  switch (status) {
    case 401:
      return "Jira ne login reject kiya (401): JIRA_EMAIL ya JIRA_API_TOKEN galat ya expired hai.";
    case 403:
      return "Jira ne access nahi diya (403): is account ko is project ya action ki permission nahi hai.";
    case 404:
      return "Jira mein yeh cheez nahi mili (404): JIRA_BASE_URL ya JIRA_PROJECT_KEY check karo.";
    case 429:
      return "Jira ne rate limit lagayi (429): thodi der ruk ke dobara try karo.";
    default:
      return `Jira error ${status}: ${body.slice(0, 200)}`;
  }
}

export class JiraClient {
  constructor(
    private readonly cfg: JiraConfig,
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  private authHeader(): string {
    return "Basic " + Buffer.from(`${this.cfg.email}:${this.cfg.apiToken}`).toString("base64");
  }

  async request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
    const url = `${this.cfg.baseUrl}${path}`;
    let res: Response;
    try {
      res = await this.fetchFn(url, {
        method: init.method ?? "GET",
        headers: {
          Authorization: this.authHeader(),
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (e) {
      const name = (e as { name?: string } | null)?.name ?? "";
      if (name === "TimeoutError" || name === "AbortError") {
        throw new JiraError(`Jira ne ${TIMEOUT_MS / 1000} second mein jawab nahi diya.`, 0);
      }
      const code = (e as { cause?: { code?: string } } | null)?.cause?.code;
      throw new JiraError(
        `Jira tak pahunch nahi paye (URL ya internet check karo)${code ? `: ${code}` : ""}.`,
        0,
      );
    }

    if (!res.ok) {
      const text = await res.text();
      throw new JiraError(friendly(res.status, text), res.status, text.slice(0, 500));
    }
    return (await res.json()) as T;
  }

  getMyself(): Promise<JiraUser> {
    return this.request<JiraUser>("/rest/api/3/myself");
  }

  getProject(key: string): Promise<JiraProject> {
    return this.request<JiraProject>(`/rest/api/3/project/${encodeURIComponent(key)}`);
  }
}

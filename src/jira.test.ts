import { test } from "node:test";
import assert from "node:assert/strict";
import { loadJiraConfig, JiraConfigError, type JiraConfig } from "./jira-config.js";
import { JiraClient, JiraError, type FetchFn } from "./jira-client.js";

const goodEnv = {
  JIRA_BASE_URL: "https://demo.atlassian.net",
  JIRA_EMAIL: "me@example.com",
  JIRA_API_TOKEN: "SECRET-TOKEN-123",
  JIRA_PROJECT_KEY: "QAD",
};

test("config: accepts a valid environment", () => {
  const cfg = loadJiraConfig(goodEnv);
  assert.equal(cfg.baseUrl, "https://demo.atlassian.net");
  assert.equal(cfg.projectKey, "QAD");
});

test("config: trims spaces and a trailing slash", () => {
  const cfg = loadJiraConfig({ ...goodEnv, JIRA_BASE_URL: "  https://demo.atlassian.net/  " });
  assert.equal(cfg.baseUrl, "https://demo.atlassian.net");
});

test("config: rejects http", () => {
  assert.throws(() => loadJiraConfig({ ...goodEnv, JIRA_BASE_URL: "http://demo.atlassian.net" }), /https/);
});

test("config: rejects a host that is not atlassian.net (token must not leak)", () => {
  assert.throws(
    () => loadJiraConfig({ ...goodEnv, JIRA_BASE_URL: "https://evil.example.com" }),
    /atlassian\.net/,
  );
  assert.throws(
    () => loadJiraConfig({ ...goodEnv, JIRA_BASE_URL: "https://demo.atlassian.net.evil.com" }),
    /atlassian\.net/,
  );
});

test("config: rejects a URL with a path", () => {
  assert.throws(
    () => loadJiraConfig({ ...goodEnv, JIRA_BASE_URL: "https://demo.atlassian.net/jira/software" }),
    /path/,
  );
});

test("config: rejects an invalid email", () => {
  assert.throws(() => loadJiraConfig({ ...goodEnv, JIRA_EMAIL: "not-an-email" }), /JIRA_EMAIL/);
});

test("config: rejects a lowercase project key", () => {
  assert.throws(() => loadJiraConfig({ ...goodEnv, JIRA_PROJECT_KEY: "qad" }), /JIRA_PROJECT_KEY/);
});

test("config: lists every missing variable at once", () => {
  try {
    loadJiraConfig({});
    assert.fail("should have thrown");
  } catch (e) {
    assert.ok(e instanceof JiraConfigError);
    for (const name of ["JIRA_BASE_URL", "JIRA_EMAIL", "JIRA_API_TOKEN", "JIRA_PROJECT_KEY"]) {
      assert.match(e.message, new RegExp(name));
    }
  }
});

const cfg: JiraConfig = {
  baseUrl: "https://demo.atlassian.net",
  email: "me@example.com",
  apiToken: "SECRET-TOKEN-123",
  projectKey: "QAD",
};

type Call = { url: string; init?: RequestInit };

function fakeFetch(status: number, body: unknown, calls: Call[] = []): FetchFn {
  return async (url, init) => {
    calls.push({ url, init });
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
  };
}

test("client: sends Basic auth built from email and token", async () => {
  const calls: Call[] = [];
  const client = new JiraClient(cfg, fakeFetch(200, { accountId: "1", displayName: "Me" }, calls));
  await client.getMyself();
  const header = (calls[0].init!.headers as Record<string, string>).Authorization;
  assert.ok(header.startsWith("Basic "));
  assert.equal(Buffer.from(header.slice(6), "base64").toString(), "me@example.com:SECRET-TOKEN-123");
});

test("client: calls the site URL plus the REST path", async () => {
  const calls: Call[] = [];
  const client = new JiraClient(cfg, fakeFetch(200, { accountId: "1", displayName: "Me" }, calls));
  await client.getMyself();
  assert.equal(calls[0].url, "https://demo.atlassian.net/rest/api/3/myself");
});

test("client: getProject encodes the key and returns issue types", async () => {
  const calls: Call[] = [];
  const project = { id: "1", key: "QAD", name: "QA Demo", issueTypes: [{ id: "10", name: "Bug", subtask: false }] };
  const client = new JiraClient(cfg, fakeFetch(200, project, calls));
  const result = await client.getProject("A B");
  assert.ok(calls[0].url.endsWith("/rest/api/3/project/A%20B"));
  assert.equal(result.issueTypes[0].name, "Bug");
});

test("client: 401 gives a friendly error that never contains the token", async () => {
  const client = new JiraClient(cfg, fakeFetch(401, "Unauthorized"));
  await assert.rejects(client.getMyself(), (e: unknown) => {
    assert.ok(e instanceof JiraError);
    assert.equal(e.status, 401);
    assert.match(e.message, /401/);
    assert.ok(!e.message.includes("SECRET-TOKEN-123"));
    return true;
  });
});

test("client: 404 explains that the URL or project key may be wrong", async () => {
  const client = new JiraClient(cfg, fakeFetch(404, "No project could be found"));
  await assert.rejects(client.getProject("NOPE"), /nahi mili/);
});

test("client: 429 mentions the rate limit", async () => {
  const client = new JiraClient(cfg, fakeFetch(429, "slow down"));
  await assert.rejects(client.getMyself(), /rate limit/);
});

test("client: a network failure becomes a friendly error with the cause code", async () => {
  const failing: FetchFn = async () => {
    throw Object.assign(new TypeError("fetch failed"), { cause: { code: "ENOTFOUND" } });
  };
  await assert.rejects(new JiraClient(cfg, failing).getMyself(), (e: unknown) => {
    assert.ok(e instanceof JiraError);
    assert.equal(e.status, 0);
    assert.match(e.message, /pahunch/);
    assert.match(e.message, /ENOTFOUND/);
    return true;
  });
});

test("client: a timeout becomes a friendly error", async () => {
  const slow: FetchFn = async () => {
    throw new DOMException("timed out", "TimeoutError");
  };
  await assert.rejects(new JiraClient(cfg, slow).getMyself(), /jawab nahi/);
});

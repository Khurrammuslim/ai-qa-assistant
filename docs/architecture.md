# Architecture

`src/` is split into folders by responsibility. A test (`src/architecture.test.ts`) fails if a folder imports from one it is not allowed to.

| Folder | What it holds | May import from |
| --- | --- | --- |
| core | config, LLM call, structured-output retry, templates, AppError, runMain | nothing |
| testgen | requirement -> test cases: schema, generator, rubric, traceability, Playwright converter, pipeline | core |
| bugs | bug report -> triage: schema, analyzeBug, report, rubric, failure-log parsing | core |
| jira | Jira config/client, ADF builder, createJiraIssue, ledger, triage flow | core, bugs |
| cli | commander commands (generate, all, new, list, analyze, jira-create, triage) | core, testgen, bugs, jira |
| scripts | one-off scripts (smoke, eval, bug-eval, demo-run, collect-logs, jira-check, ...) | everything |

Tests live next to the code they test.

## Errors
- `AppError` (core/errors.ts) is the base for errors the user can act on. It can carry a `hint`.
- `GenerationError`, `JiraError` and `JiraConfigError` extend it and define a hint.
- `describeError()` prints the message plus `Tip: <hint>`. `handleFatal()` prints that and exits with code 1. With `DEBUG=1` it also prints the stack.
- Scripts end with `runMain(main)` and the CLI uses `handleFatal`, so every command reports errors the same way.

## Rules of thumb
- LLM, Jira and Playwright are injected as dependencies (`deps`), so flows are tested offline with mocks.
- Anything that writes outside the repo (Jira) is a dry run unless `--send` is given.
- Secrets live only in `.env`.

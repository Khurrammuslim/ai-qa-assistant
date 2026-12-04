# ai-qa-assistant

AI-powered QA assistant built with TypeScript and the Google Gemini API (free tier).

## Setup
1. `npm install`
2. `cp .env.example .env` and add your `GEMINI_API_KEY` (free key from Google AI Studio)
3. `npm run smoke` to verify the API connection

## Status
Phase 4 (AI QA) in progress. Day 36: project setup and API smoke test done.

## Usage
```bash
npm run generate                    # uses stories/login.md
npm run generate -- stories/xyz.md  # any other story
```
Output is saved to `output/<story>.testcases.json`.

## Observations (Day 37)
- Model returns valid JSON in JSON mode, but the shape is still validated in code.
- Reviewed the generated login test cases manually against the acceptance criteria.

## Prompt design (Day 38)
- System prompt and user prompt live in prompts/ as separate template files.
- src/template.ts fills {{variables}} and fails loudly if one is missing.
- The prompt asks for assumptions and a traceTo field per test case, so every test points back to a requirement line.
- Output is validated with a zod schema (src/schema.ts) before it is saved.
- npm test runs offline tests for the template renderer and the schema.
- Try: npm run generate -- stories/coupon.md

## generateTestCases() (Day 39)
Main function: src/generator.ts, exported from src/index.ts.

    const { suite, meta } = await generateTestCases(requirement, { positive: 3, negative: 3, edge: 2 });

- Validates the model output with zod; on failure it retries with the validation error added to the prompt (max 3 attempts by default).
- Retries with backoff on 429/503, but fails immediately on auth or model errors.
- Throws GenerationError (with attempts and last raw output) when it gives up.
- meta contains attempts, duration, counts per type and whether the mix matches the request.
- The LLM call is injectable (deps.ask), so all of this is tested offline with a mock: npm test.

## Prompt evaluation (Day 40)
- prompts/test-case.system.v1.md is the baseline, v2 adds stricter rules (coverage of every criterion, boundary values, exact traceTo, assumptions for vague input).
- stories/ holds 5 requirements, evals/ holds a rubric per story.
- npm run eval runs every story against v1 and v2 and prints PASS/FAIL, trace %, coverage % and invented content.
- Results and observations: docs/prompt-iterations.md

## Prompt evaluation (Day 40)
- prompts/test-case.system.v1.md is the baseline, v2 adds stricter rules (coverage of every criterion, boundary values, exact traceTo, assumptions for vague input).
- stories/ holds 5 requirements, evals/ holds a rubric per story.
- npm run eval runs every story against v1 and v2 and prints PASS/FAIL, trace %, coverage % and invented content.
- Results and observations: docs/prompt-iterations.md

## JSON to Playwright converter (Day 41)
- src/converter.ts turns a validated test suite into a Playwright spec (deterministic, no AI involved).
- Each test case becomes test.fixme(...) with tags (@P1, @negative), a traceTo annotation, preconditions as comments and test.step() blocks for the steps and the expected result.
- Strings are escaped with JSON.stringify and comments are single-line, so model output cannot inject code.
- Usage: npm run generate -- stories/login.md, then npm run to-spec, then npm run pw:list
- Generated specs live in generated/ and are type-checked by npm run typecheck.
- Limitation: steps are TODO stubs. Selectors and assertions still have to be implemented by hand.

## End-to-end flow (Day 42)
One command runs the whole chain for a story: generate (with retries) -> schema validation -> rubric score -> requirement traceability -> Playwright spec -> markdown report.

    npm run flow -- stories/login.md     # one story
    npm run flow:all                     # all stories, then tsc and playwright --list

- Outputs per story: output/<story>.suite.json, output/<story>.report.md, generated/<story>.spec.ts
- Status PASS means the rubric passed (if one exists) and every acceptance criterion maps to at least one test. Otherwise REVIEW.
- A generation error gives status ERROR and a non-zero exit code.
- Pipeline code (src/pipeline.ts) takes the LLM call as an injectable dependency, so it is tested offline with a mock (npm test).
- Limitation: criterion-to-test mapping uses word overlap with traceTo, so it can produce false matches or misses. Read the report, do not trust it blindly.

## CLI (Day 43)
Built with commander (commands, options, validation) and readline (interactive mode).

    npm run qagen -- generate stories/login.md --positive 5 --negative 5 --edge 3 --focus "security"
    npm run qagen -- all --pause 10
    npm run qagen -- new          # paste a requirement, answer a few questions
    npm run qagen -- list         # which outputs exist per story
    npm run qagen -- --help

- Invalid options are rejected before any API call (exit code 1).
- Per-story errors give status ERROR and a non-zero exit code, so the CLI can be used in CI.
- The CLI definition (src/cli-program.ts) is separate from the wiring (src/cli.ts), so option parsing is tested offline with a fake runner.
- npm run flow and npm run flow:all still work and now call the CLI.

## Bug analysis (Day 44)
analyzeBug() (src/analyzer.ts) turns a raw bug report into a structured triage: normalized title, category, severity and priority, repro steps, missing information, root-cause hypotheses and regression test ideas.

    npm run qagen -- analyze bugs/login-lockout.md
    npm run qagen -- analyze bugs/*.md --pause 10

- Output per bug: output/bugs/<bug>.analysis.json and .analysis.md
- Severity and priority must be consistent (a blocker cannot be P3/P4, a trivial bug cannot be P1/P2). Inconsistent answers trigger the repair retry.
- Hypotheses are labelled as possible causes. Each one needs evidence, and the code checks that the evidence text really appears in the report. Ungrounded ones are flagged in the report.
- Missing information is listed as questions for the reporter instead of being guessed.
- The retry/repair loop is shared with test generation (src/structured.ts); both are tested offline with a mocked LLM.
- Limitation: the grounding check is word overlap, and severity/priority are the model's judgement. A human still decides.

## Bug analysis on real failure logs (Day 45)
demo-app/ is a tiny server with 5 planted bugs and real Playwright tests that fail against it. The real failure output becomes the input for analyzeBug(), and a rubric with a known ground truth scores the result.

    npm run demo:run                    # run the failing tests (expects exactly 5 failures)
    npm run collect-logs                # failure output -> bugs/real/*.md
    npm run bug-eval -- --runs 2        # analyze each, score, report consistency

- Results and observations: docs/bug-analysis-eval.md
- Rubric per case: evals-bugs/*.json (allowed severity and category, true-cause keywords, forbidden terms, optional "asks for more info" check).
- Limitation: keyword rubric and 2 runs per case. It catches obvious errors, it is not a benchmark.

## Jira connection (Day 46)
Setup: free Jira Cloud site, a Kanban project (key QAD), and an API token (created with "Create API token", not the scoped variant, expiry 90 days).

    JIRA_BASE_URL=https://<site>.atlassian.net
    JIRA_EMAIL=<atlassian account email>
    JIRA_API_TOKEN=<token>
    JIRA_PROJECT_KEY=QAD

    npm run jira:check     # verifies login, project and that Bug and Task issue types exist

- src/jira-config.ts validates the settings before any request. The host must be *.atlassian.net so the token can never be sent to another server.
- src/jira-client.ts uses Basic auth (email:token), a 10 second timeout, and friendly errors for 401, 403, 404, 429 and network failures. Errors never contain the token.
- The client takes the fetch function as a parameter, so it is tested offline with mocks (npm test).
- Secrets live only in .env (gitignored). .env.example has placeholders.

## Jira connection (Day 46)
Setup: free Jira Cloud site, a Kanban project (key QAD), and an API token (created with "Create API token", not the scoped variant, expiry 90 days).

    JIRA_BASE_URL=https://<site>.atlassian.net
    JIRA_EMAIL=<atlassian account email>
    JIRA_API_TOKEN=<token>
    JIRA_PROJECT_KEY=<key>

    npm run jira:check     # verifies login, project and that Bug and Task issue types exist

- src/jira-config.ts validates the settings before any request. The host must be *.atlassian.net so the token can never be sent to another server.
- src/jira-client.ts uses Basic auth (email:token), a 10 second timeout, and friendly errors for 401, 403, 404, 429 and network failures. Errors never contain the token.
- The client takes the fetch function as a parameter, so it is tested offline with mocks (npm test).
- Secrets live only in .env (gitignored). .env.example has placeholders.

## Jira issues from bug analysis (Day 47)
createJiraIssue() (src/jira-issue.ts) turns a bug analysis into a Jira Bug: one-line summary, ADF description (triage, steps, expected vs actual, missing info, hypotheses, regression ideas), labels and priority.

    npm run qagen -- jira-create output/bugs/*.analysis.json           # dry run, prints a preview
    npm run qagen -- jira-create output/bugs/*.analysis.json --send    # really creates the issues

- Dry run is the default. Nothing is written to Jira without --send.
- Duplicate guard: a hash of each analysis file is stored in output/jira-created.json. A second run skips files that were already sent (--force overrides).
- Input is validated before any request (summary length, label format). Labels are sanitized (lowercase, no spaces).
- If the Jira project has no Priority field, the request is retried once without it. The suggested priority is always written in the description too.
- The description uses Atlassian Document Format (src/adf.ts). Empty sections get a fallback sentence instead of an empty list, which Jira would reject.
- Everything runs offline in tests with a mocked fetch (npm test).

## Full flow: failing test -> LLM triage -> Jira ticket (Day 48)
One command runs the whole chain: Playwright tests fail against the demo app, the real failure output becomes a bug report, the LLM triages it, and a Jira Bug is created with the original log attached as a code block.

    npm run triage                          # run tests, triage, preview only (nothing sent)
    npm run triage -- --skip-tests --send   # create exactly the tickets you previewed
    npm run triage -- --only f2,f4          # a subset

- Dry run is the default. Sending needs --send.
- The analysis is cached next to the report. A dry run followed by --skip-tests --send sends the analysis you reviewed (no second LLM call, no different answer).
- Duplicate guard is per test: output/triage-ledger.json maps each failing test to its ticket. Re-running skips it (--force overrides). Tests that pass produce no ticket.
- Each ticket has labels ai-triage, autotest and test-<name>, the triage sections, and the original failure output.
- Config errors (Jira settings) are detected before the tests run. One failing analysis does not stop the other bugs.
- The orchestration (src/triage.ts) takes tests, LLM and Jira as injected dependencies, so the whole flow is tested offline (npm test).
- Limitation: tickets are filed from LLM output. Always read the preview before --send.

## Project structure and error handling (Day 49)
`src/` is split into core, testgen, bugs, jira, cli and scripts (see docs/architecture.md). `src/architecture.test.ts` enforces which folder may import which.

Errors use one base class (`AppError` with an optional hint). Commands end with `runMain(main)` or `handleFatal`, which print the message and the tip and exit with code 1 (`DEBUG=1` also prints the stack). Dead code (`src/prompts.ts`) was removed.

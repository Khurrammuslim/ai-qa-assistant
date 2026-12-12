# AI QA Assistant

CLI tool (TypeScript + Gemini) jo requirement se Playwright test skeleton banata hai,
failure log analyze karta hai, aur Jira bug ticket create karta hai.

## Setup
```bash
npm install
```
`.env` file banao:
```
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
JIRA_BASE_URL=https://your-site.atlassian.net
JIRA_EMAIL=
JIRA_API_TOKEN=
JIRA_PROJECT_KEY=
JIRA_ISSUE_TYPE=Bug
```

## Commands
```bash
npx tsx src/cli.ts generate requirements/login.txt   # test cases + .spec.ts
npx tsx src/cli.ts analyze logs/sample-failure.log   # AI bug analysis
npx tsx src/cli.ts ticket logs/sample-failure.log    # analysis + Jira ticket
```

## Structure
- `src/services/gemini.ts` Gemini client + retry
- `src/services/testGenerator.ts` requirement to test cases
- `src/services/specWriter.ts` JSON to Playwright spec
- `src/services/bugAnalyzer.ts` log to bug analysis
- `src/services/jira.ts` Jira ticket creation
- `src/prompts.ts` all prompts

## Limitations
Generated specs are skeletons (steps are TODO). Review AI output before using it.
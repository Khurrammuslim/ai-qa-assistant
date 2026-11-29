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

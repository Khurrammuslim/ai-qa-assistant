# Prompt iterations (Day 40)

Method: 5 requirements (login, coupon, transfer, upload, vague) run against each prompt version.
Each output is scored by a rubric (src/rubric.ts, evals/*.json):
- trace: share of test cases whose traceTo is found in the requirement
- coverage: share of required behaviours covered by at least one test
- invented: forbidden terms that are not in the requirement
- assumptions: minimum number for vague requirements

## v1 (baseline)
- Result: 4/5 PASS, avg trace 100%, avg coverage 100%

## v2 (changes: cover every criterion, boundary rule, exact traceTo, assumptions for vague input)
- Result: 5/5 PASS, avg trace 100%, avg coverage 100%

## Observations
- FILL one real finding from the Problems list
- FILL one real finding from reading the outputs

Note: LLM output varies between runs, so these numbers are one run, not a benchmark.

# Bug analysis on real failure logs (Day 45)

Method: a small demo app (demo-app/) has 5 planted bugs. Real Playwright tests fail against it and
the real failure output (error message, call log, Expected/Received) becomes the bug report.
analyzeBug() triages each report, and a rubric (evals-bugs/*.json, src/bug-rubric.ts) checks:
severity and category in the allowed range, the true cause named in the hypotheses, evidence found
in the log, no invented terms, and (where logs lack information) that missingInfo asks for more.
Every case is run twice to see consistency.

## Planted bugs
- F1 button label differs from the test locator (UI)
- F2 login fails with 500 when the email has capital letters
- F3 orders endpoint takes 6 seconds, test allows 3
- F4 VAT applied twice in the cart total
- F5 any logged-in user can read another user's profile

## Results
- Overall: FILL X/10 runs PASS
- Per case: F1 FILL, F2 FILL, F3 FILL, F4 FILL, F5 FILL (passed out of 2)

## Observations
- FILL one real finding (what the model got right)
- FILL one real finding (where it failed: invented evidence, wrong severity, missed cause)
- FILL one limitation of the rubric you noticed

Note: LLM output varies between runs. Two runs per case is a smoke test, not a benchmark.

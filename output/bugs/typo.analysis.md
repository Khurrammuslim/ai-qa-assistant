# Bug analysis: typo

**contact page: submit button has typo when viewed in browser**

The submit button on the contact page has a spelling error, reading 'Sumbit' instead of 'Submit'.

| Field | Value |
| --- | --- |
| Category | ui |
| Severity | trivial - It is a small cosmetic typo with an easy workaround and no functional impact. |
| Priority | P4 |
| Component | contact page |
| Environment | Firefox 130 on Windows 11 |
| Reproducibility | always |

## Steps to reproduce
1. Navigate to the contact page
2. Inspect the submit button

## Expected vs actual
- Expected: The submit button should say 'Submit'.
- Actual: The submit button says 'Sumbit'.

## Missing information (ask the reporter)
none

## Hypotheses (possible causes, not facts)
| Cause | Confidence | Evidence | Found in report |
| --- | --- | --- | --- |
| Typo in the button label text in the source code or localization file. | high | The submit button on the contact page says 'Sumbit'. | yes |

## Regression test ideas
- Verify the submit button text reads 'Submit' on the contact page.
- Check all form buttons across the site for spelling errors.

## Tags
`typo`, `contact-page`, `ui`, `button`, `spelling`

## Run info
- Attempts: 1 | Time: 1271 ms

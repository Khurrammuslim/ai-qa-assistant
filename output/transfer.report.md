# Test generation report: transfer

Status: PASS

- Feature: Money transfer
- Test cases: 8 (positive 3, negative 3, edge 2); matches request: yes
- Attempts: 1 | Time: 3131 ms

## Rubric score
- Result: PASS
- Trace: 100% | Coverage: 100%
- Missing: none
- Invented: none
- Assumptions ok: yes

## Requirement traceability
| Criterion | Tests |
| --- | --- |
| The amount must be greater than 0 and at most the available balance. | TC-005, TC-007 |
| The daily transfer limit is 5,000 EUR. | TC-008 |
| The IBAN must be valid; an invalid IBAN shows "Invalid IBAN". | TC-004 |
| After a successful transfer the balance is reduced by the amount and a confirmation with a reference number is shown. | TC-001 |
| Transfers above 1,000 EUR require an SMS confirmation code. | TC-002, TC-003 |
| The user cannot transfer money to their own account. | TC-006 |

Uncovered criteria: 0

## Test cases
| ID | Type | Priority | Title |
| --- | --- | --- | --- |
| TC-001 | positive | P1 | Successful transfer below 1,000 EUR reduces balance and shows confirmation with reference number |
| TC-002 | positive | P1 | Successful transfer above 1,000 EUR with SMS confirmation reduces balance and shows confirmation |
| TC-003 | positive | P2 | Transfer of exactly 1,000 EUR completes without requiring SMS confirmation code |
| TC-004 | negative | P1 | Entering an invalid IBAN shows Invalid IBAN error message |
| TC-005 | negative | P2 | Attempting to transfer zero amount is rejected |
| TC-006 | negative | P1 | Attempting to transfer to own account is rejected |
| TC-007 | edge | P1 | Transferring exactly the available balance succeeds |
| TC-008 | edge | P1 | Transferring an amount exceeding the daily limit of 5,000 EUR is rejected |

## Assumptions
- What is the exact error message or behavior when transferring an amount greater than the available balance?
- What is the exact error message or behavior when exceeding the daily transfer limit of 5,000 EUR?
- What is the exact error message or behavior when attempting to transfer money to the user's own account?

## Files
- Suite: output/transfer.suite.json
- Spec: generated/transfer.spec.ts

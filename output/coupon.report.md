# Test generation report: coupon

Status: PASS

- Feature: Checkout coupon
- Test cases: 8 (positive 3, negative 3, edge 2); matches request: yes
- Attempts: 1 | Time: 2780 ms

## Rubric score
- Result: PASS
- Trace: 100% | Coverage: 100%
- Missing: none
- Invented: none
- Assumptions ok: yes

## Requirement traceability
| Criterion | Tests |
| --- | --- |
| A valid coupon "SAVE10" reduces the order total by 10 percent. | TC-001, TC-008 |
| Only one coupon can be applied per order. | TC-007 |
| An expired coupon shows the message "This coupon has expired". | TC-004 |
| An unknown coupon shows the message "Invalid coupon code". | TC-005 |
| Coupon codes are not case sensitive. | TC-002, TC-003 |
| A coupon cannot be applied to an empty cart. | TC-006 |

Uncovered criteria: 0

## Test cases
| ID | Type | Priority | Title |
| --- | --- | --- | --- |
| TC-001 | positive | P1 | Apply valid uppercase coupon SAVE10 to order |
| TC-002 | positive | P2 | Apply valid lowercase coupon save10 due to case insensitivity |
| TC-003 | positive | P3 | Apply valid mixed case coupon SaVe10 |
| TC-004 | negative | P1 | Apply expired coupon shows correct error message |
| TC-005 | negative | P1 | Apply unknown coupon shows correct error message |
| TC-006 | negative | P1 | Apply coupon to an empty cart |
| TC-007 | edge | P2 | Attempt to apply a second coupon when one is already applied |
| TC-008 | edge | P2 | Apply coupon to a cart with exactly one minimum-priced item |

## Assumptions
- What is the exact UI element name for entering the coupon code?
- Where is the order total displayed before and after applying the coupon?
- Is there a specific button to submit the coupon code or does pressing enter trigger it?

## Files
- Suite: output/coupon.suite.json
- Spec: generated/coupon.spec.ts

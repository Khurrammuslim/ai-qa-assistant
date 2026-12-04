# Bug analysis: f4-cart-total-adds-20-vat-exactly

**cart total: cart total adds 20% VAT incorrectly when items are requested**

The cart total API endpoint returns 43.2 for items '10,20' instead of the expected 36, indicating an incorrect VAT calculation.

| Field | Value |
| --- | --- |
| Category | functional |
| Severity | major - An important feature (cart total calculation) is broken and returning incorrect financial values, but a workaround is not specified and the system is not entirely unusable. |
| Priority | P2 |
| Component | cart |
| Environment | Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100, project chromium |
| Reproducibility | unknown |

## Steps to reproduce
1. Send a GET request to /api/cart/total?items=10,20

## Expected vs actual
- Expected: 36
- Actual: 43.2

## Missing information (ask the reporter)
none

## Hypotheses (possible causes, not facts)
| Cause | Confidence | Evidence | Found in report |
| --- | --- | --- | --- |
| VAT is being applied incorrectly or multiple times resulting in 43.2 instead of 36 for items=10,20 | high | Expected: 36 Received: 43.2 | yes |

## Regression test ideas
- Verify cart total API returns 36 when requesting items=10,20
- Verify cart total calculation applies the correct tax percentage and rules

## Tags
`cart`, `vat`, `api`, `total`, `calculation`

## Run info
- Attempts: 0 | Time: 0 ms

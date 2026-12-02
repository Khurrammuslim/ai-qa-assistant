# Bug analysis: f4-cart-total-adds-20-vat-exactly

**cart: cart total adds 20% VAT incorrectly when calculating total**

The cart total API endpoint returns 43.2 instead of the expected 36 for items 10,20, indicating an incorrect VAT calculation.

| Field | Value |
| --- | --- |
| Category | functional |
| Severity | major - An important feature (cart total calculation) is broken and returning incorrect financial amounts, but a workaround is not specified and system is not unusable. |
| Priority | P2 |
| Component | cart |
| Environment | Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100, project chromium |
| Reproducibility | unknown |

## Steps to reproduce
1. Send a GET request to /api/cart/total?items=10,20
2. Inspect the JSON response body total field

## Expected vs actual
- Expected: 36
- Actual: 43.2

## Missing information (ask the reporter)
none

## Hypotheses (possible causes, not facts)
| Cause | Confidence | Evidence | Found in report |
| --- | --- | --- | --- |
| The backend logic incorrectly applies a multiplier or adds VAT multiple times, or base item calculation is flawed. | low | Expected: 36, Received: 43.2 | yes |

## Regression test ideas
- Verify cart total API returns correct sum with VAT for multiple items
- Verify cart total API handles single item calculations correctly
- Verify cart total API handles empty items parameter correctly

## Tags
`cart`, `vat`, `api`, `total`, `pricing`

## Run info
- Attempts: 1 | Time: 1461 ms

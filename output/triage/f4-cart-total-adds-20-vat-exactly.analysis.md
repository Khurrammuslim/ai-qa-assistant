# Bug analysis: f4-cart-total-adds-20-vat-exactly

**cart: cart total adds 20% VAT incorrectly**

The cart total API endpoint returns 43.2 for items 10 and 20 instead of the expected 36.

| Field | Value |
| --- | --- |
| Category | functional |
| Severity | major - Important financial/calculation feature broken, though a workaround or alternative calculation might exist. |
| Priority | P2 |
| Component | cart |
| Environment | Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100 |
| Reproducibility | unknown |

## Steps to reproduce
1. Send a GET request to /api/cart/total?items=10,20

## Expected vs actual
- Expected: 36
- Actual: 43.2

## Missing information (ask the reporter)
none

## Hypotheses (possible causes, not facts)
none (the report has no evidence for a cause)

## Regression test ideas
- Verify cart total calculation for multiple item values.
- Ensure VAT is applied correctly according to business logic.

## Tags
`cart`, `vat`, `total`, `api`, `calculation`

## Run info
- Attempts: 1 | Time: 13026 ms

# Bug analysis: f4-cart-total-adds-20-vat-exactly

**cart: cart total adds 20% VAT incorrectly when calculating total for items**

The cart total API endpoint returns 43.2 instead of the expected 36 for items '10,20' in the test api.spec.ts.

| Field | Value |
| --- | --- |
| Category | functional |
| Severity | major - An important feature (cart total calculation) is broken and returns incorrect financial/pricing data, but a test workaround or manual calculation may exist. |
| Priority | P2 |
| Component | cart |
| Environment | Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100 |
| Reproducibility | unknown |

## Steps to reproduce
1. Send a GET request to /api/cart/total?items=10,20
2. Inspect the total field in the JSON response

## Expected vs actual
- Expected: 36
- Actual: 43.2

## Missing information (ask the reporter)
- What is the frequency or reproducibility of this calculation error?

## Hypotheses (possible causes, not facts)
| Cause | Confidence | Evidence | Found in report |
| --- | --- | --- | --- |
| VAT is being incorrectly applied or compounded on the cart total calculation. | high | cart total adds 20% VAT exactly once | yes |

## Regression test ideas
- Verify cart total with items '10,20' equals 36
- Verify cart total without VAT application matches raw sum expectations
- Test API endpoint /api/cart/total with various item amounts

## Tags
`cart`, `vat`, `api`, `total`, `pricing`

## Run info
- Attempts: 1 | Time: 1577 ms

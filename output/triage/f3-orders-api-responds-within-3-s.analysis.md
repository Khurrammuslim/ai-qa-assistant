# Bug analysis: f3-orders-api-responds-within-3-s

**orders API: request times out when GET /api/orders is called**

The Playwright API test F3 ('orders API responds within 3 seconds') failed because the GET request to /api/orders exceeded the 3000ms timeout, taking 3027 ms.

| Field | Value |
| --- | --- |
| Category | performance |
| Severity | major - An important API feature performance threshold is breached, causing test failure, though it is unclear if the service is completely down or just slow. |
| Priority | P2 |
| Component | orders API |
| Environment | Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100 |
| Reproducibility | unknown |

## Steps to reproduce
1. Send a GET request to http://localhost:3100/api/orders with a timeout of 3000ms

## Expected vs actual
- Expected: The orders API responds successfully within 3 seconds (3000ms).
- Actual: TimeoutError: apiRequestContext.get: Timeout 3000ms exceeded after 3027 ms.

## Missing information (ask the reporter)
- How frequently does this timeout occur?
- What is the server-side load during this failure?

## Hypotheses (possible causes, not facts)
| Cause | Confidence | Evidence | Found in report |
| --- | --- | --- | --- |
| The backend query for orders is inefficient or database response is slow. | medium | TimeoutError: apiRequestContext.get: Timeout 3000ms exceeded. | yes |

## Regression test ideas
- Verify that GET /api/orders responds in under 3000ms under normal load
- Check database query performance for fetching orders

## Tags
`api`, `orders`, `timeout`, `performance`, `playwright`

## Run info
- Attempts: 1 | Time: 2211 ms

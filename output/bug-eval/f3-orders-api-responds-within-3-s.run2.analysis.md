# Bug analysis: f3-orders-api-responds-within-3-s

**orders API: request times out when GET /api/orders exceeds 3000ms**

The Playwright API test 'F3: orders API responds within 3 seconds' failed because the GET request to /api/orders exceeded the configured 3000ms timeout, taking 3043 ms to respond.

| Field | Value |
| --- | --- |
| Category | performance |
| Severity | minor - A performance threshold test failed by 43ms, but the API may still function correctly outside of strict test limits. |
| Priority | P3 |
| Component | orders API |
| Environment | Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100 |
| Reproducibility | unknown |

## Steps to reproduce
1. Send a GET request to http://localhost:3100/api/orders with a 3000ms timeout

## Expected vs actual
- Expected: The orders API responds within 3000ms with a 200 status code.
- Actual: TimeoutError: apiRequestContext.get: Timeout 3000ms exceeded after 3043 ms.

## Missing information (ask the reporter)
- What is the frequency of this timeout?
- Are there database performance issues or heavy load at the time of the request?

## Hypotheses (possible causes, not facts)
| Cause | Confidence | Evidence | Found in report |
| --- | --- | --- | --- |
| Database query latency or heavy server load causing the orders endpoint response time to exceed 3 seconds. | medium | TimeoutError: apiRequestContext.get: Timeout 3000ms exceeded. | yes |

## Regression test ideas
- Verify GET /api/orders responds successfully under normal load within 3 seconds
- Measure average and p99 response times for the /api/orders endpoint

## Tags
`api`, `orders`, `timeout`, `performance`, `playwright`

## Run info
- Attempts: 1 | Time: 1570 ms

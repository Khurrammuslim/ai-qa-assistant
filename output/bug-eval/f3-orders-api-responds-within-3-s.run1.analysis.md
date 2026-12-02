# Bug analysis: f3-orders-api-responds-within-3-s

**orders API: request times out when GET /api/orders is called**

The Playwright API test 'F3: orders API responds within 3 seconds' failed because the GET request to /api/orders exceeded the 3000ms timeout, taking 3043 ms.

| Field | Value |
| --- | --- |
| Category | performance |
| Severity | major - An important performance/functional test for the orders API is failing due to slow response times exceeding the threshold, though no total system outage is reported. |
| Priority | P2 |
| Component | orders API |
| Environment | Playwright 1.65.1, Node v20.20.1, Darwin 24.6.0, base URL http://localhost:3100 |
| Reproducibility | unknown |

## Steps to reproduce
1. Send a GET request to http://localhost:3100/api/orders with a 3000ms timeout

## Expected vs actual
- Expected: The orders API responds successfully within 3 seconds (3000ms).
- Actual: TimeoutError: apiRequestContext.get: Timeout 3000ms exceeded after 3043 ms.

## Missing information (ask the reporter)
- How frequently does this timeout occur?
- What is the underlying database load or network condition during the test?

## Hypotheses (possible causes, not facts)
| Cause | Confidence | Evidence | Found in report |
| --- | --- | --- | --- |
| The orders API endpoint performance has degraded, causing response times to exceed 3 seconds. | high | TimeoutError: apiRequestContext.get: Timeout 3000ms exceeded. Call log: - → GET http://localhost:3100/api/orders | yes |

## Regression test ideas
- Verify that GET /api/orders responds in under 3000ms under standard test conditions.
- Measure average and p95 latency for GET /api/orders under load.

## Tags
`api`, `orders`, `timeout`, `performance`, `playwright`

## Run info
- Attempts: 1 | Time: 1668 ms

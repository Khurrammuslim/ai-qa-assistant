# Bug analysis: checkout-500

**checkout: server error (500) and uncreated orders when clicking Pay now**

Since build 4.12.0 release, about 3 of 10 customers receive a 500 error when clicking Pay now during checkout. In some cases, the card is charged but no order is created due to a NullPointerException at OrderMapper.java:88.

| Field | Value |
| --- | --- |
| Category | functional |
| Severity | blocker - Money is charged from customers but no orders are created. |
| Priority | P1 |
| Component | order-service |
| Environment | production, EU region, web and Android app |
| Reproducibility | intermittent |

## Steps to reproduce
1. Click Pay now

## Expected vs actual
- Expected: Order is successfully created and payment is processed without error.
- Actual: Customers get 'Something went wrong (500)', card may be charged without an order being created, and NullPointerException occurs.

## Missing information (ask the reporter)
- What are the exact steps to reproduce this issue?

## Hypotheses (possible causes, not facts)
| Cause | Confidence | Evidence | Found in report |
| --- | --- | --- | --- |
| Shipping address postal code is missing or null when mapping the order | high | ERROR order-service: NullPointerException at OrderMapper.map(OrderMapper.java:88) - field 'shippingAddress.postalCode' is null | yes |

## Regression test ideas
- Test checkout when shipping address postal code is null
- Test checkout when shipping address postal code is present
- Verify order creation occurs successfully when payment is processed

## Tags
`checkout`, `500-error`, `order-service`, `nullpointerexception`, `payment`

## Run info
- Attempts: 1 | Time: 1324 ms

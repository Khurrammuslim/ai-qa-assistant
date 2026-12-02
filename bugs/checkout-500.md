Checkout fails with a server error for some customers

Since the release of build 4.12.0 yesterday, about 3 of 10 customers get "Something went wrong (500)" when they click "Pay now". In some cases the card is charged but no order is created.

Environment: production, EU region. Seen on web and on the Android app.

Server log:
ERROR order-service: NullPointerException at OrderMapper.map(OrderMapper.java:88) - field 'shippingAddress.postalCode' is null

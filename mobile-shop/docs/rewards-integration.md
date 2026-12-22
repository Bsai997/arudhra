# Rewards integration

The current storefront has no reward selection or redemption API. Its wheel is interactive in Next.js development builds only. The demo cycles through artwork segments and issues no rewards or coupon codes. The demo stays disabled in production.

Before enabling customer spins, provide a backend contract that:

- Authenticates the customer and checks eligibility on the server for each request.
- Selects the outcome on the server using configurable reward probabilities and returns a stable segment identifier for the current artwork.
- Records spin history and reward issuance persistently. Make retries idempotent and enforce eligibility atomically so concurrent requests cannot issue duplicate rewards.
- Provides secure redemption that verifies the reward and its owner server-side and prevents reuse. Keep coupon or reward validation within the existing pricing and checkout boundaries.

The storefront should animate to the server-selected segment and present the server-confirmed result. Keep error and unavailable states separate from successful spins. The artwork has twelve 30-degree segments, numbered clockwise from the ₹1,000 segment at twelve o’clock, with the pointer at six o’clock.

You are given an array `prices`, where `prices[i]` is the price of one share of a stock on day `i`. Return the largest total profit you can make by buying and selling under these rules:

- You may make as many trades as you like, but you can own **at most one share** at a time. To buy again, you must first sell the share you have.
- Selling triggers a **cooldown**: on the day right after a sale you may not buy.
- Each day you do at most one thing: buy, sell, or nothing.

If no trade makes money, the answer is `0`.

### Constraints

- `1 ≤ prices.length ≤ 5000`
- `0 ≤ prices[i] ≤ 1000`

### Follow-up

Can you do it with a constant amount of extra memory?

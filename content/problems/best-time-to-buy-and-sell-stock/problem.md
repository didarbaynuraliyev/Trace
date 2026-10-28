You are given an array `prices`, where `prices[i]` is the price of one share on day `i`. You may make **at most one trade**: buy a single share on one day and sell it on a **strictly later** day.

Return the largest profit that trade can bring. If every possible trade loses money or breaks even, don't trade and return `0`.

### Constraints

- `1 ≤ prices.length ≤ 3·10⁵`
- `0 ≤ prices[i] ≤ 10⁹`

### Follow-up

Pairing every buy day with every later sell day takes O(n²). Can you find the answer in one pass with O(1) extra memory?

## How it works

1. Same search: `canReach(i, left)` either takes `nums[i]` or leaves it out.
2. `memo` is a `Boolean[n][target + 1]`, one cell per state `(i, left)`, `null` until that state has been explored. Before exploring, return `memo[i][left]` if it's set; afterwards store `found` there.
3. The base cases (`left == 0`, out of numbers, `left < 0`) are checked first, so the memo is only ever indexed with a valid `left`.

## Complexity

- **Time:** O(n · S). Each `(i, left)` pair is explored at most once and does O(1) work besides its two calls: at most 200 · 10⁴ = 2·10⁶ states at the limits.
- **Space:** O(n · S) for the memo, 2·10⁶ `Boolean` cells at the limits, plus O(n) for the recursion.

## Compared with the best approach

It's accepted and does about as much work as the best approach. The cost is memory: one cell per pair `(i, left)`. The best approach notices that the answers for one number only depend on the answers for the numbers before it, so a single row of `target + 1` booleans, swept from high sums to low, does the same job. Memoization is still the most direct way to turn the brute force into a polynomial solution, and a good step to show in an interview.

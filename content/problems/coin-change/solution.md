## Intuition

Any way of paying `a` ends with some last coin `c`. Before that coin you paid `a - c`, and to use as few coins as possible overall you should have paid `a - c` as cheaply as possible. So

`best(a) = 1 + min over coins c ≤ a of best(a - c)`, with `best(0) = 0`.

The question "which coin should I take?" turns into "which coin, if it were the last one, leaves the cheapest remainder?". Greedy doesn't ask that: with `[1, 4, 5]` and 8 it takes the 5 and is stuck with three 1s, while the recurrence sees that `best(4) + 1 = 2` beats `best(3) + 1 = 4`.

## Brute force: plain recursion, exponential

Implement the recurrence directly: `solve(a)` loops over the coins and calls `solve(a - c)` for each one. The call tree branches `k` ways at every level and is up to `amount / min(coins)` levels deep. Even `amount = 100` with coins `[1, 2, 5]` is far too many calls, and an impossible case like even coins with an odd amount forces the recursion to explore every branch before answering `-1`.

## Memoization: O(amount · k)

`solve(a)` depends only on `a`, so there are just `amount + 1` distinct subproblems. Cache each result the first time it is computed (with a separate marker for "impossible"). Every amount then loops over the `k` coins once. The recursion can still go `amount` levels deep, which is a lot of stack for `amount = 10⁴`.

## Bottom-up table

Fill the table in increasing order of `a`, so every `dp[a - c]` is ready when `dp[a]` needs it:

1. `dp[0] = 0`, and every other entry starts at `amount + 1`. No answer can use more than `amount` coins (the smallest coin is at least 1), so `amount + 1` works as "infinity" without any overflow risk.
2. For each `a` from 1 to `amount`, for each coin `c ≤ a`: `dp[a] = min(dp[a], dp[a - c] + 1)`.
3. If `dp[amount]` is still `amount + 1`, return `-1`; otherwise return it.

For `[1, 4, 5]` and 8 the table is `[0, 1, 2, 3, 1, 1, 2, 3, 2]`. The last entry comes from `dp[4] + 1 = 2` (a 4 last), which beats `dp[7] + 1 = 4` and `dp[3] + 1 = 4`.

There is no further space trick here: `dp[a]` can read any of the `k` earlier entries `dp[a - c]`, not just the last one or two.

## Complexity

- **Time:** O(amount · k), where `k = coins.length`. At most 10⁴ · 12 updates.
- **Space:** O(amount) for the table.

## Pitfalls

- **Don't use `Integer.MAX_VALUE` as infinity.** `dp[a - c] + 1` would overflow to a negative number and win every comparison. `amount + 1` is big enough and safe.
- **Coins can be huge.** A coin of 2³¹ − 1 is allowed; check `coin <= a` before indexing `dp[a - coin]`, and don't add coin values together.
- **`amount = 0` returns 0, not -1.** The table handles it: `dp[0] = 0`.
- **Greedy fails.** `[1, 4, 5]` with 8, or `[1, 7, 10]` with 14, are small counterexamples. Always minimise over every coin.

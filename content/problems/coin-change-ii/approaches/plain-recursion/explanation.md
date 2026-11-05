## How it works

1. `count(i, left)` is the number of combinations that pay `left` using only `coins[i]` and the coins after it. Deciding the coin values in order (first how many of `coins[0]`, then how many of `coins[1]`, …) builds every combination exactly once.
2. `left == 0`: the coins chosen on the way here pay exactly, so that is one combination: return 1. `i == coins.length` with something still unpaid: return 0.
3. Otherwise add two groups that never overlap: no more of `coins[i]`, `count(i + 1, left)`, and one more of it, `count(i, left − coins[i])`, when it fits. The index stays at `i`, so the same coin can be paid again.
4. The answer is `count(0, amount)`.

## Complexity

- **Time:** O(2^(n + amount)). Each call makes up to two calls, a chain of calls can be about n + amount / (smallest coin) long, and nothing is remembered. `amount = 6, coins = [1, 3, 4]` already takes 41 calls for 27 different pairs. The first stress test (300 even coins, the odd amount 4999) takes about 2·10²³ calls just to find that the answer is 0.
- **Space:** O(n + amount) for the recursion depth.

## Compared with the best approach

It's the "skip the coin or use it again" idea written down directly, and it never counts a combination twice. But a pair like `count(2, 1)` is reached along many different paths and worked out again every time. There are only (n + 1)·(amount + 1) different pairs, and the best approach computes each of them once, in a single row of amount + 1 counts.

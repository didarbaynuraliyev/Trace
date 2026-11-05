## How it works

1. `fewest(left)` is the fewest coins that pay exactly `left`, or `-1` if no mix of coins does. `fewest(0) = 0`.
2. For every coin no larger than `left`, ask `fewest(left - coin)` for the leftover. If the leftover can be paid, paying that coin first costs `rest + 1` coins.
3. `best` keeps the smallest such count, or stays `-1` if no coin works. The answer is `fewest(amount)`.

## Complexity

- **Time:** O(k^amount). Each call branches up to `k` ways, the calls nest up to `amount / (smallest coin)` deep, and nothing is remembered. Coins `[1, 2, 5]` and amount 100 already take about 2.2·10²³ calls. A stress input with 12 even coins and the odd amount 9999 is worse: no branch ever reaches 0, so every branch is explored to the end.
- **Space:** O(amount) for the recursion, one call per coin paid.

## Compared with the best approach

It's the recurrence written down directly, and a good way to explain why greedy fails: it really does try every coin first. But it never remembers an answer, so a leftover like 3 is solved again every time some path reaches it. There are only `amount + 1` different questions, and the best approach answers each of them once.

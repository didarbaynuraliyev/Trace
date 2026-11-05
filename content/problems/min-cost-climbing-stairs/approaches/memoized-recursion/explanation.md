## How it works

1. Same recurrence: `reach(i) = min(reach(i − 1) + cost[i − 1], reach(i − 2) + cost[i − 2])`, and 0 for the free steps 0 and 1.
2. Keep a `memo` array of `n + 1` ints filled with `-1`. A total of 0 is possible, because fees can be 0, so 0 can't mean "not priced yet".
3. Before working out `reach(i)`, check `memo[i]`. If it's known, return it. Otherwise compute it, store it, and return it.

## Complexity

- **Time:** O(n). Each `reach(i)` is computed once and every repeat is an O(1) lookup: 2n − 1 calls in total.
- **Space:** O(n) for the memo, plus O(n) for the recursion, 1000 calls deep at the limits.

## Compared with the best approach

It's accepted with the same O(n) time, and it's the natural fix once you spot the repeated calls. The cost is memory: n + 1 memo slots and a call stack as deep as the staircase. Every `reach(i)` depends only on lower steps, so a loop can price the steps from the bottom up with no recursion, and since each price reads only the two below it, the loop needs just two variables.

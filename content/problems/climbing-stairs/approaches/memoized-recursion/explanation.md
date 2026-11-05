## How it works

1. Same recurrence: `ways(i) = ways(i − 1) + ways(i − 2)`, with `ways(0) = ways(1) = 1`.
2. Keep a `memo` array of `n + 1` ints. Java fills it with 0, and every step can be reached at least one way, so 0 safely means "not counted yet".
3. Before working out `ways(i)`, check `memo[i]`. If it's set, return it. Otherwise compute it, store it, and return it.

## Complexity

- **Time:** O(n). Each `ways(i)` is computed once and every repeat is an O(1) lookup: 2n − 1 calls in total.
- **Space:** O(n) for the memo, plus O(n) for the recursion depth.

## Compared with the best approach

It's accepted with the same O(n) time, and it's the natural fix once you notice the repeated calls. The cost is memory: n + 1 memo slots and up to n nested calls. The recursion always asks for smaller steps first, so a loop can fill the counts in from the ground up with no call stack at all, and since each count reads only the two below it, the loop needs just two variables.

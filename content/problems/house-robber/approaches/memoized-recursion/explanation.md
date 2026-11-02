## How it works

1. Same recurrence: `best(i) = max(best(i + 1), nums[i] + best(i + 2))`, and 0 past the last house.
2. Keep a `memo` array filled with `-1`. A haul of 0 is possible, so 0 can't mean "not computed yet".
3. Before working out `best(i)`, check `memo[i]`. If it's known, return it. Otherwise compute it, store it, then return it.

## Complexity

- **Time:** O(n). Each `best(i)` is computed once and every repeat is an O(1) lookup, 2n + 1 calls in total.
- **Space:** O(n) for the memo, plus O(n) for the recursion depth.

## Compared with the best approach

It's accepted with the same O(n) time, and it's the natural fix once you spot the repeated calls. The cost is memory: n memo slots and up to n + 1 nested calls. A loop that fills in the answers smallest street first needs no call stack at all, and since each answer reads only the two before it, it only has to remember two numbers.

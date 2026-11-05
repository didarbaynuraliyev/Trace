## How it works

1. Same recursion: `best(day, holding)` is the larger of waiting, `best(day + 1, holding)`, and acting: selling for `prices[day] + best(day + 2, 0)` or buying for `best(day + 1, 1) − prices[day]`.
2. Keep `memo[day][holding]`, filled with `-1`. A real answer is never negative, because waiting until the end always earns 0, so `-1` can mean "not solved yet".
3. Solve a pair only when its memo entry is `-1`, store the result, and return the stored value.

## Complexity

- **Time:** O(n). Each of the 2n pairs is solved once and makes two calls, so there are at most 4n + 1 calls.
- **Space:** O(n) for the memo, plus up to n + 1 nested calls on the stack.

## Compared with the best approach

It's accepted with the same O(n) time, and it's the natural fix once you notice that `best(day, holding)` keeps coming back. The cost is memory: 2n memo entries and a call stack n + 1 deep. The best approach fills the same answers forward in a loop, and since each day only needs the day before, it keeps three numbers.

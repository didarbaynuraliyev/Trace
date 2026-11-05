## How it works

1. Sort the intervals by start, and keep `lastEnd`, the end of the last interval kept so far (it starts at `Integer.MIN_VALUE`).
2. If an interval starts at or after `lastEnd`, it fits: keep it and set `lastEnd` to its end.
3. Otherwise it conflicts with the last kept interval, and one of the two must go, so `removed++`. Keep whichever ends sooner: `lastEnd = Math.min(lastEnd, end)`. If the new interval ends sooner, it takes the place of the kept one, which is removed instead.

## Complexity

- **Time:** O(n log n) for the sort. The pass is O(n).
- **Space:** O(1) besides the sort.

## Compared with the best approach

It costs exactly the same and uses the same rule: when two intervals conflict, keep the one that ends first. The difference is when that rule can be applied. Sorted by end, the interval that comes first already ends first, so every kept interval is final and the loop needs a single comparison. Sorted by start, a long interval is kept first and may later be swapped out for a shorter one that starts inside it (`[0,10]` gives way to `[1,3]`), so you also have to remember the `min`. Forgetting it, and always keeping the earlier interval, is the classic bug. Either version is a fine interview answer if you can explain the swap.

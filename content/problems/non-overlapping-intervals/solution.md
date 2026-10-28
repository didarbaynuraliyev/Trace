## Intuition

Removing the fewest intervals is the same as keeping the most intervals that don't conflict. Think of booking as many meetings as possible into one room.

Which meeting should go in first? The one that **ends earliest**. Whatever the best schedule starts with, swapping its first meeting for the earliest-ending one keeps it valid: the swapped-in meeting ends no later, so it cannot collide with anything that came after. Once the first choice is fixed, the same argument applies to what is left, which is every interval starting at or after its end.

So: go through the intervals by end time and keep each one that fits after the last one you kept.

## Brute force: O(n²) DP

Sort by start. Let `best[i]` be the most intervals you can keep if interval `i` is the last one kept: `best[i] = 1 + max(best[j])` over all earlier `j` with `end[j] <= start[i]`. The answer is `n - max(best)`. It is correct, but it compares every pair, about 5·10⁹ steps for `10⁵` intervals.

## Greedy: sort by end, keep what fits

1. Sort the intervals by end.
2. `lastEnd` is the end of the last kept interval. It starts at `Integer.MIN_VALUE`, so the first interval always fits.
3. For each interval: if `start >= lastEnd`, keep it and set `lastEnd = end`. Otherwise it conflicts with the last kept interval. That one ends no later (the list is sorted by end), so it is the better one to keep, and this one is removed.

With `[2,6], [1,3], [5,8], [3,5], [7,9]`, the order by end is `[1,3], [3,5], [2,6], [5,8], [7,9]`. Keep `[1,3]`. `[3,5]` starts at 3 ≥ 3: keep. `[2,6]` starts at 2 < 5: remove. `[5,8]` starts at 5 ≥ 5: keep. `[7,9]` starts at 7 < 8: remove. Two removed.

## Complexity

- **Time:** O(n log n) for the sort. The pass is O(n).
- **Space:** O(1) besides the sort.

## Pitfalls

- **Sorting by start and keeping the first one is wrong.** With `[0,10], [1,3], [3,5], [5,7]`, it keeps `[0,10]` and removes the other three, while removing only `[0,10]` is enough.
- **Touching is not a conflict.** Use `start >= lastEnd`, not `>`. `[1,3]` and `[3,5]` can both stay.
- **Don't start `lastEnd` at 0.** Starts can be negative, so an interval like `[-5,-3]` would wrongly look like a conflict. Use `Integer.MIN_VALUE`, or keep the first interval before the loop.

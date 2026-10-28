## Intuition

Picture the intervals as bars on a number line. A merged interval is a stretch of the line that is covered without a break. If you walk along the line from left to right, a stretch begins when you meet the first bar and ends when you reach a point where no bar seen so far reaches any further and the next bar starts later.

Walking from left to right means handling the intervals **in order of their start**. In that order, only one group is ever "open": the last one you built. Every new interval either reaches it or starts after its end.

## Brute force: O(n²) or worse

Compare every pair of intervals. Whenever two overlap, replace them with their union and start over, until a full pass finds nothing. Even without the restarts, checking all pairs costs about n²/2 comparisons, which is 2·10¹⁰ for `2·10⁵` intervals.

## Sort, then extend or close the last group

1. Sort the intervals by start.
2. Keep a list `merged`. For each interval `[start, end]`, look only at the last entry `last`:
   - If `merged` is empty or `last[1] < start`, there is a gap. Append `[start, end]` as a new group.
   - Otherwise the interval overlaps `last`, so set `last[1] = max(last[1], end)`.
3. Return `merged`.

With `[6,9], [1,4], [11,12], [3,5], [8,10]`, the sorted order is `[1,4], [3,5], [6,9], [8,10], [11,12]`. `[3,5]` starts at 3 ≤ 4, so the group grows to `[1,5]`. `[6,9]` starts at 6 > 5: gap, new group. `[8,10]` grows it to `[6,10]`, and `[11,12]` opens a third one.

Why is a group final as soon as a gap appears? Every later interval starts at least where the current one does, which is already past the group's end. Nothing can reach back.

## Complexity

- **Time:** O(n log n) for the sort. The pass afterwards is O(n).
- **Space:** O(n) for the result (plus whatever the sort uses).

## Pitfalls

- **Use `max` when extending.** An interval can lie entirely inside the group, like `[3,4]` inside `[1,10]`. Setting `last[1] = end` would shrink the group to `[1,4]`.
- **Touching counts as overlapping.** Test the gap with `last[1] < start`, not `<=`. `[1,2]` and `[2,5]` share the point 2 and must merge.
- **Sort by start, not by end.** Sorted by end, `[5,6]` comes before `[1,10]`. The pass opens a group at `[5,6]`, extends it to `[5,10]` and loses the fact that `[1,10]` starts at 1.
- **Copy before you modify.** Appending the input array itself and then changing `last[1]` changes the caller's data too. Appending `new int[] {start, end}` avoids that.

## Intuition

The existing intervals are sorted and don't overlap, so on a number line they look like separate blocks from left to right. Compared with the new interval, every block falls into one of three groups, and the groups come **in this order**:

1. Blocks that end before the new interval starts. They are untouched.
2. Blocks that touch or overlap the new interval. They melt into it.
3. Blocks that start after the (possibly grown) new interval ends. They are untouched too.

So one left-to-right pass can copy group 1, absorb group 2, add the grown interval, and copy group 3.

## Brute force: O(n log n), or O(n²)

Append `newInterval` and run the usual merge: sort by start, then combine overlapping neighbours. That is O(n log n) for the sort, and it ignores that the input was already sorted. Worse versions insert the interval into a list and then delete each overlapped neighbour with `list.remove(i)`, which shifts the rest of the list each time and can cost O(n²).

## One pass in three phases

Keep `start` and `end` of the new interval and an index `i`.

1. **Left:** while `intervals[i][1] < start`, the block ends before the new interval begins. Copy it.
2. **Overlap:** while `intervals[i][0] <= end`, the block starts no later than the new interval ends, and it didn't qualify for phase 1, so they share a point. Absorb it: `start = min(start, intervals[i][0])`, `end = max(end, intervals[i][1])`.
3. Add `[start, end]`.
4. **Right:** copy every remaining block.

With `[1,2], [4,5], [7,9], [12,13]` and the new interval `[5,8]`: `[1,2]` ends at 2 < 5 and is copied. `[4,5]` ends at 5, which is not before 5, so phase 1 stops. It starts at 4 ≤ 8, so it is absorbed: `[4,8]`. `[7,9]` starts at 7 ≤ 8: `[4,9]`. `[12,13]` starts at 12 > 9, so phase 2 stops. Add `[4,9]`, then copy `[12,13]`.

Only the first and last absorbed blocks can move `start` and `end`. The blocks in between lie inside, but taking `min` and `max` every time keeps the code simple.

## Complexity

- **Time:** O(n). Each interval is looked at once.
- **Space:** O(n) for the result.

## Pitfalls

- **The phase 2 test uses the grown `end`.** After absorbing `[7,9]`, the new interval ends at 9, not 8. A block starting at 9 must be absorbed as well.
- **Touching counts.** Phase 1 uses `<` (a block ending exactly at `start` overlaps), and phase 2 uses `<=`.
- **The list can be empty**, and the new interval can lie before or after everything. All three loops simply run zero times where there is nothing to do, so no special cases are needed.

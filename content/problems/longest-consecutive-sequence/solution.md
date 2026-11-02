## Intuition

Every run of consecutive integers has exactly one **start**: the value whose left neighbour (`num − 1`) is missing. If we only ever count from starts, each run is walked once, from left to right. A hash set makes both questions, "is my left neighbour here?" and "is the next value here?", O(1).

## Count only from run starts: O(n)

1. Insert every value into a set `values`.
2. For each `num` **in the set**:
   - If `num − 1` is in `values`, then `num` is in the middle of a run. Skip it.
   - Otherwise `num` starts a run. Set `length = 1` and increase it while `num + length` is in `values`.
   - Update `longest`.
3. Return `longest` (0 for an empty array).

For `[5, 30, 6, 2, 4, 31, 3]`: 5, 6, 4, 3 and 31 are skipped because their left neighbours exist. Only 30 (run 30–31) and 2 (run 2–6) count, giving 5.

## Complexity

- **Time:** O(n). Each value is checked once by the outer loop, and each value is stepped over by at most one counting walk, the one that starts its run.
- **Space:** O(n) for the set.

## Pitfalls

- **Iterate over the set, not over `nums`.** With 10⁵ copies of a start value, looping over `nums` would walk the same run 10⁵ times.
- **Without the `num − 1` check the algorithm is quadratic,** even though every single lookup is O(1).
- **Empty input returns 0,** and a single value (or all duplicates) returns 1.
- **Watch for overflow** if values can reach the `int` limits. Here they stay within ±10⁹, so `num + length` is safe.

## How it works

1. Put every value into a set, so duplicates collapse and each lookup is O(1).
2. For each value `num` in the set, count upward: start with `length = 1` and increase it while `num + length` is in the set.
3. Keep the largest `length` and return it.

It's the best approach minus one check: skipping `num` when `num − 1` is present.

## Complexity

- **Time:** O(n²) in the worst case. On one run of `n` values, the walk from the smallest value takes n steps, the next one n − 1, and so on. That's about n²/2 lookups, roughly 2·10¹⁰ for `n = 2·10⁵`.
- **Space:** O(n) for the set.

## Compared with the best approach

Every lookup is O(1), so it looks fast, but the walks overlap: every member of a run walks to the same end. The best approach only counts from a value whose left neighbour is missing, so each run is walked once and the total is O(n). With only short runs this version would be fine, but one long run is enough to make it time out.

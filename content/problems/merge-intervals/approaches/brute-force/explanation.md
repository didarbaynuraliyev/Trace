## How it works

1. Copy every interval into a list of groups, so the input is never changed.
2. Scan all pairs `(i, j)` with `i < j`. Two groups overlap when each starts no later than the other ends: `a[0] ≤ b[1]` and `b[0] ≤ a[1]`.
3. At the first overlapping pair, grow group `i` to the union `[min of starts, max of ends]`, remove group `j`, and start the scan over. The grown group may now reach a group that was already checked.
4. When a full scan finds no overlap, sort the groups by start and return them.

## Complexity

- **Time:** O(n³) in the worst case. One scan checks up to n·(n − 1)/2 pairs, and there can be up to n − 1 merges, each followed by a fresh scan. Even with no merges at all, the single final scan checks about 2·10¹⁰ pairs at `n = 2·10⁵`.
- **Space:** O(n) for the copied groups.

## Compared with the best approach

It follows the problem statement literally, so it's easy to trust. But it compares every group with every other one, because in an unsorted list an overlapping partner can be anywhere. The best approach sorts by start first: then every interval that can join the current group comes right after it, so each interval is compared with just one group and the work drops to the O(n log n) of the sort.

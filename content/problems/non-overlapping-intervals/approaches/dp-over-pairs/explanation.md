## How it works

1. Removing the fewest intervals is the same as keeping the most that don't conflict, so the DP counts the largest set you can keep and returns `n - most`.
2. Sort the intervals by start. In a set that doesn't conflict, the intervals follow each other in time, so the one kept right before interval `i` always comes earlier in the sorted list.
3. `kept[i]` is the most intervals you can keep when interval `i` is the last one. It starts at 1 (just `i`). For every earlier `j` with `intervals[j][1] <= intervals[i][0]`, interval `i` can follow `j`'s whole chain, so `kept[i] = max(kept[i], kept[j] + 1)`.
4. `most` is the largest `kept[i]`.

## Complexity

- **Time:** O(n²). Interval `i` checks all `i` earlier intervals, n·(n − 1)/2 pair checks in total: about 5·10⁹ at `n = 10⁵`.
- **Space:** O(n) for `kept`.

## Compared with the best approach

It is the safe first idea, because it tries every possible predecessor and needs no proof that a shortcut is right. But it never uses the fact that the earliest end is all that matters: of all the chains with the same length, the one that ends first leaves the most room. The greedy keeps only that end, `lastEnd`, and decides each interval with one comparison. The DP is still the right tool for the weighted version, where each interval has a value and you maximise the total instead of the count (with binary search on the ends it then runs in O(n log n)).

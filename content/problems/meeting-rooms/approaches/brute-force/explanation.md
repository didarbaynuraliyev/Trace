## How it works

1. For every pair of meetings `i < j`, check whether they clash. Two meetings clash when each one starts before the other one is over: `intervals[i][0] < intervals[j][1] && intervals[j][0] < intervals[i][1]`.
2. Strict `<` on both sides lets back to back meetings like `[1,5]` and `[5,8]` pass.
3. Return `false` at the first clash, and `true` if no pair clashes.

## Complexity

- **Time:** O(n²). When nothing clashes, all n·(n − 1)/2 pairs are checked: about 2·10¹⁰ at `n = 2·10⁵`.
- **Space:** O(1). Nothing is copied or sorted.

## Compared with the best approach

It is the definition of a clash turned into code, and it never modifies the input. But it treats the list as a pile of unrelated pairs. After sorting by start, a meeting can only clash with the one right before it, so one comparison per meeting is enough and the sort's O(n log n) becomes the whole cost. Comparing every pair is only reasonable for a handful of meetings, or when the input must not be reordered and you can't afford a copy.

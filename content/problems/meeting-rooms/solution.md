## Intuition

Lay the meetings out on a calendar in time order. A clash, if there is one, shows up as a meeting that starts before the meeting right above it has finished.

Why is the meeting right above the only one to check? Suppose every earlier pair of neighbours was fine. Then each earlier meeting was over by the time the next one started, so all of them were over by the time the previous meeting started. If the current meeting clashes with anything, it must clash with the previous one.

## Brute force: O(n²)

Compare every pair: two meetings clash when each one starts before the other one ends, `a[0] < b[1] && b[0] < a[1]`. That is n²/2 checks, about 2·10¹⁰ for `2·10⁵` meetings.

## Sort, then compare neighbours

1. Sort the meetings by start.
2. For every `i ≥ 1`, if `intervals[i][0] < intervals[i - 1][1]`, meeting `i` starts while meeting `i - 1` is still running. Return `false`.
3. If the loop finishes, return `true`.

With `[7,10], [1,3], [3,6], [11,14]`, the sorted order is `[1,3], [3,6], [7,10], [11,14]`. The checks are 3 < 3, 7 < 6 and 11 < 10, and all of them are false, so every meeting can be attended. With `[1,5], [8,10], [4,7]`, no two neighbours in the given order clash, but after sorting `[4,7]` sits right after `[1,5]`, and 4 < 5 reveals the clash.

## Complexity

- **Time:** O(n log n) for the sort. The scan is O(n).
- **Space:** O(1) besides the sort.

## Pitfalls

- **Back to back is allowed.** Use `<`, not `<=`. `[1,5]` and `[5,8]` don't clash.
- **Sort first.** Comparing neighbours in the given order misses clashes between meetings that are far apart in the list.
- **Empty or single-meeting input** returns `true`. The loop starts at `i = 1`, so it simply doesn't run.

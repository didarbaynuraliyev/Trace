## Intuition

An interval `[left, right]` contains `q` when `left <= q` and `right >= q`. Both conditions behave nicely if you look at the queries **from the smallest value to the largest**:

- `left <= q`: once an interval starts at or before some query, it does so for every larger query too. Intervals only ever need to be added, in order of `left`.
- `right >= q`: once an interval ends before some query, it ends before every larger query too. It can be thrown away for good.

Among the intervals that are still in play, you want the smallest size, so keep them in a min-heap ordered by size. The answers are produced in sorted order, so remember each query's original index and write the answer there.

## Brute force: O(n·q)

For each query, scan every interval and keep the smallest size among those that contain it. With `10⁵` intervals and `10⁵` queries that is 10¹⁰ checks.

## Sorted queries and a min-heap

1. Sort the intervals by `left`.
2. Sort the query indices by query value, so the original positions are not lost.
3. Keep a min-heap of `[size, right]` ordered by size, and a pointer `i` into the sorted intervals.
4. For each query `q`, smallest first:
   - While `intervals[i][0] <= q`, push `[right - left + 1, right]` and advance `i`.
   - While the top's `right < q`, pop it. It ended too early for this query and for all later ones.
   - The answer is the top's size, or `-1` if the heap is empty.

With intervals `[2,5], [1,3], [4,9], [6,7], [8,8]` and queries `4, 1, 7, 10, 8`: query 1 adds `[1,3]` and gets 3. Query 4 adds `[2,5]` and `[4,9]`, throws away `[1,3]` (it ended at 3), and gets 4 from `[2,5]`. Query 7 adds `[6,7]` and gets 2, even though the expired `[2,5]` is still somewhere in the heap: only the top has to be valid. Query 8 adds `[8,8]` and gets 1. Query 10 throws everything away and gets -1.

## Complexity

- **Time:** O(n log n + q log q). Sorting dominates, and each interval is pushed and popped at most once, at O(log n) each.
- **Space:** O(n + q) for the heap, the order array and the answers.

## Pitfalls

- **Answer in the original order.** Sort an array of indices, not the queries themselves, and write `answer[k]` for the original index `k`.
- **Size counts both ends.** `[8,8]` has size 1, so use `right - left + 1`.
- **Only the top needs to be checked.** Expired intervals deeper in the heap are harmless until they surface. Removing them eagerly would require searching the heap.
- **Equal query values** get the same answer. Nothing special is needed, because the second one finds the heap just as the first one left it.

## How it works

1. **Find `pivot`:** run *Find Minimum in Rotated Sorted Array* (`while (lo < hi)` comparing `nums[mid]` with `nums[hi]`) to locate `pivot`, the start of the second sorted run.
2. **Pick the run:** if `pivot == 0`, the whole array `[0, n - 1]` is sorted. Otherwise, if `target >= nums[0]` it can only lie in `[0, pivot - 1]`, and if `target < nums[0]` it can only lie in `[pivot, n - 1]`.
3. **Standard binary search:** run ordinary binary search on that single sorted subarray.

## Complexity

- **Time:** O(log n). Two binary searches make at most `2⌈log₂ n⌉` probes (`~34` at `n = 10⁵`).
- **Space:** O(1).

## Compared with the best approach

Both approaches achieve O(log n) time and O(1) space. Finding `pivot` first decomposes the problem into two familiar building blocks (*Find Minimum* + textbook binary search), which is easy to reason about under interview pressure—and if **many** `target` queries arrive against the same rotated array, computing `pivot` once in O(log n) lets every later query run a plain binary search without rotated-half branches. For a single query, the one-pass search does half as many probes (`~17` vs `~34`) in half the code.

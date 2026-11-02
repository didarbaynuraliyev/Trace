## How it works

1. `searchRange(nums, target, lo, hi)` searches the inclusive subarray `[lo, hi]`.
2. If `lo > hi`, the subarray is empty, so return `-1`.
3. Compute `mid = lo + (hi - lo) / 2`. Return `mid` on a match, or tail-recurse into `[mid + 1, hi]` if `nums[mid] < target` and `[lo, mid - 1]` otherwise.

## Complexity

- **Time:** O(log n). Each recursive call halves `hi - lo + 1` (at most `17` calls at `n = 10⁵`).
- **Space:** O(log n) call-stack frames, because Java does not eliminate tail calls.

## Compared with the best approach

Every recursive step updates `lo` or `hi` and immediately returns the child's result—pure tail recursion—yet Java allocates up to `⌈log₂(n + 1)⌉` stack frames anyway. Rewriting those two tail calls as a `while (lo <= hi)` loop keeps the exact same comparisons in O(1) space. Recursion is mainly nice when teaching the divide-and-conquer recurrence before converting it to a loop.

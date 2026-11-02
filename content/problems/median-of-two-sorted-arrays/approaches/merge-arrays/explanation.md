## How it works

1. Allocate `int[] merged = new int[m + n]`.
2. Merge `nums1` and `nums2` with two pointers `i` and `j`, just like the combine step of merge sort.
3. Read the middle index `merged[total / 2]` when `total` is odd, or average `merged[total / 2 - 1]` and `merged[total / 2]` when `total` is even.

## Complexity

- **Time:** O(m + n). Copies all `m + n` elements (`≤ 2,000` at the problem's limits).
- **Space:** O(m + n) for the `merged` array.

## Compared with the best approach

Just parsing the input arrays already takes O(m + n), so no test case can make an O(m + n) merge time out—it finishes in microseconds at `m + n ≤ 2,000`. Still, it violates the problem's O(log(m + n)) requirement, allocates an O(m + n) array, and even merges the half after the median that is never read. Partition binary search inspects at most `⌈log₂(1,001)⌉ = 10` cuts in O(1) space.

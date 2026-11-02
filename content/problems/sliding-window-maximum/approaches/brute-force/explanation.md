## How it works

For each window start `left` from `0` to `nums.length - k`, initialize `max = nums[left]` and scan `i` through `left + 1 .. left + k - 1` to find the largest element, writing it to `result[left]`.

## Complexity

- **Time:** O(n · k). Each of the `n − k + 1` windows inspects `k` elements; when `n = 3·10⁵` and `k = 1.5·10⁵`, that is `(1.5·10⁵)² ≈ 2.25·10¹⁰` comparisons.
- **Space:** O(1) extra besides the output array `result`.

## Compared with the best approach

Sliding the window by one step keeps `k − 1` elements unchanged, yet brute force throws away the previous maximum and scans all `k − 1` shared elements again. A monotonic deque keeps only the decreasing candidates that can still win, answering each window in O(1) amortized time.

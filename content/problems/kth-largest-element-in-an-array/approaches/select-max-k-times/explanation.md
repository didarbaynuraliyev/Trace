## How it works

1. Keep a `boolean[] used` array marking indices that have already been chosen.
2. Repeat `k` rounds: scan `i` from `0` to `nums.length - 1` to find the unused index `bestIdx` with the largest value, mark `used[bestIdx] = true`, and record `answer = nums[bestIdx]`.
3. After `k` rounds, `answer` is the `k`-th largest element.

## Complexity

- **Time:** O(n · k). Each of the `k` rounds scans all `n` elements; on the stress test (`n = 10⁵`, `k = 5·10⁴`) that is `5·10⁹` checks, which exceeds the time limit.
- **Space:** O(n) for `used`.

## Compared with the best approach

Repeated selection works well only when `k` is a tiny constant like `1`, `2`, or `3` (where `k` linear passes beat building any auxiliary structure). Once `k` grows with `n`, rescanning from scratch wastes `n` comparisons per step; a min-heap of size `k` maintains the `k` largest candidates in a single pass with O(log k) work per element.

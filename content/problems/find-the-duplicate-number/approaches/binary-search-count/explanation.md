## How it works

1. Binary search the **value range** `[lo, hi] = [1, n]`, not the indices of `nums`.
2. For `mid = lo + (hi - lo) / 2`, scan `nums` and count how many entries satisfy `num <= mid`.
3. Without duplicates below `mid + 1`, at most `mid` numbers in `nums` can lie in `1..mid`. By the pigeonhole principle, if `count > mid`, the repeated value must lie in `[lo, mid]`, so set `hi = mid`; otherwise set `lo = mid + 1`.
4. When `lo == hi`, return `lo`.

## Complexity

- **Time:** O(n log n). Each of the `⌈log₂ n⌉` binary-search steps scans all `n + 1` elements—at `n = 3·10⁵`, `19` passes perform about `5.7·10⁶` comparisons.
- **Space:** O(1). Only integer bounds and counters, and `nums` is never mutated.

## Compared with the best approach

Unlike sorting or a hash set, range binary search **genuinely obeys both problem rules** (read-only input and O(1) memory), and its pigeonhole reasoning is much easier to derive from scratch in an interview than cycle-entrance algebra. It loses to Floyd's algorithm only by a `log n` factor—19 full scans of `nums` at `n = 3·10⁵` instead of roughly two pointer walks.

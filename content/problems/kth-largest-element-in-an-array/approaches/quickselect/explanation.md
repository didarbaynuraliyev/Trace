## How it works

1. Convert "`k`-th largest" into ascending target index `target = nums.length - k`.
2. On the active subarray `[lo..hi]`, pick midpoint `pivot = nums[(lo + hi) >>> 1]` and run Dutch-National-Flag 3-way partitioning into `< pivot` (`[lo..lt - 1]`), `== pivot` (`[lt..gt]`), and `> pivot` (`[gt + 1..hi]`).
3. If `target < lt`, narrow `hi = lt - 1`; if `target > gt`, narrow `lo = gt + 1`; otherwise `target` sits inside the equal block `[lt..gt]` and `nums[target]` is the exact answer.

## Complexity

- **Time:** O(n) average, O(n²) worst case. Discarding one side each round sums to ~`2n` comparisons on typical inputs (and 3-way partitioning handles all-equal inputs in one O(n) pass), though an adversarial sequence of pivots can still shrink the window by 1 per step (~`5·10⁹` comparisons at `n = 10⁵`).
- **Space:** O(1) extra space, mutating `nums` in place.

## Compared with the best approach

Quickselect achieves better **average** complexity—O(n) expected time and O(1) auxiliary memory—making it the go-to follow-up answer when `nums` is a mutable in-memory array, especially when `k ≈ n / 2`. The size-`k` min-heap wins on **worst-case** guarantees (O(n log k) deterministic time with no adversarial input), leaves `nums` untouched, and works online when `n` elements stream past in O(k) memory.

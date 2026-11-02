## How it works

1. Loop `i` from `0` to `nums.length - 1`.
2. For each `i`, loop `j` from `i + 1` to `nums.length - 1` and compare `nums[i] == nums[j]`.
3. Return `nums[i]` on the first match.

## Complexity

- **Time:** O(n²). When the two copies sit near the end of `nums`, the nested loops check nearly all `(n + 1)·n / 2` pairs—about `4.5·10¹⁰` comparisons at `n = 3·10⁵`.
- **Space:** O(1). Only `i` and `j`, and `nums` is never modified.

## Compared with the best approach

This is the most obvious way to obey both constraints (read-only `nums`, O(1) memory), so it is useful for tiny sanity checks. Because it treats `nums` as arbitrary integers rather than indices in `1..n`, it misses the pointer structure that lets Floyd's cycle detection find the duplicate in O(n) time.

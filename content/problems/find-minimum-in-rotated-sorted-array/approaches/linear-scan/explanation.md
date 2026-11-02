## How it works

1. Initialize `min = nums[0]`.
2. Scan `i` from `1` to `nums.length - 1`, updating `min = nums[i]` whenever `nums[i] < min`.
3. Return `min`.

## Complexity

- **Time:** O(n). Reads all `n` elements (`99,999` comparisons at `n = 10⁵`), or up to `n - 1` even if you return early at the first drop `nums[i] < nums[i - 1]`.
- **Space:** O(1).

## Compared with the best approach

Because reading the input array already costs O(n), a linear scan passes the judge—but it violates the problem's O(log n) bound and inspects up to `10⁵` elements instead of at most `17`. Even stopping at the first drop still scans the entire array when `nums` is unrotated or rotated by `1`, whereas comparing `nums[mid]` with `nums[hi]` halves the search space on every step.

## Intuition

A rotated sorted array is two increasing runs glued together: every value in the left run is bigger than every value in the right run. The minimum is the first value of the right run, just after the single drop.

Compare the middle value with the last value of the current range. If `nums[mid] > nums[hi]`, the values must fall somewhere between `mid` and `hi`, so the drop, and the minimum, is to the right of `mid`. If `nums[mid] < nums[hi]`, the stretch from `mid` to `hi` only climbs, so nothing to the right of `mid` is smaller than `nums[mid]`. The minimum is `mid` itself or somewhere to its left.

## Brute force: O(n)

Scan all values and keep the smallest. It is correct for any array but ignores the structure, and the problem asks for O(log n).

## Binary search against the right end

Keep a range `[lo, hi]` that always contains the minimum:

1. `mid = lo + (hi - lo) / 2`.
2. If `nums[mid] > nums[hi]`: `lo = mid + 1`. `mid` itself is too big to be the minimum.
3. Otherwise: `hi = mid`. `mid` might be the minimum, so it stays.
4. Stop when `lo == hi` and return `nums[lo]`.

For `[15, 18, 22, 3, 7, 10, 12]`: `mid = 3` holds 3, which is below 12, so `hi = 3`. `mid = 1` holds 18, above 3, so `lo = 2`. `mid = 2` holds 22, above 3, so `lo = 3`. The range is `[3, 3]` and the answer is 3.

## Complexity

- **Time:** O(log n). The range halves each step.
- **Space:** O(1).

## Pitfalls

- **Compare with `nums[hi]`, not `nums[lo]`.** In an unrotated array like `[4, 8, 12, 16]`, `nums[mid] > nums[lo]` holds everywhere, and moving right would skip the minimum at index 0. The right end has no such ambiguity.
- **`hi = mid`, not `mid - 1`.** When `nums[mid] < nums[hi]`, `mid` may be the minimum itself.
- **Loop while `lo < hi`.** With `lo <= hi` and `hi = mid`, the loop never ends once `lo == hi`.

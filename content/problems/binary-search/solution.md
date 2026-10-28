## Intuition

In a sorted array, one comparison says a lot. If `nums[mid]` is smaller than the target, then so is every value to its left, and none of them can be the answer. If it is bigger, the same goes for every value to its right. Either way, half of the remaining candidates disappear after a single look.

## Brute force: O(n)

Scan from left to right and return the first index holding `target`. It is simple and correct, but it reads up to all `n` values and makes no use of the ordering.

## Binary search

Keep a window `[lo, hi]` of indices where `target` could still be, starting with the whole array:

1. Look at the middle: `mid = lo + (hi - lo) / 2`.
2. If `nums[mid] == target`, return `mid`.
3. If `nums[mid] < target`, the target can only be to the right, so `lo = mid + 1`.
4. Otherwise it can only be to the left, so `hi = mid - 1`.

When `lo` passes `hi`, the window is empty and the answer is `-1`.

For `[-4, 0, 3, 7, 12, 18, 25, 31, 40, 52, 66]` and target 12: the middle 18 is too big, so the window becomes indices 0–4. The middle 3 is too small, so it becomes 3–4. Then 7 is too small, leaving index 4, which holds 12.

## Complexity

- **Time:** O(log n). The window halves every step, so even 10⁵ elements take at most 17 comparisons.
- **Space:** O(1). Three indices.

## Pitfalls

- **Use `lo <= hi`, not `lo < hi`.** With `<`, a one-element window is never checked, so `[5]` with target 5 would return `-1`.
- **Move past `mid`.** Writing `lo = mid` instead of `lo = mid + 1` can leave the window unchanged forever when `lo == mid`.
- **Compute `mid` as `lo + (hi - lo) / 2`.** `(lo + hi) / 2` overflows when both indices are close to `2³¹`. It can't happen with 10⁵ elements, but the safe form costs nothing.

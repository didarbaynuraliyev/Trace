## Intuition

A rotated sorted array has at most one place where the values drop. Cut the range `[lo, hi]` at `mid`, and the drop lands in one half at most, so **the other half is sorted**. Which one is easy to tell: if `nums[lo] ≤ nums[mid]`, nothing drops between them and the left half is sorted; otherwise the right half is.

For the sorted half we know the exact range of values it covers, from its first element to its last. If `target` lies in that range, it can only be there. If not, it can only be in the other half. Either way, half of the range is ruled out.

## Brute force: O(n)

Scan every index and compare with `target`. Correct, but it ignores the ordering and the problem requires O(log n).

Another option is to first find the rotation point with a binary search (as in *Find Minimum in Rotated Sorted Array*), then run an ordinary binary search on the correct side. That is also O(log n), but it takes two passes instead of one.

## One-pass binary search

While `lo ≤ hi`:

1. `mid = lo + (hi - lo) / 2`. If `nums[mid] == target`, return `mid`.
2. If `nums[lo] ≤ nums[mid]`, the left half `lo … mid` is sorted:
   - if `nums[lo] ≤ target < nums[mid]`, continue left with `hi = mid - 1`,
   - otherwise continue right with `lo = mid + 1`.
3. Otherwise the right half `mid … hi` is sorted:
   - if `nums[mid] < target ≤ nums[hi]`, continue right with `lo = mid + 1`,
   - otherwise continue left with `hi = mid - 1`.

Return `-1` once the range is empty.

For `[20, 24, 1, 4, 8, 11, 15]` and target 22: at `mid = 3` (value 4), `20 > 4`, so the right half 4 … 15 is sorted. 22 isn't in it, so `hi = 2`. At `mid = 1` (24), the left half 20 … 24 is sorted and contains the range for 22, so `hi = 0`. At `mid = 0` (20), 22 is not in the one-element half `[20, 20)`, so `lo = 1`, and the range is empty: `-1`.

## Complexity

- **Time:** O(log n). Each step discards half the range.
- **Space:** O(1).

## Pitfalls

- **Use `≤` in `nums[lo] ≤ nums[mid]`.** When `lo == mid`, the left half is a single element and counts as sorted. With `<`, a two-element range like `[3, 1]` checks the wrong half.
- **Keep the range checks half-open toward `mid`.** `nums[mid]` was already compared, so the left check is `target < nums[mid]` and the right check is `nums[mid] < target`.
- **Compare against the ends of the sorted half,** not against `nums[mid]` alone. `target > nums[mid]` doesn't mean "go right" here: in `[13, 17, 21, 26, 2, 5, 9]`, 9 is smaller than 26 yet lies to the right.

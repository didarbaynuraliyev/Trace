## How it works

1. Sort `nums` in ascending order with `Arrays.sort(nums)` (dual-pivot quicksort on `int[]`).
2. Return `nums[nums.length - k]`, the element `k` positions from the right end.

## Complexity

- **Time:** O(n log n) average (roughly `1.7·10⁶` comparisons at `n = 10⁵`), regardless of how small `k` is.
- **Space:** O(log n) recursion stack inside `Arrays.sort`, while mutating `nums` in place.

## Compared with the best approach

Two lines of code and fast primitive-array cache locality make `Arrays.sort` tough to beat in raw wall-clock time on medium-sized arrays, and fine when you also need the rest of the array sorted. However, it mutates `nums` and pays `log n` instead of `log k` even when `k = 5` on `10⁵` elements—and the problem's follow-up specifically asks to beat sorting the whole array.

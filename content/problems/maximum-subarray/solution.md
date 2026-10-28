## Intuition

Every subarray ends somewhere. If, for each index `i`, you know the best sum of a subarray that **ends exactly at `i`**, the answer is simply the largest of those numbers.

The best subarray ending at `i` either is just `nums[i]` on its own, or it is `nums[i]` glued onto the best subarray ending at `i - 1`. Gluing helps exactly when that previous best is not negative. So the whole decision is: *is the run I'm carrying worth keeping?*

## Brute force

Try every start `l`, extend the end `r` to the right while keeping a running sum, and remember the largest sum seen. That is correct but performs about n²/2 additions: around 2·10¹⁰ for `n = 2·10⁵`. **O(n²)** time, O(1) space.

## Kadane's algorithm

Keep `current`, the best sum of a subarray ending at the index being processed, and `best`, the largest value `current` has ever had.

1. Start with `best = nums[0]` and `current = 0`.
2. For each `nums[i]`: if `current < 0`, set it to `0` (start a fresh run at `i`). Then add `nums[i]` to `current`.
3. Update `best = max(best, current)`.

**Why dropping the run is safe.** When `current` is negative, *every* subarray ending at `i - 1` has a negative sum, because `current` is the best of them. Take any subarray that starts before `i` and ends at `i` or later. Splitting it at `i`, its left part ends at `i - 1`, so it is worth less than zero. Removing that part gives a subarray starting at `i` with a strictly larger sum. No optimal subarray reaches back past `i`, so forgetting the run loses nothing.

**Why keeping it is safe.** When `current ≥ 0`, it is the largest sum among subarrays ending at `i - 1`, and adding a non-negative head start to `nums[i]` can't make it worse. A negative `nums[i]` does not end the run either: in `[5, -2, 6]` the run `5, -2` still sums to 3, which makes the 6 worth 9.

For `[2, -4, 3, -1, 4, -6, 2]`, `current` goes 2, −2, then resets and goes 3, 2, 6, 0, 2. The largest value it reaches is 6, the block `3, -1, 4`.

## Complexity

- **Time:** O(n), one pass with constant work per element.
- **Space:** O(1), two integers.

## Pitfalls

- **Don't start `best` at 0.** The subarray must be non-empty, so for `[-3, -1, -2]` the answer is −1, not 0. Start from `nums[0]`.
- **Reset on a negative *sum*, not on a negative *element*.** Cutting the run at every negative number misses answers like `5 + (−2) + 6 = 9`.
- **Mind the order of reset and update.** Writing `current = max(0, current + nums[i])` and then updating `best` reports 0 for all-negative arrays. Either drop the old run *before* adding, as above, or update `best` before clamping.
- **No overflow here:** with at most 2·10⁵ values of size ≤ 10⁴, every sum stays within ±2·10⁹, which fits in an `int`.

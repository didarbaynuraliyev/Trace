## Intuition

Every triplet has a smallest value. If we fix it as `nums[i]`, the other two must add up to `-nums[i]`, which is the sorted pair search from Two Sum II. Sorting gives us two things at once: the pair search can use converging pointers, and equal values sit side by side, so duplicates can be skipped by comparing with a neighbour instead of storing triplets in a set.

## Brute force: O(n³)

Check every triple `i < j < k`, sort each hit and put it in a set to drop repeats. With `n = 3000` that's about 4.5·10⁹ triples, which takes many seconds.

## Sort, then two pointers for each fixed value: O(n²)

Sort `nums`, then for each `i`:

1. If `nums[i] > 0`, stop: everything to its right is at least as large, so no sum can reach 0.
2. If `nums[i]` equals `nums[i - 1]`, skip it: every triplet starting with this value was already found.
3. Put `l = i + 1` and `r = n - 1`. While `l < r`, look at `sum = nums[i] + nums[l] + nums[r]`:
   - `sum < 0`: the sum must grow, and `nums[r]` is already the largest choice, so move `l` right.
   - `sum > 0`: the sum must shrink, so move `r` left.
   - `sum == 0`: record the triplet, move both pointers inward, then move `l` past values equal to the one just used.

For `[-2, 0, 1, 1, 2, -1, -1]` the sorted array is `[-2, -1, -1, 0, 1, 1, 2]`. Fixing -2 finds `[-2, 0, 2]` and `[-2, 1, 1]`, fixing -1 finds `[-1, -1, 2]` and `[-1, 0, 1]`, the second -1 is skipped, and 0 finds nothing.

## Complexity

- **Time:** O(n²). Sorting is O(n log n), and for each `i` the two pointers cross the rest of the array once.
- **Space:** O(1) besides the output list and the sort's own bookkeeping.

## Pitfalls

- **Skip duplicates in two places.** Skip a repeated `nums[i]`, and after a hit skip repeated `nums[l]`. Missing either one reports the same triplet twice.
- **Compare with the previous value, not the next one.** `nums[i] == nums[i + 1]` would skip the first `-1` in `[-1, -1, 2]` and lose that triplet.
- **Stop at `nums[i] > 0`, not `nums[i] >= 0`.** Three zeros are a valid triplet, so a fixed value of 0 still has to be searched.

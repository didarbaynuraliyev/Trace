## Intuition

The median splits all `m + n` values into a **left half** and a **right half**, with every left value ≤ every right value. Suppose the left half takes the first `i` values of `nums1`. Its size is fixed at `half = (m + n + 1) / 2`, so it must take exactly `j = half − i` values from `nums2`. One number, `i`, describes the whole split.

Both arrays are sorted, so a split is correct exactly when the values on either side of the two cuts are in order:

- `nums1[i − 1] ≤ nums2[j]` (the end of nums1's left part is not bigger than the start of nums2's right part), and
- `nums2[j − 1] ≤ nums1[i]`.

If the first check fails, too many values came from `nums1`, so `i` must shrink. If the second fails, too few came from `nums1`, so `i` must grow. That one-directional answer makes `i` binary-searchable.

## Brute force: O(m + n)

Merge the two arrays like in merge sort, stopping at the middle, and read off the median. This is simple and runs in linear time with O(1) extra space if you only track the last two values.

**Why there is no stress test here.** The judge can't tell this apart from the optimal solution. Just reading the input is already O(m + n), and even for a million values the merge takes about a millisecond. The binary search is what the problem and interviewers ask for, but the time limit won't enforce it.

## Binary search on the partition

1. Make `nums1` the shorter array (swap if needed). Searching the shorter one is faster, and it keeps `j = half − i` within `[0, n]` for every `i` in `[0, m]`.
2. Search `i` in `[lo, hi] = [0, m]`. For `i = lo + (hi − lo) / 2` and `j = half − i`, read the four boundary values `leftA = nums1[i − 1]`, `rightA = nums1[i]`, `leftB = nums2[j − 1]`, `rightB = nums2[j]`. A cut at the very start or end of an array has no value on one side; use `−∞` on the left and `+∞` on the right so that side never fails a check.
3. If `leftA > rightB`: `hi = i − 1`. If `leftB > rightA`: `lo = i + 1`.
4. Otherwise the split is correct. The left half's largest value is `max(leftA, leftB)`, and the right half's smallest is `min(rightA, rightB)`. For an odd total, the left half has the extra value, so the median is that maximum. For an even total, average the two.

For `[1, 4, 9]` and `[2, 3, 7, 10, 12]`, `half = 4`. Trying `i = 1, j = 3` puts 7 on the left while 4 is on the right, so `lo = 2`. Then `i = 2, j = 2` gives left `{1, 4, 2, 3}` and right `{9, 7, 10, 12}`; the checks `4 ≤ 7` and `3 ≤ 9` pass, and the median is `(4 + 7) / 2 = 5.5`.

## Complexity

- **Time:** O(log min(m, n)). The search runs over the `m + 1` possible cuts of the shorter array.
- **Space:** O(1).

## Pitfalls

- **Search the shorter array.** With `i` ranging over the longer one, `j = half − i` can become negative or exceed `n`.
- **Sentinels at the edges.** `i = 0` means nothing from `nums1` is on the left, so `leftA` must never fail a check: use `Integer.MIN_VALUE`. Likewise `Integer.MAX_VALUE` for `rightA` when `i = m`, and the same for `nums2`.
- **Divide by `2.0`.** `(leftMax + rightMin) / 2` is integer division in Java and turns 5.5 into 5.
- **`half = (m + n + 1) / 2`** puts the extra value of an odd total into the left half, which is why the odd case returns the left maximum.

## How it works

1. `len[i]` is the length of the longest increasing subsequence that ends exactly at `nums[i]`.
2. For each `i`, start with `len[i] = 1`: `nums[i]` on its own.
3. Compare it with every earlier `j`. If `nums[j] < nums[i]`, `nums[i]` can extend the subsequence ending at `nums[j]`, so `len[i] = max(len[i], len[j] + 1)`.
4. Keep the largest `len[i]` in `best` and return it.

For `[3, 8, 4, 9, 2, 5, 6]` this gives `len = [1, 2, 2, 3, 1, 3, 4]`, so the answer is 4.

## Complexity

- **Time:** O(n²). Element `i` is compared with all `i` earlier ones: n·(n − 1)/2 comparisons, about 5·10⁹ at n = 10⁵.
- **Space:** O(n) for `len`.

## Compared with the best approach

It's the classic DP and the one to reach for first: simple, correct, and `len[]` lets you walk back to an actual subsequence. Its cost is the inner loop, which looks at every earlier number even though most of them can't help. Patience sorting computes the same `len[i]` values (each new number lands in slot `len[i] − 1` of `tails`), but it keeps only the smallest tail for each length. Those tails are sorted, so one binary search replaces the whole inner loop.

## How it works

1. If `|target| > total`, return 0. Otherwise store a running sum `s` at column `s + total`, so the sums from −`total` to `total` fit in an array.
2. `ways[0][total] = 1`: before any number has a sign, the sum is 0 in exactly one way.
3. For row `i`, every non-zero count in row `i − 1` at sum `s` is added to `s + num` and to `s − num`. Patterns that reach the same sum from different directions add up.
4. Return `ways[n][target + total]`.

For `nums = [1, 1, 2, 2]` the rows (zeros left out) are `0:1`, then `−1:1 1:1`, then `−2:1 0:2 2:1`, then `−4:1 −2:2 0:2 2:2 4:1`, then `−6:1 −4:2 −2:3 0:4 2:3 4:2 6:1`, so `ways[4][2] = 3`.

## Complexity

- **Time:** O(n·total). Each row scans 2·total + 1 sums.
- **Space:** O(n·total): (n + 1)·(2·total + 1) ints, about 8·10⁴ at the limits.

## Compared with the best approach

It's the most direct DP: merge the patterns that share a running sum. Each row only reads the row above, so two rows would already be enough. The best approach goes further: since P − N = target and P + N = total, it only needs the subsets with sum P = (total + target) / 2, which takes one row of at most total + 1 counts and no negative sums. The running-sum table is still the one to use when the subset trick breaks, for example if a number could also be left out, which gives three choices instead of two.

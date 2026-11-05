## How it works

1. If the lengths don't add up, return `false`.
2. Make `dp` with `m + 1` rows and `n + 1` columns: `dp[i][j]` says whether the first `i` letters of `s1` and the first `j` letters of `s2` can be merged into the first `i + j` letters of `s3`. Set `dp[0][0] = true`.
3. Fill it row by row. The last letter `s3[i + j − 1]` came from `s1` (`dp[i − 1][j]` is true and `s1[i − 1]` matches) or from `s2` (`dp[i][j − 1]` is true and `s2[j − 1]` matches).
4. Return `dp[m][n]`.

## Complexity

- **Time:** O(m·n). Each cell does two O(1) checks.
- **Space:** O(m·n): 101 × 101, about 10⁴ booleans, at the limits.

## Compared with the best approach

It's the clearest version and the one to draw first. The rolling row does exactly the same work, but notices that each cell reads only the cell above and the cell to its left, so it keeps min(m, n) + 1 booleans instead of the whole table. The full table is still the right choice when you need to show *how* the letters interleave: walking back from `dp[m][n]` through true cells recovers one valid split.

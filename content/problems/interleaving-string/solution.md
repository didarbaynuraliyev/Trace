## Intuition

Build `s3` letter by letter. Each next letter must be the next unused letter of `s1` or the next unused letter of `s2`. When both match, a greedy choice can fail: for `s1 = "aab"`, `s2 = "axy"`, `s3 = "aaxaby"`, taking both leading `a`s from `s1` leaves `b` and `axy` against `xaby`, which is stuck.

The key observation: if you have used `i` letters of `s1` and `j` letters of `s2`, you have matched exactly the first `i + j` letters of `s3`. So the pair `(i, j)` describes the situation completely, and there are only `(m + 1)·(n + 1)` such pairs. Put them in a table: `dp[i][j]` is true when the first `i` letters of `s1` and the first `j` letters of `s2` can be merged into the first `i + j` letters of `s3`. The last of those letters, `s3[i + j − 1]`, came either from `s1` (then the cell above, `dp[i − 1][j]`, must be true) or from `s2` (then the cell to the left, `dp[i][j − 1]`, must be true).

## Bottom-up DP with one rolling row

Each cell reads only the cell above and the cell to its left. So filling the table row by row needs just one array, overwritten from left to right:

1. If `s2` is longer than `s1`, swap them. Which string is called `s1` doesn't change the answer, and the row should run over the shorter one.
2. If `m + n != s3.length()`, return `false`.
3. Make `dp` with `n + 1` cells and set `dp[0] = true`: using nothing builds the empty prefix.
4. For each row `i = 0..m` and each `j = 0..n`, except `(0, 0)`:
   - `fromS1 = i > 0 && dp[j] && s1[i − 1] == s3[i + j − 1]`. Before the overwrite, `dp[j]` still holds the row above.
   - `fromS2 = j > 0 && dp[j − 1] && s2[j − 1] == s3[i + j − 1]`. `dp[j − 1]` is already the new row: the cell to the left.
   - `dp[j] = fromS1 || fromS2`.
5. Return `dp[n]`.

In the first example, the cell for one letter of each string is true two ways: `"aa"` is the `a` of `s1` then the `a` of `s2`, or the other way round. The row keeps both possibilities alive instead of committing to one, which is exactly what greedy can't do.

## Complexity

- **Time:** O(m·n). Every cell does two constant-time checks.
- **Space:** O(min(m, n)). One row over the shorter string, at most 101 booleans.

## Pitfalls

- **Length check first:** without it, `s3.charAt(i + j - 1)` can go out of bounds or an answer with leftover letters can look valid.
- **Use OR, not overwrite:** a cell is true if *either* source works. Assigning the second check's result directly would erase a `true` from the first.
- **Index of the letter:** cell `(i, j)` checks `s3[i + j − 1]`, the last letter of the prefix, not `s3[i + j]`.
- **Overwrite column 0 too:** in row `i`, `dp[0]` must turn false as soon as `s1[i − 1]` stops matching `s3[i − 1]`. Skipping it leaves a stale `true` from the row above.

## Intuition

Look at the last letter of each string.

- **They are equal** (like `"stone"` and `"plane"`, which both end in `e`): pairing them can never hurt, so the answer is 1 + the LCS of the two strings without that last letter.
- **They differ:** they can't be paired with each other, so at least one of them is not used. Try both: drop the last letter of `text1`, or drop the last letter of `text2`, and keep the better result.

Each step shortens one or both strings, so every subproblem is "a prefix of `text1` against a prefix of `text2`". There are only `(m + 1)·(n + 1)` such pairs. Put them in a table `dp[i][j]`: the LCS of the first `i` letters of `text1` and the first `j` letters of `text2`. Row 0 and column 0 are 0, and

- equal letters: `dp[i][j] = dp[i − 1][j − 1] + 1`
- different letters: `dp[i][j] = max(dp[i − 1][j], dp[i][j − 1])`

## Bottom-up DP with one rolling row

Every cell reads only the row above it and the cell to its left. So filling the table row by row needs just one array, overwritten from left to right:

1. If `text2` is longer, swap the strings, so the row runs over the shorter one.
2. Start with `dp` = `n + 1` zeros: row 0.
3. For each letter of `text1`, set `diagonal = 0` (the empty-prefix column) and sweep `j = 1..n`:
   - Save `above = dp[j]`. It still holds the previous row, `dp[i − 1][j]`.
   - Equal letters: `dp[j] = diagonal + 1`. Otherwise: `dp[j] = max(above, dp[j − 1])`, where `dp[j − 1]` is already the new row.
   - Set `diagonal = above`: the old `dp[j]` is the diagonal for the next column.
4. Return `dp[n]`.

For `"river"` against `"rover"` the row ends as `0 1 1 2 3 4`: the `o`/`i` mismatch costs one letter, everything else matches.

## Complexity

- **Time:** O(m·n). Each cell is computed once in O(1).
- **Space:** O(min(m, n)). One row over the shorter string.

## Pitfalls

- **Save the diagonal before it's gone.** Once `dp[j − 1]` is overwritten, its old value is lost, so carry it in `diagonal`, and reset `diagonal` to 0 at the start of every row.
- **Subsequence, not substring:** a mismatch does not reset anything to 0. It inherits the better neighbour.
- **Mismatch needs both neighbours:** taking only the cell above misses answers that drop a letter of `text2` instead.
- **The row gives the length only.** To spell out the subsequence itself you need the full table, so you can walk back from the bottom-right cell.

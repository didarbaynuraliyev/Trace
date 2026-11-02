## How it works

1. Make a table `dp` with `m + 1` rows and `n + 1` columns. Row 0 and column 0 stay 0: an empty prefix shares nothing.
2. Fill it row by row. If `text1[i − 1] == text2[j − 1]`, then `dp[i][j] = dp[i − 1][j − 1] + 1`. Otherwise `dp[i][j] = max(dp[i − 1][j], dp[i][j − 1])`.
3. Return `dp[m][n]`, the cell that covers both whole strings.

## Complexity

- **Time:** O(m·n). Each cell is filled once in O(1).
- **Space:** O(m·n): 1001 × 1001, about 10⁶ ints, at the limits.

## Compared with the best approach

It's the clearest version, and the one to draw on a whiteboard first. The rolling row does exactly the same work, but notices that each row reads only the row above it, so it keeps min(m, n) + 1 numbers instead of the whole table. The full table is still the right choice when you need the subsequence itself and not just its length: walking back from `dp[m][n]` through the diagonal steps spells it out.

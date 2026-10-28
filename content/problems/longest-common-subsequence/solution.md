## Intuition

Look at the last letter of each string.

- **They are equal** (like `"stone"` and `"plane"`, which both end in `e`): pairing them can never hurt, so the answer is 1 + the LCS of the two strings without that last letter.
- **They differ:** they can't be paired with each other, so at least one of them is not used. Try both: drop the last letter of `text1`, or drop the last letter of `text2`, and keep the better result.

Each step shortens one or both strings, so every subproblem is "a prefix of `text1` against a prefix of `text2`". There are only `(m + 1)·(n + 1)` such pairs.

## Brute force: plain recursion

```java
int lcs(String a, String b, int i, int j) {
    if (i == 0 || j == 0) return 0;
    if (a.charAt(i - 1) == b.charAt(j - 1)) return lcs(a, b, i - 1, j - 1) + 1;
    return Math.max(lcs(a, b, i - 1, j), lcs(a, b, i, j - 1));
}
```

When letters keep mismatching, every call branches in two, so the time grows like **O(2^(m+n))**. Two 1000-letter strings with no shared letter never finish.

## Memoization

The same pair `(i, j)` is reached along many branches: `(i − 1, j − 1)` is reachable through `(i − 1, j)` and through `(i, j − 1)`. Cache each `lcs(i, j)` in an `(m + 1) × (n + 1)` array the first time it is computed. Every pair is then solved once: **O(m·n)** time, but recursion up to `m + n` deep.

## Bottom-up table

Fill `dp[i][j]` for growing prefixes so that the three cells each entry reads (above, left, diagonal) are always ready:

1. `dp[0][j] = dp[i][0] = 0`: an empty prefix shares nothing.
2. For `i = 1..m` and `j = 1..n`:
   - equal letters: `dp[i][j] = dp[i - 1][j - 1] + 1`
   - different letters: `dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])`
3. Return `dp[m][n]`.

For `"river"` against `"rover"` the last row reads `0 1 1 2 3 4`: the `o`/`i` mismatch costs one letter, everything else matches.

To recover the subsequence itself, walk back from `dp[m][n]`: move diagonally on a match (and record the letter), otherwise move toward the larger neighbour.

## Space optimization: two rows

Row `i` reads only row `i − 1` and itself, so keep two arrays of length `n + 1` and swap them after each row. Iterate over the shorter string in the inner loop and the space becomes **O(min(m, n))**. With a single array, save the old `dp[j - 1]` in a variable before overwriting it, because it is the diagonal for the next column.

## Complexity

- **Time:** O(m·n). Each cell is filled once in O(1).
- **Space:** O(m·n) for the table, or O(min(m, n)) with two rows.

## Pitfalls

- **Off-by-one:** `dp` has `m + 1` rows and `n + 1` columns, and cell `(i, j)` compares `text1[i - 1]` with `text2[j - 1]`.
- **Subsequence, not substring:** a mismatch does not reset anything to 0. It inherits the better neighbour.
- **Mismatch needs both neighbours:** taking only `dp[i - 1][j]` misses answers that drop a letter of `text2` instead.
- **Equal letters:** you don't need to also try the neighbours. Pairing the two last letters is always at least as good.

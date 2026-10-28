## Intuition

Compare the **last** letters of the two words.

- If they are equal, leave that letter alone. The answer is whatever it costs to fix everything before it.
- If they differ, some edit has to deal with the end, and there are exactly three options:
  - **Replace** the last letter of `word1` with the last letter of `word2`. Both ends now match, so what remains is both words without their last letter.
  - **Delete** the last letter of `word1`. What remains is `word1` without its last letter against all of `word2`.
  - **Insert** the last letter of `word2` at the end of `word1`. That new letter matches, so what remains is all of `word1` against `word2` without its last letter.

Each option costs 1 plus a smaller version of the same problem, and the answer is the cheapest of the three.

## Brute force: plain recursion, exponential

Write `solve(i, j)` for "the first `i` letters of `word1` into the first `j` letters of `word2`":

- `solve(0, j) = j` (insert all), `solve(i, 0) = i` (delete all).
- Equal last letters: `solve(i - 1, j - 1)`.
- Otherwise: `1 + min(solve(i - 1, j - 1), solve(i - 1, j), solve(i, j - 1))`.

Every mismatch branches three ways and the same `(i, j)` pairs are solved over and over. The running time grows roughly like `3^(m + n)`, hopeless for 500-letter words.

## Memoization: O(m · n)

There are only `(m + 1) · (n + 1)` distinct pairs `(i, j)`. Cache `solve(i, j)` in a table the first time it is computed and the recursion does O(1) work per pair.

## Bottom-up table over prefixes

Fill `dist[i][j]` row by row so every cell's three sources are ready before it:

1. `dist[i][0] = i` and `dist[0][j] = j`.
2. For `i, j ≥ 1`: if `word1[i-1] == word2[j-1]`, copy the diagonal `dist[i-1][j-1]`.
3. Otherwise take `1 + min(diagonal, above, left)`. The diagonal is replace, the cell above is delete, and the cell to the left is insert.
4. Return `dist[m][n]`.

For `cart → chat`, the cell for `"ca" → "ch"` sees `'a' ≠ 'h'`. Replace costs `1 + dist[1][1] = 1 + 0`, delete costs `1 + dist[1][2] = 2`, insert costs `1 + dist[2][1] = 2`, so it stores 1. The final cell is 2: insert `h`, delete `r`.

## Space optimization: two rows

Row `i` reads only row `i - 1` and the cell just to its left. Keep a `prev` and a `curr` array of length `n + 1` and swap them after each row. A single array also works if you save the old diagonal value in a variable before overwriting it. Putting the shorter word on the columns gives O(min(m, n)) space.

## Complexity

- **Time:** O(m · n). Every cell is filled once from three neighbours.
- **Space:** O(m · n) for the full table, or O(min(m, n)) with rolling rows.

## Pitfalls

- **Off by one.** The table is `(m + 1) × (n + 1)`, and cell `(i, j)` compares `word1[i-1]` with `word2[j-1]`.
- **Base row and column.** They are `i` and `j`, not 0. Turning `"abc"` into `""` costs 3.
- **Don't add 1 when the letters match.** Equal letters copy the diagonal for free, and taking `1 + min(...)` there overcounts.
- **Which neighbour is which:** above means `word1` lost a letter (delete), left means `word2` lost one (insert), and diagonal means both did (replace).

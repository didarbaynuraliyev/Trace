## Intuition

Compare the **last** letters of the two words.

- If they are equal, leave that letter alone. The answer is whatever it costs to fix everything before it.
- If they differ, some edit has to deal with the end, and there are exactly three options:
  - **Replace** the last letter of `word1` with the last letter of `word2`. Both ends now match, so what remains is both words without their last letter.
  - **Delete** the last letter of `word1`. What remains is `word1` without its last letter against all of `word2`.
  - **Insert** the last letter of `word2` at the end of `word1`. That new letter matches, so what remains is all of `word1` against `word2` without its last letter.

Each option costs 1 plus a smaller version of the same problem, and the answer is the cheapest of the three. Every smaller problem is "a prefix of `word1` into a prefix of `word2`", so there are only `(m + 1) · (n + 1)` of them. In a table, `dist[i][j]` is the fewest edits from the first `i` letters of `word1` to the first `j` letters of `word2`. Equal letters copy the diagonal `dist[i-1][j-1]`; different ones take 1 plus the cheapest of the diagonal (replace), the cell above (delete) and the cell to the left (insert).

## Bottom-up DP with one rolling row

Every cell reads only the row above (the diagonal and straight up) and the cell to its left. So one array, overwritten left to right, is enough:

1. If `word2` is longer, swap the words. The distance is the same both ways (every insert becomes a delete and back), and the row should run over the shorter word.
2. Start with `dist[j] = j`: row 0, building `j` letters out of nothing.
3. For each letter of `word1` (`i = 1..m`), save `diagonal = dist[0]`, then set `dist[0] = i` (delete all `i` letters). Sweep `j = 1..n`:
   - Save `above = dist[j]`. It still holds the previous row.
   - Equal letters: `dist[j] = diagonal`. Otherwise `dist[j] = 1 + min(diagonal, above, dist[j - 1])`, where `dist[j - 1]` is already the new row.
   - Set `diagonal = above`: the old `dist[j]` is the diagonal for the next column.
4. Return `dist[n]`.

For `cart → chat`, the cell for `"ca" → "ch"` sees `'a' ≠ 'h'`. Replace costs 1 + 0 (the saved diagonal), delete costs 1 + 1 (above) and insert costs 1 + 1 (left), so it stores 1. The last row ends as `4 3 3 3 2`: two edits, insert `h` and delete `r`.

## Complexity

- **Time:** O(m · n). Every cell is computed once from three neighbours.
- **Space:** O(min(m, n)). One row over the shorter word plus a saved diagonal.

## Pitfalls

- **Off by one.** Row `i` compares `word1[i-1]` with `word2[j-1]`.
- **Base row and column.** Row 0 is `0, 1, …, n`, and each new row starts with `dist[0] = i`, not 0. Turning `"abc"` into `""` costs 3.
- **Save the diagonal before it's gone.** Once `dist[j - 1]` is overwritten, its old value is lost, so carry it in `diagonal`, and start every row from the old `dist[0]`.
- **Don't add 1 when the letters match.** Equal letters copy the diagonal for free, and taking `1 + min(...)` there overcounts.

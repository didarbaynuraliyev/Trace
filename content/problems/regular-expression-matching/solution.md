## Intuition

Read the pattern as a list of pieces: a letter, a `.`, or a starred piece `x*`. The first two kinds always consume exactly one letter of `s`. A starred piece is the only source of difficulty, and it boils down to a two-way choice:

- **zero copies:** skip `x*` entirely, or
- **one more copy:** if the current letter fits `x`, let `x*` consume it and *stay* on the same `x*`, which may take more letters later.

Every other count (2, 3, …) is just "one more" applied several times, so these two options cover everything.

Work on prefixes. With `m = s.length` and `n = p.length`, let `match[i][j]` say whether the first `i` letters of `s` match the first `j` characters of `p`. A letter or `.` must fit `s[i-1]`, and then the answer is the diagonal `match[i-1][j-1]`. A star `x*` gives zero copies, `match[i][j-2]`, or one more copy, `fits(s[i-1], x) && match[i-1][j]`: the star took the letter and is still available, so it's the same column one row up.

## Bottom-up DP with one rolling row

Each cell reads only the row above (straight up and the diagonal) and its own row two columns back. So fill the rows one at a time in a single array, overwriting it left to right:

1. `match` has `n + 1` cells, all false.
2. For each row `i = 0..m`, save `diagonal = match[0]`, then set `match[0] = (i == 0)`: an empty pattern matches only the empty string. Sweep `j = 1..n`:
   - Save `above = match[j]`, the previous row's value.
   - If `p[j-1] == '*'`: `match[j] = match[j-2] || (i > 0 && fits(s[i-1], p[j-2]) && above)`. `match[j-2]` is already the new row, which is what zero copies needs.
   - Otherwise: `match[j] = i > 0 && fits(s[i-1], p[j-1]) && diagonal`.
   - Set `diagonal = above` for the next column.
3. Return `match[n]`.

Row 0 matters: `x*y*` matches the empty string through the zero-copies rule, and later rows build on that. With `s = "baaac"` and `p = "ba*c"`, the `*` cell turns true in row `b` (zero copies after `b`), then stays true in each `a` row, because the `a` fits and the old value of the same cell is true. Finally the `c` cell reads the diagonal saved from the last `a` row.

The row can't be put over the shorter of the two strings, as in Edit Distance, because `s` and `p` play different roles. It runs over the pattern.

## Complexity

- **Time:** O(m · n). Every cell is computed once in O(1).
- **Space:** O(n). One row of `n + 1` booleans and a saved diagonal.

## Pitfalls

- **The star belongs to the piece before it.** When `p[j-1] == '*'`, compare the letter with `p[j-2]`, not with `'*'`.
- **"One more" reads the old value of the same cell.** That is `above`, saved before the overwrite, not the diagonal, because the star can keep taking letters.
- **Reset `match[0]` in every row.** It's true only in row 0. Leaving it true would let an empty pattern match letters.
- **Don't skip row 0, and only `match[n]` counts.** Patterns like `a*b*c*` match the empty string, and `"ab"` does not match `"a"` just because some cell of the row is true.

## Intuition

Read the pattern as a list of pieces: a letter, a `.`, or a starred piece `x*`. The first two kinds always consume exactly one letter of `s`. A starred piece is the only source of difficulty, and it boils down to a two-way choice:

- **zero copies:** skip `x*` entirely, or
- **one more copy:** if the current letter fits `x`, let `x*` consume it and *stay* on the same `x*`, which may take more letters later.

Every other count (2, 3, …) is just "one more" applied several times, so these two options cover everything.

## Brute force: backtracking, exponential

Match from the front. If the next piece is starred, try "skip it" and, if the letter fits, "consume a letter and stay". Otherwise the letter must fit, and both sides advance by one. This is correct, but it re-solves the same `(position in s, position in p)` pairs again and again. On `s = "aaa…a"` (1000 letters) against `p = "a*a*…a*b"` it tries every way to split the a's among the stars before it sees that the final `b` can never match, which is astronomically many splits.

## Memoization: O(m · n)

The backtracking state is only a pair `(i, j)`: how much of `s` and how much of `p` is used. There are `(m + 1) · (n + 1)` such pairs. Cache each result, and the same recursion runs in O(m · n), since each state does O(1) work.

## Bottom-up table over prefixes

Let `match[i][j]` say whether the first `i` letters of `s` match the first `j` characters of `p`:

1. `match[0][0] = true`. An empty pattern matches nothing else, so the rest of column 0 is false.
2. If `p[j-1]` is a letter or `.`: `match[i][j] = i > 0 && fits(s[i-1], p[j-1]) && match[i-1][j-1]`, where `fits` accepts an equal letter or a dot.
3. If `p[j-1] == '*'` and `x = p[j-2]`:
   - zero copies: `match[i][j-2]` (two columns to the left),
   - one more: `i > 0 && fits(s[i-1], x) && match[i-1][j]` (directly above, same column, because the star stays available).
4. Return `match[m][n]`.

Row `i = 0` must be filled too: `x*y*` matches the empty string through the zero-copies rule.

With `s = "baaac"` and `p = "ba*c"`, the `*` column becomes true in row `b` (zero copies after `b`), and then in each `a` row, because each `a` fits and the cell above is already true. Finally the `c` column reads the diagonal from the last `a` row.

## Space optimization: two rows

Row `i` reads only row `i - 1` (above and diagonal) and its own row (two columns left). Keeping `prev` and `curr` arrays of length `n + 1` gives O(n) space.

## Complexity

- **Time:** O(m · n). Every cell is computed once in O(1).
- **Space:** O(m · n) for the table, or O(n) with two rows.

## Pitfalls

- **The star belongs to the piece before it.** When `p[j-1] == '*'`, compare the letter with `p[j-2]`, not with `'*'`.
- **"One more" stays in the same column.** It reads `match[i-1][j]`, not `match[i-1][j-2]`, because the star can keep taking letters.
- **Don't skip row 0.** Patterns like `a*b*c*` match the empty string, and later rows depend on that.
- **Matching is for the whole string.** `"ab"` does not match `"a"`. Only `match[m][n]` counts, not any cell in the last row or column.

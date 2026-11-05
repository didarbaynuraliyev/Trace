## How it works

1. Make `match` with `m + 1` rows and `n + 1` columns: `match[i][j]` says whether the first `i` letters of `s` match the first `j` characters of `p`. `match[0][0] = true`, and the rest of column 0 is false.
2. Fill it row by row, starting with row 0, since stars can match the empty string. A letter or `.` needs `fits(s[i-1], p[j-1])` and the diagonal `match[i-1][j-1]`.
3. A star `x*` is true if zero copies work, `match[i][j-2]` two columns to the left, or if the letter fits `x` and the cell directly above, `match[i-1][j]`, is true: the star takes one more letter.
4. Return `match[m][n]`.

## Complexity

- **Time:** O(m · n). Each cell is computed once in O(1).
- **Space:** O(m · n): 1001 × 1001, about 10⁶ booleans, at the limits.

## Compared with the best approach

It's the clearest version and the one to draw first. The rolling row does exactly the same work, but notices that each cell reads only the row above (straight up and diagonal) and its own row two columns back, so it keeps one row of n + 1 booleans and a saved diagonal. The full table is worth drawing when you want to see every partial match at once, for example to explain why a pattern fails.

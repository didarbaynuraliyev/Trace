## How it works

1. Same recursion: if the last letters match, `lcs(i, j) = lcs(i − 1, j − 1) + 1`; otherwise `lcs(i, j) = max(lcs(i − 1, j), lcs(i, j − 1))`. An empty prefix gives 0.
2. Keep a memo with `m + 1` rows and `n + 1` columns, filled with `-1`, which means "not solved yet".
3. Before solving `lcs(i, j)`, check `memo[i][j]`. If it's there, return it. Otherwise solve it, store it, and return it.

## Complexity

- **Time:** O(m·n). Each pair is solved once; every repeat is an O(1) lookup.
- **Space:** O(m·n) for the memo, plus up to m + n nested calls on the stack.

## Compared with the best approach

It's accepted, and it's the natural fix once you see the repeated calls. But it pays for the whole (m + 1) × (n + 1) memo, about 10⁶ cells at the limits, and a function call per cell, up to 2000 deep. The best approach fills the same answers in a loop, row by row, and since each row only reads the row above it, it keeps a single row of min(m, n) + 1 numbers.

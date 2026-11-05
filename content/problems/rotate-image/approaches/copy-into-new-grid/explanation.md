## How it works

1. Allocate `rotated = new int[n][n]`.
2. For every cell, write `rotated[c][n - 1 - r] = matrix[r][c]`. Only `rotated` is written, so no value of `matrix` is overwritten before it has been read.
3. Copy each row of `rotated` back into `matrix` with `System.arraycopy`, because the caller only sees `matrix`.

## Complexity

- **Time:** O(n²): every cell is read once and written twice, into `rotated` and then back.
- **Space:** O(n²) extra for `rotated`, 400 ints at `n = 20`.

## Compared with the best approach

It is the most direct translation of the rule `(r, c) → (c, n − 1 − r)`, and the judge accepts it, because it only checks the final grid. But the problem asks for an in-place turn without a second grid, and this approach is exactly that second grid. Transpose + reverse makes the same turn with plain swaps and one temporary variable. The copy is still a good way to check your understanding of the index rule, or the right tool when the picture isn't square, where an in-place turn is impossible because the shape changes.

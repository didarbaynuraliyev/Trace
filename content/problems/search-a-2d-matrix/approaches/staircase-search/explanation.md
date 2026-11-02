## How it works

1. Start at the top-right corner `(r = 0, c = cols - 1)`, which is simultaneously the largest value in row `0` and the smallest remaining value in column `cols - 1`.
2. Read `value = matrix[r][c]`. If `value == target`, return `true`.
3. If `value < target`, no cell in row `r` can reach `target`, so increment `r` to drop that row. Otherwise `value > target`, so no cell below in column `c` can match; decrement `c` to drop that column.
4. Return `false` if `r == rows` or `c < 0`.

## Complexity

- **Time:** O(m + n). Each step eliminates one row or one column, taking at most `m + n - 1 = 199` comparisons on a `100 × 100` matrix.
- **Space:** O(1). Only `r` and `c`.

## Compared with the best approach

Staircase search uses row-sorted and column-sorted order, which makes it the optimal O(m + n) solution for *Search a 2D Matrix II* (where rows may overlap). Here, however, each row starts strictly above where the previous row ended—a stronger total order that flattened binary search exploits to finish in at most `14` comparisons instead of `199`.

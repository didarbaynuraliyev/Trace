You are given an `m × n` grid of integers `matrix`. A path walks from cell to cell, and every step goes to one of the four side neighbours (up, down, left or right) whose value is **strictly larger** than the current one. Diagonal steps and steps off the grid are not allowed.

A path may start at any cell. Return the number of cells on the longest such path.

### Constraints

- `1 ≤ m, n ≤ 200`
- `0 ≤ matrix[r][c] ≤ 2³¹ − 1`

### Follow-up

Every cell can start a path, and many paths run through the same cells. Can you make sure the best path out of each cell is worked out only once?

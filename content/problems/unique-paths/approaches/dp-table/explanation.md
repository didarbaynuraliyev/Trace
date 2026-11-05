## How it works

1. Make an `m × n` table `paths`, where `paths[r][c]` is the number of routes from the start to `(r, c)`.
2. Fill it row by row, left to right, so the cell above and the cell to the left are always ready.
3. Row 0 and column 0 get 1: a straight line is the only way there. Every other cell gets `paths[r − 1][c] + paths[r][c − 1]`.
4. Return `paths[m − 1][n − 1]`.

For a 3 × 4 board the table is `1 1 1 1 / 1 2 3 4 / 1 3 6 10`.

## Complexity

- **Time:** O(m·n). One addition per cell.
- **Space:** O(m·n) for the table.

## Compared with the best approach

It's the clearest picture of the counting, and the version most people write first. No value ever exceeds the final answer, so the `int` table can't overflow. But each row only reads the row above it, so one row would do, and the formula needs no table at all: it counts the orders of the m + n − 2 moves directly. Keep the full table when you need every cell's count, for example to answer many queries on the same board.

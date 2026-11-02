## How it works

1. Visit every cell and skip `'.'`.
2. For a digit at `(r, c)`, scan the other 8 cells of row `r`. If one holds the same digit, return `false`.
3. Scan the other 8 cells of column `c` the same way.
4. Find the top-left corner of the cell's box, `((r / 3) * 3, (c / 3) * 3)`, and scan the other 8 cells of that box.
5. If no scan ever finds a repeat, return `true`.

Nothing is remembered between cells. A row with five digits is read five times.

## Complexity

- **Time:** O(n³) on an `n × n` board: n² cells, and each one scans about 3n others. Here the board is always 9 × 9, so it's really a constant: at most 81 × 24 = 1,944 checks.
- **Space:** O(1). Only loop indices.

## Compared with the best approach

It's accepted, because a 9 × 9 board is tiny, and it needs no extra memory at all. But it does 24 checks per digit where the sets need 3 lookups, and it keeps re-reading the same rows, columns and boxes. The 27 sets remember what each group already holds, so every cell is read once. On a bigger board the gap would grow from a constant to a factor of n.

## Intuition

The final grid depends only on two facts: which rows contain an original zero and which columns do. That is one yes/no per row and one per column. The first column has a slot for every row, and the first row has a slot for every column, so the grid can store those answers itself. Any slot that gets a `0` written into it was going to be cleared anyway.

## Brute force: clear a row and a column per zero

Copy which cells are zero, then for every original zero write `0` across its row and down its column. With `k` zeros that is O(k·(m + n)) work. When half the rows and half the columns cross in zeros, `k ≈ m·n / 4`, and a `2400 × 2400` grid needs billions of writes.

Two boolean arrays `zeroRow[m]` and `zeroCol[n]` fix the time (O(m·n)) but use O(m + n) memory.

## Markers in the first row and column

1. **Record.** Scan every cell. For a `0` at `(r, c)`:
   - set `matrix[0][c] = 0`, meaning "column `c` must be cleared";
   - if `r > 0`, set `matrix[r][0] = 0`, meaning "row `r` must be cleared";
   - if `r == 0`, set `firstRowHasZero = true`.

   `matrix[0][0]` is shared by row 0 and column 0, so it can only mean one of them. Here it means column 0, and row 0 gets the separate flag. Row 0 is scanned first, so the marks written into it later never get mistaken for original zeros.
2. **Inside.** For every `r ≥ 1`, `c ≥ 1`: if `matrix[r][0] == 0` or `matrix[0][c] == 0`, set the cell to `0`.
3. **Column 0.** If `matrix[0][0] == 0`, clear column 0.
4. **Row 0.** If `firstRowHasZero`, clear row 0. This must come last: row 0 holds the column marks that steps 2 and 3 still read.

For `[[1, 2, 0], [0, 4, 5], [6, 7, 8], [9, 1, 2]]` the record step sets `firstRowHasZero` (zero at `(0, 2)`) and writes `0` into `matrix[0][0]` and `matrix[1][0]` (zero at `(1, 0)`). Step 2 clears row 1 and column 2, step 3 clears column 0 and step 4 clears row 0, leaving only `7` and `1`.

## Complexity

- **Time:** O(m·n): two passes over the grid plus one row and one column.
- **Space:** O(1): a single boolean.

## Pitfalls

- **Clearing during the scan** turns new zeros into causes. Record first, clear afterwards.
- **`matrix[0][0]` can't mean two things.** Without the extra flag, a zero anywhere in row 0 would also clear column 0, or the other way round.
- **Clear row 0 last.** If you clear it before the inside pass, every column looks marked and the whole grid becomes 0.
- **Don't start the inside pass at index 0.** Row 0 and column 0 hold marks, not data, until steps 3 and 4.

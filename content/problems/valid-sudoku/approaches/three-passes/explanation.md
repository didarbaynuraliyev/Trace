## How it works

1. **Rows:** for each row, start an empty set and add its digits one by one. `add` returns `false` when the digit is already there. That's a repeat, so return `false`.
2. **Columns:** the same check, column by column, with a fresh set for each column.
3. **Boxes:** the same check for each of the 9 boxes. Cell `k` of box `b` sits at row `(b / 3) * 3 + k / 3`, column `(b % 3) * 3 + k % 3`.
4. If all 27 groups pass, return `true`.

## Complexity

- **Time:** O(n²) on an `n × n` board, the same as the best. But each cell is read three times, once per pass: 243 reads for 9 × 9 instead of 81.
- **Space:** O(n). Only one set of at most 9 digits exists at a time.

## Compared with the best approach

It's accepted and has the same complexity. Each pass checks one rule, which makes it easy to reason about. The cost is in the shape: three loops that repeat the same check, and three reads of every cell. One pass with 27 sets does all three checks while it stands on a cell. This version is still a fine choice when memory matters more than code size, since it keeps one small set instead of 27.

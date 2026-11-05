## How it works

1. Copy every row into `original`. Clearing as you scan would make the new zeros look like original ones and wipe out the whole grid, and since a cell can hold any `int`, there is no spare value to mean "cleared, but not an original zero". The copy keeps the original zeros readable.
2. Scan `original`. For every `0` at `(r, c)`, write `0` across row `r` of `matrix`, then down column `c`, right away.
3. Nothing is remembered about rows or columns that are already cleared, so a row with many zeros is cleared once per zero.

## Complexity

- **Time:** O(k·(m + n)) for `k` original zeros, which is O(m·n·(m + n)) when zeros are common. In the stress grids half the rows and half the columns cross in zeros, so `k ≈ m·n / 4`: on a 2400 × 2400 grid about 1.4·10⁶ zeros write 4,800 cells each, about 7·10⁹ writes.
- **Space:** O(m·n) extra for `original`, up to 6·10⁶ ints.

## Compared with the best approach

It is correct, and the most literal reading of the rule, but it pays for every zero separately: two zeros in the same row clear that row twice, and when zeros are common, most of the writes land on cells that are already 0. It times out on the stress grids. The fix is to notice that the answer only depends on which rows and which columns contain a zero, which the flag arrays record in one pass and the best approach stores in row 0 and column 0 of the matrix. On a tiny grid with one or two zeros, this version is fine and easy to get right.

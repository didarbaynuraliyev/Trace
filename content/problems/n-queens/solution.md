## Intuition

No two queens may share a row, so every valid board has exactly one queen per row. Instead of choosing `n` squares out of `n²`, choose one column per row, top to bottom. A choice is only allowed if the new queen is not attacked by the queens above it, and when some row has no allowed column, the most recent choice was wrong: undo it and try the next column.

Checking "is this square attacked?" must be fast. Columns are easy. For diagonals, notice that along a ↘ diagonal both `row` and `col` grow by one, so `row − col` stays constant; along a ↙ diagonal `row + col` stays constant. Three sets of integers, for used columns, `row − col` values and `row + col` values, answer the question in O(1).

## Brute force

Try every way to put `n` queens on `n²` squares and test each board. For `n = 8` that is C(64, 8) ≈ 4.4 billion boards. Even "one queen per row" without pruning is `nⁿ` = 16.7 million boards for `n = 8`. Checking safety as each queen is placed cuts almost all of them.

## Row-by-row backtracking

1. `place(row)` puts a queen somewhere in `row`.
2. If `row == n`, every row has a queen: turn each `char[]` row into a string and store the board.
3. For each `col` from `0` to `n − 1`:
   - If `col` is in `cols`, `row − col` in `diagonals` or `row + col` in `antiDiagonals`, **skip** the square.
   - Otherwise write `'Q'`, add the three values, call `place(row + 1)`, then write `'.'` back and remove the three values.

On a 4 × 4 board the search places queens at `(0, 0)` and `(1, 2)`, finds that every square of row 2 is attacked, backs up to `(1, 3)`, fails again in row 3, and eventually moves the first queen to column 1, which leads to the first solution `.Q.. / ...Q / Q... / ..Q.`.

## Complexity

- **Time:** O(n!). Row `r` has at most `n − r` columns not already used, so there are at most `n!` placements to try, and the diagonal checks prune far more. Building each solution costs O(n²).
- **Space:** O(n²) for the board; the sets and the recursion use O(n).

## Pitfalls

- **Mixing up the diagonals:** `row − col` identifies ↘ diagonals and `row + col` identifies ↙ ones. `row − col` can be negative, which is fine for a set but needs an offset of `n − 1` if you use a boolean array instead.
- **Undo everything you did:** the queen on the board and all three set entries. Forgetting one blocks squares in later branches.
- **Copy the board when recording,** for example by building new strings, because the same `char[][]` keeps changing.

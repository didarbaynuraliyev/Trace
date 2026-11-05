## How it works

1. Keep one array `row` of length `n`, filled with 1s: that's board row 0.
2. For every next board row, sweep `c` from 1 to `n − 1` and do `row[c] += row[c − 1]`.
3. Before the update `row[c]` still holds the count from the row above; `row[c − 1]` has already been updated to the current row, the count from the left. Their sum is the new cell.
4. `row[0]` never changes: column 0 is always 1. Return `row[n − 1]`.

## Complexity

- **Time:** O(m·n). One addition per cell, up to 700 under these constraints.
- **Space:** O(n) for the single row.

## Compared with the best approach

It answers the follow-up, needs no overflow reasoning (every value is at most the answer), and it's the version to know for variants: with obstacles, set the blocked cells to 0 and the same sweep still works, while the formula breaks. For this exact problem, though, every route is just the same moves in a different order, so the formula gets the answer in min(m, n) − 1 multiply-and-divide steps with O(1) memory.

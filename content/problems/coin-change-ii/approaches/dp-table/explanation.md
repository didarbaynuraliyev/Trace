## How it works

1. `ways[i][a]` is the number of combinations that pay `a` using only the first `i` coin values. Row 0 allows no coins: `ways[0][0] = 1` for the empty combination, and every other amount is 0.
2. Fill the table row by row. Start from the cell above, `ways[i − 1][a]` (no coin of value `coins[i − 1]`), and when `a ≥ coin` add `ways[i][a − coin]` in the same row (at least one such coin).
3. Return `ways[n][amount]`.

For `amount = 6, coins = [1, 3, 4]` the rows are `1 0 0 0 0 0 0`, `1 1 1 1 1 1 1`, `1 1 1 2 2 2 3` and `1 1 1 2 3 3 4`.

## Complexity

- **Time:** O(n·amount). One or two additions per cell.
- **Space:** O(n·amount): (n + 1)·(amount + 1) ints, about 1.5·10⁶ at the limits.

## Compared with the best approach

It's the clearest picture of the recurrence, and the best approach does exactly the same additions in the same order. But row `i` only reads row `i − 1` at the same amount and itself further left, so the best approach overwrites one row of amount + 1 counts instead of keeping all n + 1 rows. Keep the full table when you need the answer for every prefix of the coin list, or want to walk back through it to list the combinations.

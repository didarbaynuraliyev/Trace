## Intuition

Look at the trade from the sell side. If you sell on day `i`, the best buy day is simply the cheapest day before `i`. So you don't need to remember every earlier price, only the minimum so far. Each day either lowers that minimum or is a chance to sell against it.

## Brute force: O(n²)

For every buy day `i`, try every later sell day `j` and keep the largest `prices[j] - prices[i]`. With `n = 3·10⁵` that's about 4.5·10¹⁰ pairs, far too slow.

## One pass: buy at the cheapest day so far

Think of the trade as a window `[buy, sell]` whose right edge walks through the days:

1. Start with `minPrice = prices[0]` and `best = 0`.
2. For each later day, if its price is below `minPrice`, move the buy day there. Any future sale earns more from this lower price, so the old buy day is never useful again.
3. Otherwise, selling today earns `prices[day] - minPrice`. Keep it if it beats `best`.

In `[8, 3, 6, 2, 7, 4, 9]` the buy day moves 8 → 3 → 2. After the move to 2 the profit 3 found earlier is still held in `best`, and selling at 9 later raises it to 7.

## Complexity

- **Time:** O(n). Each day is looked at once.
- **Space:** O(1). Only two numbers are stored.

## Pitfalls

- **Don't pair the global minimum with the global maximum.** In `[3, 10, 1, 5]` the minimum 1 comes after the maximum 10. The answer is 7, not 9.
- **Moving the buy day must not reset `best`.** A good trade found earlier still counts after a new low appears.
- **Return 0, not a negative number,** when prices only fall: not trading is always allowed.

## How it works

1. Keep three arrays of length `n`: `hold[d]` (you own a share at the end of day `d`), `sold[d]` (you sold on day `d`) and `rest[d]` (you own nothing and may buy tomorrow).
2. Day 0: `hold[0] = -prices[0]`, `sold[0] = −∞` (`Integer.MIN_VALUE`, since nothing can be sold yet) and `rest[0] = 0`.
3. Every later day reads only the day before:
   - `hold[d] = max(hold[d − 1], rest[d − 1] − prices[d])`: keep the share, or buy out of `rest`. Never out of `sold`: that is the cooldown.
   - `sold[d] = hold[d − 1] + prices[d]`.
   - `rest[d] = max(rest[d − 1], sold[d − 1])`.
4. Return `max(sold[n − 1], rest[n − 1])`.

## Complexity

- **Time:** O(n). Three constant-time updates per day.
- **Space:** O(n) for the three arrays: 15 000 ints at n = 5000.

## Compared with the best approach

It's the same state machine and the same single pass, and the full table is the clearest way to see it: every column is a day, and the arrows only ever point from one column to the next. That is also why it's wasteful: day `d` reads only day `d − 1`, so the best approach keeps three variables instead of three arrays. Keep the arrays when you need to walk back through the days to list the actual trades.

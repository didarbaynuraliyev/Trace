## Intuition

What you are allowed to do today depends only on how yesterday ended. There are exactly three possibilities:

- **hold**: you own a share.
- **sold**: you sold a share today, so tomorrow is a cooldown.
- **rest**: you own nothing and are free to buy tomorrow.

Every day moves you along one arrow of a small state machine:

```
rest ──buy──▶ hold ──sell──▶ sold ──cooldown──▶ rest
(rest can stay rest, hold can stay hold)
```

There is no arrow from `sold` to `hold`, and that missing arrow *is* the cooldown. So the problem becomes: for every day and every state, what is the best profit that ends the day in that state? And since today's answers only read yesterday's, three numbers are enough to carry them through all the days.

## Three state variables, day by day

Start with day 0: `hold = -prices[0]` (buy now), `sold = −∞` (nothing to sell yet; `Integer.MIN_VALUE` stands in for it) and `rest = 0`. Then, for every later day with price `p`:

1. `newHold = max(hold, rest - p)`: keep holding, or buy today. Buying reads `rest`, never `sold`.
2. `newSold = hold + p`: sell the share you held yesterday.
3. `newRest = max(rest, sold)`: stay idle, or this is the cooldown day after yesterday's sale.
4. Only then assign `hold = newHold`, `sold = newSold`, `rest = newRest`.

The answer is `max(sold, rest)` after the last day: finishing while holding a share only means you paid for something you never sold.

For `prices = [1, 4, 2, 7]`, the sale on day 1 gives `sold = 3`, but `rest` reaches 3 only on day 2, so the cheapest buy that can use it is on day 3 at price 7, which is no good. The best is the `hold = -1` from day 0, sold on day 3 for `-1 + 7 = 6`.

## Complexity

- **Time:** O(n). Three constant-time updates per day.
- **Space:** O(1). Three numbers, plus three temporaries.

## Pitfalls

- **Buying out of `sold`:** the new `hold` must use `rest`. Using `sold` silently drops the cooldown.
- **Update order:** compute every new value from yesterday's values before overwriting any of them. Assigning `hold` first would make `sold` sell a share bought today.
- **`sold` as −∞:** `Integer.MIN_VALUE` is safe here because it is only ever compared, never added to. Starting it at 0 happens to give the right answer too (a 0-profit sale on day 0 is the same as resting), but −∞ states the meaning honestly.
- **Returning `hold`:** the last day's answer is `max(sold, rest)`.

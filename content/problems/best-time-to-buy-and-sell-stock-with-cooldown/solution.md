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

There is no arrow from `sold` to `hold`, and that missing arrow *is* the cooldown. So the problem becomes: for every day and every state, what is the best profit that ends the day in that state?

## Brute force: plain recursion

Walk through the days and try every allowed action:

```java
int best(int[] p, int day, boolean holding) {
    if (day >= p.length) return 0;
    int wait = best(p, day + 1, holding);
    if (holding) return Math.max(wait, p[day] + best(p, day + 2, false));
    return Math.max(wait, -p[day] + best(p, day + 1, true));
}
```

Selling jumps two days ahead to skip the cooldown. Each call branches twice, so the time grows exponentially, roughly like the Fibonacci numbers: about **O(1.6ⁿ)**. Forty days is already slow, and 5000 days never finish.

## Memoization

The answer of `best(day, holding)` doesn't depend on how you got there, and there are only `2n` distinct `(day, holding)` pairs. Cache them and every pair is computed once: **O(n)** time and space.

## Bottom-up state machine

Fill the three states day by day, each from yesterday's values:

1. `hold[d] = max(hold[d - 1], rest[d - 1] - prices[d])`: keep holding, or buy today. Buying reads `rest`, never `sold`.
2. `sold[d] = hold[d - 1] + prices[d]`: sell the share you held yesterday.
3. `rest[d] = max(rest[d - 1], sold[d - 1])`: stay idle, or this is the cooldown day after a sale.

Start with `hold[0] = -prices[0]`, `sold[0] = -∞` (nothing to sell yet) and `rest[0] = 0`. The answer is `max(sold[n - 1], rest[n - 1])`: finishing while holding a share only means you paid for something you never sold.

For `prices = [1, 4, 2, 7]`, the sale on day 1 gives `sold = 3`, but `rest` reaches 3 only on day 2, so the cheapest buy that can use it is on day 3 at price 7, which is no good. The best is `hold = -1` from day 0, sold on day 3 for `-1 + 7 = 6`.

## Space optimization: three variables

Day `d` reads only day `d - 1`. Keep three numbers and update them together:

```java
int newHold = Math.max(hold, rest - price);
int newSold = hold + price;
int newRest = Math.max(rest, sold);
```

Compute all three from the *old* values before assigning, or `sold` will use today's `hold`. That gives **O(1)** space.

## Complexity

- **Time:** O(n). Three constant-time updates per day.
- **Space:** O(n) for the three arrays, or O(1) with three variables.

## Pitfalls

- **Buying out of `sold`:** `hold[d]` must use `rest[d - 1]`. Using `sold[d - 1]` silently drops the cooldown.
- **Update order in the O(1) version:** compute every new value from yesterday's values before overwriting any of them.
- **Starting `sold` at 0 instead of −∞:** it happens to give the right answer here, because a 0-profit sale on day 0 is the same as resting, but −∞ states the meaning honestly and avoids surprises in variants.
- **Returning `hold`:** the last day's answer is `max(sold, rest)`.

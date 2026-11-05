## How it works

1. `best(day, holding)` is the most profit still to make from `day` on. `holding` is 1 if you own a share (already paid for) and 0 if you don't.
2. Past the last day there is nothing left to trade: 0.
3. Waiting is always allowed: `wait = best(day + 1, holding)`.
4. If you hold a share, you may sell it: `prices[day] + best(day + 2, 0)`. Jumping two days skips the cooldown. If you don't, you may buy: `best(day + 1, 1) − prices[day]`.
5. Return the larger option. The answer is `best(0, 0)`.

## Complexity

- **Time:** O(2ⁿ). Every call makes two more and nothing is remembered. The count doesn't depend on the prices: it grows about 1.75× per extra day, 73 calls for 6 days, about 1.5·10¹⁰ for 40 days and about 10¹²²¹ for 5000.
- **Space:** O(n) for the recursion, at most n + 1 calls deep.

## Compared with the best approach

It's the rules of the problem written down as code, which makes it a good first step to say out loud. But `best(day, holding)` only depends on its two arguments, not on how you got there, so the 2n + 3 different questions get answered over and over. The best approach answers each day's three situations once, in a loop, keeping only yesterday's numbers.

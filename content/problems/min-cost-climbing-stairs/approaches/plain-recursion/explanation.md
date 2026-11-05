## How it works

1. `reach(i)` is the least you must pay to be standing on step `i`, where `i = n` is the top. Steps 0 and 1 are free starting points, so `reach(0) = reach(1) = 0`.
2. You arrive on step `i` by leaving step `i − 1` or step `i − 2`, and you pay the fee of the step you leave: `reach(i) = min(reach(i − 1) + cost[i − 1], reach(i − 2) + cost[i − 2])`.
3. The answer is `reach(n)`.

## Complexity

- **Time:** O(2ⁿ). Every call makes two more, and the number of calls grows like the Fibonacci numbers: 3.3·10⁸ for 40 steps, and about 1.4·10²⁰⁹ for 1000.
- **Space:** O(n) for the recursion, at most n calls deep.

## Compared with the best approach

It's the recurrence written down directly, so it's a good way to check the formula. But it never remembers a price: `reach(n − 2)` is priced once from `reach(n)` and again inside `reach(n − 1)`, and the repeats multiply at every level. There are only n + 1 different steps to price, and the best approach prices each of them once.

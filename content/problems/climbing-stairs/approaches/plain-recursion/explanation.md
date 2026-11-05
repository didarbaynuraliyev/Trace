## How it works

1. `ways(i)` is the number of move sequences that end on step `i`. Steps 0 and 1 are the base cases: there is exactly one way to stand on each.
2. The last move onto step `i` is either a 1-step from `i − 1` or a 2-step from `i − 2`. No sequence ends both ways, so `ways(i) = ways(i − 1) + ways(i − 2)`.
3. The answer is `ways(n)`.

## Complexity

- **Time:** O(2ⁿ). Every call makes two more, and the number of calls is `2·ways(n) − 1`, so it grows like the Fibonacci numbers, about 1.6× per step: 2.3·10⁹ calls for `n = 44` and 3.7·10⁹ for `n = 45`.
- **Space:** O(n) for the recursion, at most n calls deep.

## Compared with the best approach

It's the recurrence written down directly, and a good first thing to say out loud. But it never remembers an answer: `ways(n − 2)` is counted once from `ways(n)` and again inside `ways(n − 1)`, `ways(n − 3)` three times, `ways(n − 4)` five times. There are only n + 1 different questions, and the best approach answers each of them once.

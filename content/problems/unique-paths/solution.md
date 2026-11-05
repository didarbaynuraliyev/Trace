## Intuition

Forget the board for a moment and write a route down as its list of moves. On a 3 × 4 board, `R R R D D` goes along the top and then down the right edge; `D R D R R` zigzags. Whatever the route, the robot must end up `m − 1` rows lower and `n − 1` columns further right, and it can only get there with exactly `m − 1` moves down and `n − 1` moves right. So **every route is the same `m + n − 2` moves in some order**.

That turns the board into a counting question. A route is decided by which of the `m + n − 2` move slots hold a `D` (the rest are `R`), and every choice of slots gives a different, valid route. The answer is the binomial coefficient

`C(m + n − 2, m − 1)`

For the 3 × 4 board, that's `C(5, 2) = 10`.

## Combinatorics: C(m + n − 2, m − 1)

Choosing the `D` slots is the same as choosing the `R` slots, so `C(m + n − 2, m − 1) = C(m + n − 2, n − 1)`. Take the smaller one, `k = min(m, n) − 1`, and build it one factor at a time:

1. `moves = m + n − 2`, `k = min(m, n) − 1`, `paths = 1`.
2. For `i = 1..k`: `paths = paths * (moves − k + i) / i`.
3. Return `paths` as an `int`.

After step `i`, `paths` is exactly `C(moves − k + i, i)`, because `C(a, i) = C(a − 1, i − 1) · a / i`. That is always a whole number, so dividing right after multiplying never leaves a remainder. For 3 × 4: `1 · 4 / 1 = 4 = C(4, 1)`, then `4 · 5 / 2 = 10 = C(5, 2)`.

The same answer also comes out of a DP: the routes into `(r, c)` arrive from above or from the left, so `count(r, c) = count(r − 1, c) + count(r, c − 1)`. That takes one addition per cell, O(m·n) time, and it is the version to know when the board has obstacles. Without obstacles, the formula skips the cells altogether.

## Complexity

- **Time:** O(min(m, n)). `k` multiply-and-divide steps, at most 16 under these constraints.
- **Space:** O(1). Three numbers.

## Pitfalls

- **Multiply in a `long`.** The answer fits in an `int`, but `paths * (moves − k + i)` comes before the division and can be up to `k` times larger: about 2.8·10¹⁰ here.
- **Multiply first, then divide.** `paths / i * (moves − k + i)` loses the remainder; the product is what's divisible by `i`.
- **Don't compute factorials.** `(m + n − 2)!` overflows even a `long` once `m + n − 2 > 20`.
- **Use the smaller of `m − 1` and `n − 1`.** Both give the same value, but the larger one means more steps and bigger intermediate products.

## Intuition

Don't try to list sequences. Look at the **last move** instead. A sequence that ends on step `i` finishes with either a 1-step from step `i − 1` or a 2-step from step `i − 2`. These two groups never overlap, and each one is exactly as large as the number of ways to reach its starting step. So

`ways(i) = ways(i − 1) + ways(i − 2)`, with `ways(0) = 1` (stay on the ground) and `ways(1) = 1`.

For `n = 4`: `ways(2) = 1 + 1 = 2`, `ways(3) = 2 + 1 = 3`, `ways(4) = 3 + 2 = 5`.

## Bottom-up with two variables

The recurrence only ever asks about lower steps, so the counts can be filled in from the ground up, like a table `ways[0..n]` with `ways[0] = ways[1] = 1`. But when `ways[i]` is computed, only `ways[i − 1]` and `ways[i − 2]` are read, and anything older is never touched again. So keep two variables instead of the table:

1. Start with `twoBelow = 1` (`ways[0]`) and `oneBelow = 1` (`ways[1]`).
2. For each step from 2 to `n`, `current = oneBelow + twoBelow`.
3. Slide up one step: `twoBelow = oneBelow`, then `oneBelow = current`.
4. After the loop, `oneBelow` is `ways(n)`.

For `n = 4`, `oneBelow` takes the values `2, 3, 5`.

## Complexity

- **Time:** O(n). One addition per step.
- **Space:** O(1). Two integers, whatever `n` is.

## Pitfalls

- **`ways(0) = 1`, not 0.** "Make no moves" is one valid way to be on the ground. With 0 there, every later count comes out wrong.
- **Handle `n = 1`.** The loop runs from 2, so `n = 1` must return the initial `oneBelow = 1` without entering it.
- **Update in the right order.** Shift `twoBelow = oneBelow` before overwriting `oneBelow`, or both variables end up holding the same value.
- **Overflow is not an issue here:** `ways(45) = 1 836 311 903` still fits in an `int`, but `ways(46)` would not.

## How it works

1. Copy `n` into a `long`. If it is negative, replace `x` by `1 / x` and negate the exponent.
2. `power(x, e)`: if `e == 0`, return `1`.
3. Otherwise compute `half = power(x, e / 2)` once.
4. If `e` is even, return `half · half`. If it is odd, `e / 2` rounded down, so return `half · half · x`.

For `x = 3`, `n = 13` the calls go 13 → 6 → 3 → 1 → 0, and the answers come back as 1, 3, 27, 729, 1594323.

## Complexity

- **Time:** O(log n). Each call halves the exponent, so there are at most about 33 calls with one or two multiplications each.
- **Space:** O(log n) for the call stack, up to about 33 frames.

## Compared with the best approach

It does the same squaring, from the top down instead of the bottom up, and it's accepted easily. The only cost is the call stack: about 33 frames, where the iterative loop keeps a single `base` and `result` in O(1) space. Many people find the recursive form easier to derive, so it's a fine interview answer. Just make sure to compute `half` once: calling `power(x, e / 2)` twice turns it back into O(n).

## How it works

1. If the `total` is odd, return false.
2. Keep every reachable sum as one bit of a big number `sums`: bit `k` is 1 when some group of the numbers seen so far adds up to `k`. It starts as `1`, only the empty group with sum 0.
3. For each `x`, `sums = sums.or(sums.shiftLeft(x))`. The shift moves every reachable sum `k` to `k + x` (the groups that take `x`), and the OR keeps the old sums (the groups that leave it out).
4. Return `sums.testBit(total / 2)`. The code writes `java.math.BigInteger` in full because solutions here can't add imports.

## Complexity

- **Time:** O(n · S), the same bound as the boolean row, but with S / 32 machine-word operations per number instead of S separate checks: at the limits about 200 · 2 · 625 = 2.5·10⁵ word operations against 2·10⁶ checks.
- **Space:** O(S) bits for `sums` and the shifted copy, about 2·10⁴ bits each.

## Compared with the best approach

It's the same dynamic programming as the best approach, with the boolean row packed into bits: a tie in big-O, and faster in practice because each word operation handles 32 sums at once. It keeps every sum up to `total` rather than stopping at `target`, and each step builds new `BigInteger` objects. The boolean row stays the Best because it's the idea the trick compresses, it needs no big-number arithmetic, and it turns into a subset counter by storing ints instead of booleans, which bits can't hold (Target Sum needs exactly that). Reach for the bitset when the sums get large and only a yes/no answer is needed.

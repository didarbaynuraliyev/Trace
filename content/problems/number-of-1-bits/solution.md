## Intuition

Write `n` and `n − 1` on top of each other. Subtracting 1 has to borrow from the **lowest 1-bit**: that bit turns into 0, every 0 below it turns into 1, and everything above it is unchanged.

```
n       = 101100   (44)
n − 1   = 101011   (43)
n & n−1 = 101000   (40)
```

AND keeps a bit only where both rows have a 1. Above the lowest 1 the rows are identical, so those bits survive. From the lowest 1 down they are opposites, so they all become 0. The net effect: `n & (n − 1)` is `n` with its lowest 1-bit erased. Repeat until `n` is 0 and count the repetitions.

## Brute force

Look at each of the 32 positions: add `n & 1` to the count and shift `n` right with `>>>`. It always takes 32 steps (or as many as the length of `n`), even for `n = 4096`, which has a single 1-bit. That is still **O(32)**, so it is perfectly acceptable, just not as tight.

## Drop the lowest set bit

1. `count = 0`.
2. While `n != 0`: `n &= n - 1`, then `count++`.
3. Return `count`.

For `n = 44` the loop sees `44 → 40 → 32 → 0`: three passes, three 1-bits.

## Complexity

- **Time:** O(k), where k is the number of 1-bits (at most 31 for the allowed inputs).
- **Space:** O(1).

## Pitfalls

- **Use `n != 0`, not `n > 0`.** For an input with bit 31 set (a negative `int`) the `> 0` test would stop immediately. The `!=` version erases bit 31 like any other bit.
- **In the shifting version, use `>>>`, not `>>`.** Arithmetic shift copies the sign bit, so a negative `n` never reaches 0 and the loop never ends.
- **Mind the parentheses.** Write `(n & 1) == 1`; `==` binds tighter than `&`.
- Java also has `Integer.bitCount(n)`, but in an interview you are expected to know how it can be done by hand.

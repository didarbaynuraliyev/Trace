## Intuition

`i >> 1` is `i` with its last bit chopped off. For `i = 13 = 1101`, the shift gives `110 = 6`. The two numbers share every 1-bit except possibly the one that fell off, and `i & 1` tells you whether that was a 1:

```
13 = 1101  →  13 >> 1 = 110 (6),  13 & 1 = 1
bits[13] = bits[6] + 1 = 2 + 1 = 3
```

Since `i >> 1 < i` for every `i ≥ 1`, filling the table from left to right guarantees that `bits[i >> 1]` is ready when you need it.

## Brute force

For each `i`, count its bits from scratch: shift it right until it becomes 0 (or use `n & (n − 1)`). Each number takes up to about 17 steps for `n = 10⁵`, so the total is **O(n log n)**. It's fast enough here, but it ignores all the work already done.

## DP on the last bit

1. `bits = new int[n + 1]`, so `bits[0] = 0`.
2. For `i = 1 … n`: `bits[i] = bits[i >> 1] + (i & 1)`.
3. Return `bits`.

Another recurrence works too: `bits[i] = bits[i & (i − 1)] + 1`, because `i & (i − 1)` is `i` with its lowest 1-bit erased.

## Complexity

- **Time:** O(n), one lookup and one addition per entry.
- **Space:** O(1) besides the output array.

## Pitfalls

- **The array has `n + 1` entries.** The range `0 … n` includes both ends; allocating `n` slots throws an `ArrayIndexOutOfBoundsException` at `bits[n]`.
- **Parenthesize `(i & 1)`.** In Java `+` binds tighter than `&`, so `bits[i >> 1] + i & 1` means `(bits[i >> 1] + i) & 1`.
- **Don't recount inside the loop.** A `while` loop per number brings back O(n log n). The whole point is that one table lookup replaces it.

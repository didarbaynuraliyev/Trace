## Intuition

Squaring doubles an exponent: `x⁴ · x⁴ = x⁸`. So `x`, `x²`, `x⁴`, `x⁸`, … each cost one multiplication. Every `n` is a sum of distinct powers of two (that is what its binary digits say), so `xⁿ` is the product of the squares that belong to its 1-bits:

```
13 = 1101₂ = 8 + 4 + 1   →   x¹³ = x⁸ · x⁴ · x¹
```

## Brute force: multiply |n| times

`result = 1`, then multiply by `x` (or by `1/x` for negative `n`) `|n|` times. That is O(n): for `n = 2³¹ − 1` it's over two billion dependent multiplications, several seconds of work.

## Fast exponentiation by squaring

1. Put `n` in a `long exponent`. If it is negative, replace `x` by `1 / x` and negate the exponent, since `x⁻ⁿ = (1/x)ⁿ`.
2. `result = 1`, `base = x`. Invariant: at the start of each round, `base = x^(2^k)` for the bit `k` being looked at.
3. While `exponent > 0`:
   - if the lowest bit is 1 (`exponent & 1`), multiply `result` by `base`;
   - square `base`;
   - shift the exponent right: `exponent >>= 1`.

For `x = 3`, `n = 13`: bits from lowest are 1, 0, 1, 1. The bases are 3, 9, 81, 6561. Bits 0, 2 and 3 are set, so `result = 3 · 81 · 6561 = 1594323`.

## Complexity

- **Time:** O(log n): one round per bit, at most 32 rounds.
- **Space:** O(1).

## Pitfalls

- **`n = -2³¹`:** `-n` does not fit in an `int` and stays negative. Negate it as a `long`.
- **Make the exponent positive first.** In Java `-3 / 2 == -1` and `-3 % 2 == -1`, so halving and bit tests on a negative exponent go wrong.
- **Recursion works too:** `pow(x, n) = pow(x², n / 2)` times an extra `x` when `n` is odd. Halving `n` keeps the depth at about 32.
- **The last squaring is wasted** but harmless. Don't add a special case for it.

## How it works

1. Copy `n` into a `long`. If it is negative, replace `x` by `1 / x` and negate the exponent, since `x⁻ⁿ = (1/x)ⁿ`.
2. Start with `result = 1`.
3. Multiply `result` by `x` once for every unit of the exponent.

## Complexity

- **Time:** O(|n|). For `n = 2³¹ − 1` that is over 2·10⁹ multiplications, each one waiting for the one before it.
- **Space:** O(1).

## Compared with the best approach

It is the definition of a power written as a loop, so it's correct and a useful check for small `n`. But every step adds just 1 to the exponent and never reuses a result: after computing `x²` it spends two more multiplications to reach `x⁴`, where squaring would take one. The best approach squares its way through the binary digits of `n`, so it needs at most about 64 multiplications for any `int` exponent.

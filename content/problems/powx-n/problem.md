Compute `xⁿ`: the real number `x` raised to the integer power `n`. Don't call a library power function.

`n` can be negative, in which case `xⁿ = 1 / x⁻ⁿ`, and `x⁰ = 1`. An answer is accepted when it is within `10⁻⁵` of the exact value (measured relative to the value when its size is above 1).

### Constraints

- `-100 < x < 100`
- `-2³¹ ≤ n ≤ 2³¹ - 1`
- `x ≠ 0` or `n > 0`
- `|xⁿ| ≤ 10¹⁰`

### Follow-up

Multiplying `x` by itself `|n|` times needs up to 2·10⁹ multiplications. Can you get away with about 60?

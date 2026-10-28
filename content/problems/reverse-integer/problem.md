You are given a 32-bit signed integer `x`. Return the number you get by writing its decimal digits in **reverse order**, keeping the sign. Zeros that end up in front simply disappear.

If the reversed number does not fit in a 32-bit signed integer, that is, if it lies outside `[-2³¹, 2³¹ − 1]`, return `0` instead.

Assume your environment cannot hold anything wider than 32 bits: don't use `long`, `BigInteger`, or string-to-number parsing that could hide an overflow.

### Constraints

- `-2³¹ ≤ x ≤ 2³¹ − 1`

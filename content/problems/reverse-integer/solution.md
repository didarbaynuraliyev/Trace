## Intuition

Two operations take a number apart from the right: `x % 10` is the last digit and `x / 10` is everything before it. One operation builds a number from the left: `result * 10 + digit` appends `digit` at the end. Pop from `x`, push onto `result`, and the digits come out reversed:

```
x = 4071 → pop 1 → result 1
x = 407  → pop 7 → result 17
x = 40   → pop 0 → result 170
x = 4    → pop 4 → result 1704
```

The catch is overflow. `result * 10` can exceed `2³¹ − 1`, Java silently wraps it, and you can't detect that afterwards without a wider type. So check **before** multiplying.

## Brute force

Turn `x` into a string, reverse it, and parse it back, catching the exception when it doesn't fit. Or accumulate in a `long` and compare at the end. Both are O(log |x|) and fine in practice, but the problem forbids anything wider than 32 bits, and the interviewer wants to see the guard.

## Pop, push and guard

1. `result = 0`.
2. While `x != 0`:
   - `digit = x % 10`, then `x /= 10`.
   - If `result > 214748364`, then `result * 10` is already above `2147483647`: return 0.
   - If `result == 214748364`, then `result * 10 = 2147483640` and only a `digit ≤ 7` fits.
   - Mirror the two checks for negatives with `-214748364` and `digit ≥ -8`.
   - `result = result * 10 + digit`.
3. Return `result`.

`214748364` is `Integer.MAX_VALUE / 10`, so the code can write the guard without magic numbers.

## Complexity

- **Time:** O(log |x|). An `int` has at most 10 decimal digits.
- **Space:** O(1).

## Pitfalls

- **Don't check after multiplying.** Once `result * 10 + digit` has wrapped around, the true value is gone, and tricks like comparing `(newResult - digit) / 10` with `result` are easy to get wrong. The guard before the multiplication is exact.
- **Don't flip the sign with `Math.abs`.** `Math.abs(-2147483648)` is still `-2147483648`, because `2147483648` doesn't fit. Java's `%` and `/` already handle negatives: `-560 % 10 = 0`, `-56 % 10 = -6`.
- **Trailing zeros vanish on their own.** For `x = -560` the first pushed digit is 0, and `0 * 10 + 0` is still 0, so no special case is needed.

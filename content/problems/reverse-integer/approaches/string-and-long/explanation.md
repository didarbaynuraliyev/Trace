## How it works

1. `digits` is `|x|` written in decimal. The cast to `long` comes first, because in `int`, `Math.abs(-2147483648)` is still `-2147483648`.
2. A `StringBuilder` reverses the digits into `reversed`. Zeros that were at the end of `x` are now in front, and `Long.parseLong` ignores them: `"065"` becomes 65.
3. If `x` was negative, `value = -value` puts the sign back.
4. A reversed `int` has at most 10 digits, so it always fits in a 64-bit `long`. Compare `value` with the `int` range: return 0 if it's outside, otherwise cast it to `int`.

## Complexity

- **Time:** O(log |x|): a few passes over at most 10 digits.
- **Space:** O(log |x|): two strings and a `StringBuilder` buffer of up to 10 characters.

## Compared with the best approach

It breaks the problem's rule, so it's shown only for comparison. The statement says to assume nothing wider than 32 bits exists, and this approach works only because a `long` can hold a too-big value like 9999999991 long enough to compare it with 2³¹ − 1. The judge can't see which types the code uses, so it accepts it anyway. Pop, push and guard needs no wider type: it compares `result` with `Integer.MAX_VALUE / 10` before the multiplication that could overflow, and it needs three `int`s instead of two strings. Two close variants break the rule in the same way: running the pop-and-push loop in a `long` and checking the range at the end, and parsing with `Integer.parseInt` and catching the `NumberFormatException`, which hands the overflow check to the library. Outside an interview, the string version is a quick way to cross-check answers in a test.

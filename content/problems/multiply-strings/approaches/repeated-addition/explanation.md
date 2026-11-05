## How it works

1. Start with `total = "0"` and `remaining = num2`.
2. While `remaining` isn't `"0"`, add `num1` to `total` with string addition (`add`, digit by digit from the right with a carry), then take 1 off `remaining` (`decrement`, which turns trailing 0s into 9s).
3. When `remaining` reaches `"0"`, `total` holds `num1 × num2`.

It needs no multiplication at all, only the addition you'd do by hand.

## Complexity

- **Time:** O(10ⁿ · (m + n)). The loop runs once per unit of `num2`, up to 10ⁿ − 1 times, and every addition walks all digits of `total`. `"7" × "123456789"` already needs 1.2·10⁸ additions; a 2000-digit `num2` could need up to 10²⁰⁰⁰.
- **Space:** O(m + n) for `total` and `remaining`, rebuilt as new strings on every pass.

## Compared with the best approach

The work grows with the *value* of `num2`, not with its number of digits, so it is exponential in the input size, and the judge stops it on the hidden test `"7" × "123456789"`. The digit array uses each digit's place value instead: that test takes it 1 × 9 = 9 digit products. Repeated addition only makes sense when one factor is a small count, like "add this 3 times".

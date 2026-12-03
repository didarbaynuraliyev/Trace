## Intuition

Without brackets, an expression is a sum of **terms** separated by `+` and `-`, and each term is a run of numbers joined by `*` and `/`. In `8 + 2 * 5 - 9 / 4` the terms are `8`, `2 * 5` and `9 / 4`. A term is finished only when the next `+` or `-` arrives, because until then a `*` or `/` can still extend it. So, reading from left to right, everything before the current term is settled and can be summed right away, and only the current term needs to stay open.

## One pass: a running total and the term still being built

Keep four values: `total` (the sum of finished terms), `term` (the term being built, with its sign), `number` (the digits read so far) and `pending` (the operator in front of `number`, starting as `+`).

1. A digit extends `number`: `number = number * 10 + digit`.
2. A space is skipped.
3. An operator closes `number`, and `pending` decides what to do with it:
   - `+` or `-`: the old term is finished, so `total += term`, and the new term starts as `number` or `-number`.
   - `*` or `/`: the term absorbs it, `term = term * number` or `term / number`.
   Then the operator becomes the new `pending` and `number` resets to 0.
4. The loop runs one step past the end and treats the end as a `+`, so the last number is applied like any other. The answer is `total + term`.

In `20 - 6 / 4 * 3`, the `-` makes the term start as `-6`. Then `/ 4` gives `-1` and `* 3` gives `-3`, and the answer is `20 + (-3) = 17`. Keeping the sign inside the term works for division too, because Java truncates toward zero on both sides: `-6 / 4 = -1`, the same as `-(6 / 4)`.

## Complexity

- **Time:** O(n). Every character is read once.
- **Space:** O(1). Four variables, no matter how many terms there are.

## Pitfalls

- **Left to right within a level.** `20 - 6 / 4 * 3` is `20 - (6 / 4) * 3 = 17`, not `20 - 6 / 12 = 20`. Applying each `*` and `/` to the term as soon as its right operand is complete gets this right.
- **Apply the last number.** Without the extra step at the end (or a check for the last index), the final number is never used. A trailing space must not hide it either.
- **Multi-digit numbers.** Build them digit by digit, and only act on an operator, not on every non-digit: spaces sit between numbers and operators.
- **Truncate, don't floor.** `Math.floorDiv(-9, 4)` is `-3`, but `-9 / 4` must be `-2` here. Java's plain `/` is right.

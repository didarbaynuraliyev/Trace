You are given `expression`, an arithmetic expression made of non-negative integers, the operators `+`, `-`, `*` and `/`, and spaces. There are no brackets. Evaluate it and return its value.

- `*` and `/` are applied before `+` and `-`.
- Operators of the same level are applied from left to right, so `8 - 3 - 2` is `3` and `12 / 2 * 3` is `18`.
- `/` is integer division that **truncates toward zero**: `7 / 2` is `3`.
- Spaces may appear anywhere between numbers and operators, but never inside a number.

The expression is always valid: it starts and ends with a number, numbers and operators alternate, and no `-` is used as a sign in front of a number. No division by zero happens.

### Constraints

- `1 ≤ expression.length ≤ 2·10⁵`
- `expression` contains only digits, `+`, `-`, `*`, `/` and spaces.
- Every number is between `0` and `2³¹ − 1`, without leading zeros.
- Evaluated from left to right with the rules above, every intermediate value fits in a 32-bit signed `int`: each partial result of a run of `*` and `/`, each running total of the `+` and `-` steps, and the answer.

### Follow-up

Can you do it in one pass with O(1) extra memory?

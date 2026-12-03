## How it works

1. Read the expression once, building `number` from its digits, with `pending` holding the operator in front of it (`+` at the start).
2. When an operator or the end closes a number, `pending` decides:
   - `+` pushes `number` onto `terms`, and `-` pushes `-number`;
   - `*` and `/` pop the newest term, combine it with `number`, and push the result back.
3. At the end, every value on the stack is a finished term. Add them all up.

For `8 + 2 * 5 - 9 / 4` the stack ends as `8, 10, -2`, and the sum is `16`.

## Complexity

- **Time:** O(n). Each term is pushed once and popped at most once per `*` or `/`.
- **Space:** O(n). The stack holds every term until the end: about 7·10⁴ of them for a 2·10⁵-character sum of two-digit numbers.

## Compared with the best approach

It does the same work in the same order. The difference is that only the newest term is ever popped, so every older term is final the moment it is pushed and could have been added to a running total right away. The one-pass version does exactly that and keeps O(1) memory. The stack is still the classic answer, and it becomes the right tool once brackets are allowed, because then a whole saved state has to wait for a `)`.

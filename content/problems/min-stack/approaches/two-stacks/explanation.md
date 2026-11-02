## How it works

Keep a main `stack` of all values and a second stack `mins` of non-increasing minima:

1. `push(val)` always pushes `val` onto `stack`, and also pushes `val` onto `mins` when `mins.isEmpty() || val <= mins.peek()`.
2. `pop()` pops `val` from `stack`; if `val == mins.peek()`, it pops `mins` too.
3. `top()` reads `stack.peek()` and `getMin()` reads `mins.peek()`.

## Complexity

- **Time:** O(1) for every operation.
- **Space:** O(n) worst case (when values arrive in non-increasing order, `mins` grows to `n` elements as well), though smaller on average when new minima are rare.

## Compared with the best approach

Both approaches achieve O(1) per operation and O(n) worst-case space, and `mins` saves entries when values mostly rise. A single stack of `(val, min)` pairs wins on simplicity and safety: one stack can never drift out of sync, whereas two stacks have two classic Java traps—writing `<` instead of `<=` on duplicate minima, and writing `stack.pop() == mins.peek()` between boxed `Integer` objects (which fails outside `-128..127` unless unboxed to `int`).

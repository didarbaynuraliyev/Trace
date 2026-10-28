Build a stack that, besides the usual operations, can report the smallest value it currently holds, and does every operation in constant time.

Implement the `MinStack` class:

- `MinStack()` creates an empty stack.
- `void push(int val)` puts `val` on top.
- `void pop()` removes the top element.
- `int top()` returns the top element without removing it.
- `int getMin()` returns the smallest element in the stack.

`pop`, `top` and `getMin` are only called on a non-empty stack.

### Constraints

- `-2³¹ ≤ val ≤ 2³¹ - 1`
- At most `3·10⁵` calls in total.
- Every operation must run in O(1).

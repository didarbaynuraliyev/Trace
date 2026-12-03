## How it works

1. Scan `text`. Push the index of every `(` onto `openPositions`. A `)` pops the newest open position; if the stack is empty, it sets `removed[i]`.
2. Every position still on the stack after the scan belongs to a `(` that is never closed, so it is flagged too.
3. Build the result from the characters that are not flagged.

For `x)(y))(` the `)` at index 1 and the `)` at index 5 find the stack empty, and the `(` at index 6 is left on it. The result is `x(y)`.

## Complexity

- **Time:** O(n). Each index is pushed and popped at most once.
- **Space:** O(n). The `removed` array holds n flags, and the stack can hold every `(`: 2·10⁵ positions for a text made only of `(`.

## Compared with the best approach

It runs in the same O(n) time and is the most familiar way to pair brackets. But it stores positions to learn something that only needs a count: how many `(` stay open. It removes the `(` that the stack leaves unpaired, which can differ from the best approach's choice; both results are accepted. It is the right tool when you also need the pairs themselves, for example to report which `(` each `)` closes.

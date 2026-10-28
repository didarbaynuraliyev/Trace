## Intuition

Read `{[]()}` from left to right. When `]` arrives, the only bracket it may close is `[`, the **most recently opened** one that is still open. The `{` opened earlier has to wait until everything opened after it is closed. "Most recent first" is exactly what a stack gives you: push openers, and every closer checks the top.

## Brute force: O(n²)

Delete every adjacent pair `()`, `[]` or `{}` and repeat until nothing changes. The string is balanced if it ends up empty. It's correct, but on deeply nested input like `((((…))))` each pass only removes the innermost pair, so it needs about n/2 passes over a string of length up to n.

## Stack of open brackets

Scan the string once:

1. **Opening bracket:** push it. It waits for its partner.
2. **Closing bracket:** the stack must not be empty, and its top must be the opener of the same kind. Pop it. Otherwise return `false` immediately.
3. **End of string:** anything left on the stack was never closed, so return `stack.isEmpty()`.

In `{(})`, the `}` meets `(` on top of the stack. The `(` was opened after the `{` but hasn't closed yet, so the groups cross and the answer is `false`.

A map from each closer to its opener keeps the check to one line instead of three separate cases.

## Complexity

- **Time:** O(n). Each character is pushed and popped at most once.
- **Space:** O(n) for the stack in the worst case, for example `(((((`.

## Pitfalls

- **Counting isn't enough.** `([)]` and `)(` have balanced counts but are invalid. Order matters, not just totals.
- **Check for an empty stack before popping.** A string that starts with a closer, like `]`, would otherwise throw.
- **Don't forget the final check.** `[[]` never fails during the scan, but one `[` is still waiting at the end.
- **Compare characters, not boxed references.** With `Deque<Character>`, use `equals` (or unbox to `char`) rather than `!=` between two `Character` objects.

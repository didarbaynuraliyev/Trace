## Intuition

Build the string one character at a time and only ever add a character that keeps it **fixable**. Two counts tell you what is legal:

- `(` is fine as long as fewer than `n` openers have been used.
- `)` is fine only if it has something to close, that is `close < open`.

A prefix that obeys both rules can always be completed, and a full-length string that obeys them is balanced. So every branch of the search ends in a valid answer and nothing is generated twice.

## Brute force: O(2²ⁿ · n)

Generate all `2²ⁿ` strings of length `2n` and check each one with a counter. For `n = 8` that is 65 536 strings, only 1 430 of which are balanced. It works for these limits, but almost all of the effort goes into strings that were broken from the very first `)`.

## Backtracking on counts

A recursive `build(current, open, close)` explores the choices:

1. If `current` has `2n` characters, it is a complete balanced string: add it.
2. If `open < n`, append `(`, recurse, then delete it again.
3. If `close < open`, append `)`, recurse, then delete it again.

For `n = 2`: from `(` you may add `(` (giving `((`, then `(()`, then `(())`) or `)` (giving `()`, then `()(`, then `()()`). At `()` the `)` branch is refused, because both brackets are already matched.

The call stack holds one frame per character, so it never gets deeper than `2n`.

## Complexity

- **Time:** O(4ⁿ / √n). The number of answers is the n-th Catalan number, which grows like 4ⁿ / (n√n), and each answer costs O(n) to build and copy.
- **Space:** O(n) for the recursion and the shared `StringBuilder`, not counting the output.

## Pitfalls

- **Undo after the recursive call.** With a shared `StringBuilder`, forgetting `deleteCharAt` leaves stray characters in every later string. (Passing `current + "("` as a new `String` avoids this at the cost of a copy per call.)
- **The closer rule is `close < open`, not `close < n`.** Using `n` would allow `())(`, which closes a bracket that was never opened.
- **Copy the builder when you record an answer.** Store `current.toString()`, not the builder itself, or every entry will change as the search continues.

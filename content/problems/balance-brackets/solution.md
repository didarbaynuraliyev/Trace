## Intuition

Read the text from left to right with a counter of open brackets. Two kinds of brackets are hopeless:

- a `)` that arrives while the counter is 0 has nothing to close, and no deletion can change that;
- every `(` still counted at the end is never closed.

Pairing each `)` with an open `(` as soon as it arrives forms as many pairs as possible, so deleting exactly these leftovers is the minimum. The only real question is *which* `(` to delete when some are never closed. For `((x)(y` two of the three must go, and the answer is: the **last** ones. So the counting pass doesn't need positions at all, just the number of surplus `(`.

## Count, then rebuild

1. **Count.** Walk the text with `openers` and `unclosed`. A `(` adds 1 to both. A `)` subtracts 1 from `unclosed` only when `unclosed > 0`; otherwise it's stray and changes nothing. At the end, `openersToKeep = openers - unclosed`.
2. **Rebuild.** Walk again with a fresh counter `open`. A `(` is kept while `openersToKeep > 0`, which then drops by one. A `)` is kept only when `open > 0`. Letters are always kept.

For `x)(y))(`, the count finds two `(` and one of them unclosed, so `openersToKeep = 1`. The rebuild skips the `)` at index 1 (nothing open), keeps `(y)`, skips the second `)` (nothing open again), and skips the last `(` (no openers left to keep). The result is `x(y)`.

**Why dropping the last `(` is safe.** Once stray `)` are ignored, every prefix has at least as many `(` as `)`. Drop the last `unclosed` openers. A prefix that ends before the first dropped `(` is unchanged. A prefix that ends after it is followed only by `)` and letters, since every later `(` was dropped too. The whole result ends at balance 0, so such a prefix has exactly as many open `(` as there are `)` still to come, which is never negative. The same argument shows that the rebuild skips exactly the stray `)` from the first pass and no others.

## Complexity

- **Time:** O(n). Two passes over the text.
- **Space:** O(1) extra: a few `int` counters. The `StringBuilder` holds only the answer.

## Pitfalls

- **Drop the last surplus `(`, not the first.** For `()(`, dropping the first `(` leaves `)(`, which is not balanced.
- **A stray `)` must not push the counter below 0.** In `)(`, letting `)` make it -1 would let the `(` bring it back to 0, and nothing would be deleted.
- **Check both bracket kinds explicitly.** A plain `else` after the `(` case would treat letters as `)`.
- **Several answers are valid.** Removing the unclosed `(` that a stack finds gives `a(b)c` for `(a(b)c` where this approach gives `(ab)c`. Both delete one bracket, and both are accepted.

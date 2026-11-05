## How it works

1. `canBalance(i, open)` asks whether `s[i..]` can close the `open` brackets that are still waiting, along with everything it opens itself.
2. If `open < 0`, a `')'` had nothing to close: return false. At the end of the string, return `open == 0`.
3. `'('` and `')'` have one reading each: recurse with `open + 1` or `open - 1`.
4. A `'*'` tries its three readings in turn, `'('`, nothing and `')'`, and `||` stops at the first one that works. The answer is `canBalance(0, 0)`.

## Complexity

- **Time:** O(3ᵏ) for `k` stars. Each star splits the search three ways, and nothing remembers that a pair `(i, open)` already failed, so it is searched again from every path that reaches it. 98 stars followed by `"(("` can never be balanced, and proving that takes about 2.0·10⁴⁶ calls.
- **Space:** O(n) for the recursion, one call per character.

## Compared with the best approach

When a balancing reading exists, trying `'('` first often finds it quickly, so the examples finish in a handful of calls. The cost shows when the answer is false: every reading has to fail first. Yet there are only about n²/2 different questions `(i, open)`, so remembering them (a memo, or the DP table) brings the work down to O(n²). The best approach goes further and answers the question for every possible `open` at once, with the range `[lo, hi]`.

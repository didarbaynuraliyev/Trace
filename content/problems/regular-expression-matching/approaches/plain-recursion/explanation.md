## How it works

1. `matches(i, j)` asks whether `s` from index `i` on matches `p` from index `j` on. When the pattern is used up, the answer is whether `s` is used up too.
2. `first` says whether `s[i]` exists and fits `p[j]`: an equal letter or a `.`.
3. If `p[j + 1]` is `*`, the piece `p[j]*` is a choice: zero copies, `matches(i, j + 2)`, or, if `first`, one more copy that stays on the star, `matches(i + 1, j)`.
4. Otherwise `first` must hold, and both move on: `matches(i + 1, j + 1)`.
5. The answer is `matches(0, 0)`.

## Complexity

- **Time:** O(2^(m+n)). Every star branches two ways and nothing is remembered. 1000 `a`s against `"a*"` thirty times and a final `b` tries every way to share the `a`s among the 30 stars before the `b` fails: about 1.2·10⁵⁸ calls. The small hidden test `"aaaaaaaaab"` against `"a*a*a*a*c"` already makes 1715 calls for 110 pairs.
- **Space:** O(m + n) for the recursion depth.

## Compared with the best approach

It's how most people first write a matcher, and it's correct. But different ways of sharing letters among the stars lead to the same `(i, j)` pair, and every arrival redoes its whole subtree. There are only (m + 1) · (n + 1) pairs, and the best approach answers each one once. Backtracking is still fine for short patterns with few stars.

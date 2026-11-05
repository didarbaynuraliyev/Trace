## How it works

1. Same recursion: `count(i, j) = count(i + 1, j)`, plus `count(i + 1, j + 1)` when `s[i] == t[j]`. Spelling all of `t` gives 1, running out of `s` first gives 0.
2. `memo` has one slot per pair with `i < m` and `j < n`, all −1 at first. A pair reached from `count(0, 0)` never counts more ways than the final answer, so it fits in an `int` and is never −1.
3. Before solving a pair, check its slot. After solving it, store the count.

## Complexity

- **Time:** O(m · n). Each pair is solved once with O(1) work.
- **Space:** O(m · n) for the memo, about 10⁶ ints at the limits, plus the call stack. The first call skips letter after letter until `s` runs out, so the calls always go m + 1 deep, 1001 for a 1000-letter `s`.

## Compared with the best approach

It's accepted, and it's the natural fix for the repeated pairs. But it keeps the whole memo and a call stack as deep as `s` is long. The best approach fills the same counts bottom-up over prefixes, and because each row only reads the row before it, one array of n + 1 numbers, updated from right to left, is enough.

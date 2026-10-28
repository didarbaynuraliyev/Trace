You are given three strings `s1`, `s2` and `s3`. Return `true` if `s3` is an **interleaving** of `s1` and `s2`, and `false` otherwise.

`s3` is an interleaving when it can be built by merging `s1` and `s2` the way you riffle two decks of cards together: every letter of `s1` and every letter of `s2` is used exactly once, the letters of `s1` keep their relative order, and the letters of `s2` keep theirs. How the two strings alternate is up to you. For example, `"xaby"` is an interleaving of `"ab"` and `"xy"`, but `"baxy"` is not, because it puts `b` before `a`.

### Constraints

- `0 ≤ s1.length, s2.length ≤ 100`
- `0 ≤ s3.length ≤ 200`
- All three strings contain only lowercase English letters.

### Follow-up

Can you solve it using only `O(s2.length)` extra memory?

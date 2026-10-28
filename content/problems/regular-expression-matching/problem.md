You are given a string `s` and a pattern `p`. Return `true` if the pattern matches **all** of `s`, not just a part of it.

A pattern is made of these pieces:

- a letter matches exactly that letter,
- `.` matches any single letter,
- `x*`, a letter or `.` followed by a star, matches zero or more copies of `x` in a row. So `a*` matches `""`, `"a"`, `"aa"`, …, and `.*` matches any string.

Every `*` in `p` comes right after a letter or a `.`, so the pattern is always valid.

### Constraints

- `0 ≤ s.length ≤ 1000`
- `1 ≤ p.length ≤ 1000`
- `s` contains only lowercase English letters.
- `p` contains only lowercase English letters, `.` and `*`, and never starts with `*` or has two `*` in a row.

The lengths are larger than in the original problem, so that plain backtracking is too slow.

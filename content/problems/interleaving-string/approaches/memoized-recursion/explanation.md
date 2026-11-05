## How it works

1. Same recursion: `can(i, j)` takes the next letter `s3[i + j]` from `s1` if it matches and that works out, otherwise from `s2`. When both strings are used up, it returns `true`.
2. Keep `memo`, a `Boolean[m + 1][n + 1]` full of `null`, which means "not solved yet".
3. Before working out `can(i, j)`, check `memo[i][j]`. If it's set, return it. Otherwise compute `ok`, store it and return it.

Only `false` answers are ever looked up again: a `true` travels straight back to the top and ends the search.

## Complexity

- **Time:** O(m·n). Each pair is worked out once with two O(1) checks; every repeat is a lookup.
- **Space:** O(m·n) for the memo, plus up to m + n + 1 nested calls, 201 at the limits.

## Compared with the best approach

It's accepted, and it's the natural fix once you see the repeated pairs. It also visits only the pairs it can actually reach, so it may stop long before touching every cell. But it reserves the whole (m + 1) × (n + 1) memo, as `Boolean` objects rather than plain booleans, and pays a function call per pair. The best approach fills the same answers row by row, and since each row reads only the row above it, a single row of min(m, n) + 1 booleans is enough.

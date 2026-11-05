## How it works

1. Same backtracking from the front: a starred piece tries zero copies, `matches(i, j + 2)`, then one more copy, `matches(i + 1, j)`; any other piece needs `first` and moves both on.
2. Keep `memo`, a `Boolean[m + 1][n + 1]` full of `null`, which means "not solved yet".
3. Before working out `matches(i, j)`, check `memo[i][j]`. If it's set, return it. Otherwise compute `result`, store it and return it.

## Complexity

- **Time:** O(m · n). Each pair is worked out once in O(1); every repeat is a lookup. `"aaaaaaaaab"` against `"a*a*a*a*c"` drops from 1715 calls to 77.
- **Space:** O(m · n) for the memo, plus up to m + n + 1 nested calls, about 2000 at the limits.

## Compared with the best approach

It's accepted, and it's the most direct fix for backtracking. It also visits only the pairs it can reach, which can be far fewer than the whole table. But it reserves about 10⁶ `Boolean` references at the limits and nests about 2000 calls deep. The best approach fills the answers bottom-up over prefixes and keeps a single row of n + 1 booleans.

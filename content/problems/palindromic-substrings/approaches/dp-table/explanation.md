## How it works

1. `pal[i][j]` says whether `s[i..j]` is a palindrome. It is one exactly when `s[i] == s[j]` and the inside is one: `j − i < 2` (nothing or one letter inside) or `pal[i + 1][j − 1]`.
2. `pal[i + 1][j − 1]` is in the row below, so fill rows from `i = n − 1` up to `0`, and each row from `j = i` to the right.
3. Every cell that becomes `true` adds 1 to `count`. Return `count`.

The same table can be filled top-down: a recursion `isPal(i, j) = s[i] == s[j] && isPal(i + 1, j − 1)` with a memo decides each pair once too, but adds a call per cell.

## Complexity

- **Time:** O(n²). n·(n + 1)/2 cells, each one comparison and at most one lookup.
- **Space:** O(n²). An `n × n` boolean table: 10⁸ booleans, about 100 MB, at `n = 10⁴`.

## Compared with the best approach

It fixes brute force's repeated work and makes the nesting easy to see: each ✓ is one palindrome. But every cell reads just one other cell, the next one in towards its own middle, so the table only stores chains that can be walked directly. Expanding around centers walks each chain from its middle with two indices and no table, and it stops at the first mismatch, while the table fills all n·(n + 1)/2 cells even when almost nothing is a palindrome.

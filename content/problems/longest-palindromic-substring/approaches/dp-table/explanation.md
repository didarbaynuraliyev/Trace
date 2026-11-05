## How it works

1. `pal[i][j]` says whether `s[i..j]` is a palindrome. It is one exactly when `s[i] == s[j]` and the inside is one: `j − i < 2` (nothing or one letter inside) or `pal[i + 1][j − 1]`.
2. `pal[i + 1][j − 1]` is in the row below, so fill rows from `i = n − 1` up to `0`, and each row from `j = i` to the right.
3. Every time a cell becomes `true` and its length `j − i + 1` beats `bestLength`, remember `bestStart = i`. Return `s.substring(bestStart, bestStart + bestLength)`.

The same table can be filled top-down: a recursion `isPal(i, j) = s[i] == s[j] && isPal(i + 1, j − 1)` with a memo decides each pair once too, but adds a call per cell.

## Complexity

- **Time:** O(n²). About n²/2 cells, each one comparison and at most one lookup.
- **Space:** O(n²). An `n × n` boolean table: 10⁸ booleans, about 100 MB, at `n = 10⁴`.

## Compared with the best approach

It makes the nesting explicit and fixes brute force's repeated work, so it's a good way to see why O(n²) is possible. But each cell only ever reads one cell, the next one in towards its own middle, so the table stores chains that can be walked directly. Expanding around centers walks each chain from its middle with two indices, needs no table, and stops at the first mismatch, while the table fills all n²/2 cells even when no palindrome is longer than one letter.

## How it works

1. `ways[i][j]` is the number of ways the first `i` letters of `s` spell the first `j` letters of `t`. Column 0 is all 1 (the empty prefix of `t` is spelled by picking nothing), and the rest of row 0 is 0.
2. Fill the table row by row: `ways[i][j] = ways[i − 1][j]` (skip `s[i − 1]`), plus `ways[i − 1][j − 1]` when `s[i − 1] == t[j − 1]` (use it as the last letter).
3. Return `ways[m][n]`.

With `"banana"` and `"ban"`, the second `a` gives `ways[4][2] = ways[3][2] + ways[3][1] = 1 + 1 = 2`, and the last cell is 3.

## Complexity

- **Time:** O(m · n). Each cell is filled once in O(1).
- **Space:** O(m · n): (m + 1)·(n + 1) ints, about 10⁶ at the limits.

## Compared with the best approach

It's the clearest picture of "skip it or use it", and the best approach does the same additions. But row `i` only reads row `i − 1`, so the best approach keeps one array of n + 1 counts and updates it from right to left, which keeps `ways[j − 1]` at the previous row's value until `ways[j]` has read it. Keep the full table when you need to list the actual choices of positions by walking back from the last cell.

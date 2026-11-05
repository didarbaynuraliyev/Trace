## How it works

1. Same recursion: an empty prefix is answered directly (`j` inserts or `i` deletes), equal last letters return `solve(i − 1, j − 1)`, and different ones take 1 plus the cheapest of replace, delete and insert.
2. Keep a `memo` of (m + 1) × (n + 1) ints filled with `-1`, which means "not solved yet". No answer is negative, so `-1` is safe.
3. Before solving `solve(i, j)`, check `memo[i][j]`. If it's set, return it. Otherwise solve it, store it and return it.

## Complexity

- **Time:** O(m · n). Each pair is solved once with O(1) work; every repeat is a lookup. `"cart"` → `"chat"` drops from 48 calls to 22.
- **Space:** O(m · n) for the memo, 501 × 501 at the limits, plus up to m + n nested calls.

## Compared with the best approach

It's accepted, and it's the natural fix once you see the repeated pairs. But it keeps the whole memo, about 2.5·10⁵ ints at the limits, and makes a function call per pair, nested up to 1000 deep. Each answer depends only on the row above and the cell to its left, so the best approach fills the same values in a loop and keeps a single row over the shorter word.

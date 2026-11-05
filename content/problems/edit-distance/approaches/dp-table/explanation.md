## How it works

1. Make `dist` with `m + 1` rows and `n + 1` columns. Set `dist[i][0] = i` (delete everything) and `dist[0][j] = j` (insert everything).
2. Fill it row by row. Equal letters copy the diagonal `dist[i − 1][j − 1]`. Different letters take 1 plus the cheapest of the diagonal (replace), the cell above (delete) and the cell to the left (insert).
3. Return `dist[m][n]`.

## Complexity

- **Time:** O(m · n). Every cell is filled once from three neighbours.
- **Space:** O(m · n): 501 × 501, about 2.5·10⁵ ints, at the limits.

## Compared with the best approach

It's the clearest version, and the one to draw on a whiteboard first. The rolling row does exactly the same work, but notices that each row reads only the row above it, so it keeps min(m, n) + 1 numbers and a saved diagonal instead of the whole table. The full table is still the right choice when you need the edits themselves and not just how many: walking back from `dist[m][n]` spells out one cheapest plan, as the end of its animation shows.

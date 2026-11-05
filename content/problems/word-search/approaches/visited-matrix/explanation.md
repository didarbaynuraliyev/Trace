## How it works

1. Allocate `visited`, an `m × n` boolean matrix that starts all `false`, and call `search(r, c, 0)` from every cell.
2. `search` returns `true` once `index == word.length()`, and `false` if `(r, c)` is off the board, if `visited[r][c]` is already `true`, or if the cell's letter differs from `word.charAt(index)`.
3. Otherwise it sets `visited[r][c] = true`, tries down, up, right and left with `index + 1`, sets `visited[r][c]` back to `false`, and returns whether a neighbour succeeded.

## Complexity

- **Time:** O(m · n · 3^L). It explores exactly the same paths as the best approach, in the same order.
- **Space:** O(m · n) for the `visited` matrix, plus O(L) for the recursion.

## Compared with the best approach

The search is identical, so it is just as fast. The only difference is where the path is remembered: here in a second `m × n` matrix, in the best approach by writing `#` into the board itself, which needs no memory beyond the recursion. On a board of at most 6 × 6 the matrix is only 36 booleans, so the cost is small. This version is the right choice when the board must not be modified, even temporarily, for example when it is shared with other code or read by several searches at once.

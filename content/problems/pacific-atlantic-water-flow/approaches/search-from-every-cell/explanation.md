## How it works

1. For every cell `(r, c)`, call `reachesBoth(heights, r, c)` and add the cell to `both` if it returns `true`.
2. `reachesBoth` runs a breadth-first search that follows the rain: from a cell it steps to every neighbour with `heights[nr][nc] <= heights[r][c]` that isn't in its own `seen` grid yet.
3. Each cell taken from the queue sets `pacific` if it is in the top row or left column, and `atlantic` if it is in the bottom row or right column.
4. As soon as both flags are set, the search returns `true`. If the queue runs dry first, it returns `false`.

## Complexity

- **Time:** O((m·n)²). There are m·n searches, and each can visit the whole grid. On the 300 × 300 stress test whose height is `r + c`, the rain from an interior cell can reach every cell above and to the left of it but never the bottom or right edge, so each search sweeps that whole rectangle before giving up. That's about 2·10⁹ cell visits.
- **Space:** O(m·n) for one search's `seen` grid and queue.

## Compared with the best approach

It answers the question the way it's asked, cell by cell, and is easy to get right. But neighbouring cells share almost all of their downhill paths, and every search walks them again: the red cells in the animation are that repeated work. Reversing the flow fixes it: two searches that climb uphill from the coasts visit each cell at most once per ocean, O(m·n) in total. Searching from a cell is still the right tool if you only need the answer for one or two cells.

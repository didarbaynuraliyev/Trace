## Intuition

Asking "where can water from this cell go?" for every cell is expensive, because many searches cover the same ground. Ask the reverse instead: "which cells can send water to the Pacific?" Water flows from a cell to a neighbour that is not higher. So if we start at the ocean and only step to neighbours that are **at least as high**, every cell we reach has a downhill path back to that ocean. Do this once per ocean and keep the cells both searches reached.

## Brute force: a flood from every cell

From each cell, run a search that follows the water downhill (to neighbours that are `<=`) and check whether it touches a Pacific edge and an Atlantic edge. One search can visit O(m·n) cells, and there are m·n of them, so this is **O((m·n)²)**. On a 300 × 300 slope that rises towards the bottom right, every interior cell's search covers a whole rectangle of cells without ever finding the Atlantic. That's about 2·10⁹ steps.

## Reverse BFS from both coasts

1. Create `pacific` and `atlantic` boolean grids and a queue for each.
2. Mark and queue the left column and top row for the Pacific, and the right column and bottom row for the Atlantic.
3. For each ocean, run a BFS. From cell `(r, c)`, move to every neighbour inside the grid with `heights[nr][nc] >= heights[r][c]` that isn't marked yet. Mark it and queue it.
4. Collect every `[r, c]` with `pacific[r][c] && atlantic[r][c]`.

In the first example the Pacific search starts at `(1,0)` with height 2 and climbs to `(1,1)` with height 5, because rain on `(1,1)` can run down to `(1,0)` and out to sea. `(0,0)` has height 1 and is surrounded by higher ground. The Pacific reaches it directly, but the Atlantic search would have to step down into it, which it never does. So it is not part of the answer.

## Complexity

- **Time:** O(m·n). Each search marks every cell at most once and checks four neighbours.
- **Space:** O(m·n) for the two boolean grids and the queues.

## Pitfalls

- **The comparison flips.** Water flows to cells that are `<=`, so the reverse search climbs to cells that are `>=`. Using `>` misses flat plateaus, as in the rim of the second example.
- **Corners belong to both oceans.** The top-right and bottom-left cells are seeds for both searches.
- **Mark when you queue.** Otherwise a plateau can push the same cell many times.
- **Single row or column:** every cell touches both oceans, so the answer is the whole grid.

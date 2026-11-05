## How it works

1. Scan the board with a separate `seen` matrix. An `'O'` that isn't `seen` yet starts a new region.
2. BFS from it. Every cell taken off the queue goes into the `region` list, and if it lies on the outer edge, `touchesEdge = true`. Unseen `'O'` neighbours are marked `seen` and queued.
3. Keep going after `touchesEdge` becomes `true`. Every cell of the region has to end up in `seen`, or the scan would start another search from inside it.
4. When the queue is empty, the region is complete. If `touchesEdge` is still `false`, turn every cell in `region` into `'X'`. Flipping right away is safe, because the region is finished and no other region can reach it.

## Complexity

- **Time:** O(m·n). Each cell is scanned once, and each `'O'` is queued once with four neighbour checks.
- **Space:** O(m·n) for the `seen` matrix, plus the queue and the `region` list, which can each hold a whole region.

## Compared with the best approach

It's accepted, with the same O(m·n) time, and it answers the statement's question directly: is this region fenced in? The cost is in the bookkeeping. It needs an m × n `seen` matrix and a list of each region's cells, and it explores every region, safe ones included. The border flood only explores O's connected to the edge, marks them with a temporary `'S'` in the board itself, and lets one final sweep flip everything else, with no visited matrix and no region list.

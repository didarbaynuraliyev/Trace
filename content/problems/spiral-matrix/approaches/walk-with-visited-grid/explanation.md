## How it works

1. Keep the four headings as two tables, `dr = {0, 1, 0, -1}` and `dc = {1, 0, -1, 0}` (right, down, left, up), and a `boolean[][] visited` of the same size as the grid.
2. Start at `(0, 0)` with `dir = 0` (right). Repeat exactly `rows * cols` times:
   - add `matrix[r][c]` to `order` and set `visited[r][c] = true`;
   - look one step ahead to `(nr, nc)`. If it is off the grid or already visited, turn clockwise with `dir = (dir + 1) % 4` and look again;
   - step to `(nr, nc)`.
3. One turn is always enough: the unvisited cells always form a rectangle, so until the last cell the cell after a turn is free. After the last cell the loop simply stops.

## Complexity

- **Time:** O(m·n): one step and at most two look-aheads per cell.
- **Space:** O(m·n) extra for `visited`, 100 booleans at 10 × 10, besides the output.

## Compared with the best approach

It is just as fast and it is accepted, and many people find "walk until you hit something, then turn right" the most natural way to think about a spiral. The cost is the `visited` grid: its only job is to say where the already-walked part begins, and the four boundaries `top`, `bottom`, `left` and `right` say exactly that with four integers. The simulation is still worth knowing, because it carries over to walks that don't follow a rectangle, such as spirals that start in the middle or grids with blocked cells.

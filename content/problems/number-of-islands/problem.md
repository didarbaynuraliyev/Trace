You are given a map `grid` with `m` rows and `n` columns. Every cell is either `'1'` (land) or `'0'` (water).

Land cells that share an edge (up, down, left or right) belong to the same island. Cells that only touch at a corner are **not** connected. Everything outside the grid is water.

Return how many islands the map contains.

### Constraints

- `1 ≤ m, n ≤ 1000`
- `grid[r][c]` is `'0'` or `'1'`.

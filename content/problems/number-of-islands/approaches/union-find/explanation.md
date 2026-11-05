## How it works

1. Number cell `(r, c)` as `id = r * cols + c`. `parent[id]` points toward the root of the cell's island, and a root points to itself.
2. Scan row by row. A land cell starts as an island of its own: `parent[id] = id` and `islands++`.
3. If the cell above is land, `union` the two. Then do the same with the cell to the left. The cells below and to the right make their own unions when the scan reaches them, so checking two directions covers every shared edge.
4. `union` finds both roots. Different roots mean two islands touch here: hang the tree with the lower `rank` under the other one and do `islands--`. The same root means the edge only closes a loop inside one island, so the count stays.
5. `find` compresses paths: every cell it passes ends up pointing straight at the root.

## Complexity

- **Time:** O(m·n · α(m·n)). Each cell makes at most two unions, and with union by rank and path compression a find costs α(m·n) amortized, which stays below 5 for any grid you could store. Linear in practice.
- **Space:** O(m·n) for `parent` and `rank`, two `int` arrays with a slot for every cell, water included: 8 MB at 1000 × 1000, whatever the map looks like.

## Compared with the best approach

It's accepted, and it leaves the grid untouched. But the BFS gets the same count with no memory besides its queue, because sinking land doubles as the visited mark, and there is no find, union or rank to get right. Union-find wins when the map changes: if land appears one cell at a time and you need the island count after each new cell, a BFS has to start over every time, while union-find handles each new cell with at most four unions.

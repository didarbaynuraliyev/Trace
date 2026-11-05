## How it works

1. Number cell `(r, c)` as `id = r * cols + c`. `parent[id]` points toward the root of the cell's island, and `size[root]` holds that island's area.
2. Scan row by row. A land cell starts as its own island: `parent[id] = id`, `size[id] = 1`.
3. If the cell above is land, `union` the two, then do the same with the cell to the left. Cells below and to the right make their own unions when the scan reaches them.
4. `union` finds both roots. If they differ, the root of the smaller island goes under the root of the larger one, and the sizes add up: `size[rootA] += size[rootB]`. `find` compresses paths as it goes.
5. After the unions, `size[find(id)]` is the area of the island this cell belongs to so far. Keep the largest in `best`.

## Complexity

- **Time:** O(m·n · α(m·n)). Each cell makes at most two unions, and union by size with path compression makes each find α(m·n) amortized, below 5 for any real grid. Linear in practice.
- **Space:** O(m·n) for `parent` and `size`, two `int` arrays with a slot for every cell, water included.

## Compared with the best approach

It's accepted, and it never modifies the grid. But it allocates two arrays the size of the whole grid however little land there is, and the find, union and size bookkeeping is more code to get right than one recursive function that returns 1 plus its neighbours. Union-find is the right tool when land is added one cell at a time and you need the largest island after each addition: a new cell costs at most four unions, where a DFS would have to start over.

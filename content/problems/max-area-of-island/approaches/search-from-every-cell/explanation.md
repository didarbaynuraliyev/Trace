## How it works

1. Scan the grid. For every cell that is `1`, allocate a new `seen` array, all `false`.
2. `area(r, c)` returns 0 for a cell that is outside the grid, water, or already in `seen`. Otherwise it marks the cell in `seen` and returns 1 plus the `area` of its four neighbours.
3. Keep the largest result in `best` and return it.

The grid is never changed, so nothing tells a later start cell that its island has already been measured. Every cell of an island starts its own search and walks the whole island again.

## Complexity

- **Time:** O((m·n)²). An island of k cells is measured once per cell, k² visits, and every search also clears a fresh m·n `seen` array. The random 300 × 300 stress test is mostly one island of about 62,000 cells, so about 3.8·10⁹ visits.
- **Space:** O(m·n) for the `seen` array and the recursion stack.

## Compared with the best approach

Each search is correct, and keeping the grid intact can matter. But the best approach measures each island exactly once: it sinks every cell it counts, so the scan skips the rest of the island afterwards. That turns k² visits into k. If the grid must stay unchanged, one shared `seen` array that is never reset gives the same O(m·n) without sinking anything.

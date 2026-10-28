## Intuition

An island is a connected group of land cells, so the count we want is the number of connected groups. If we count an island the moment we see its first cell and then immediately erase the whole island, every later cell of that island is already water when the scan reaches it. Each island then gets counted exactly once.

## Brute force: repeated relabelling

Give every land cell its own label, then sweep the grid over and over, letting each land cell take the smallest label among itself and its land neighbours. Stop when a sweep changes nothing and count the distinct labels. It works, but a long winding island passes its label along one cell per sweep, so it can need O(m·n) sweeps of O(m·n) each: **O((m·n)²)**. On a 1000 × 1000 snake-shaped island that is hopeless.

## Flood fill with BFS

1. Scan the cells row by row.
2. When a cell is `'1'`, it is the first cell we have seen of a new island. Add one to the count, set the cell to `'0'` and push it onto a queue.
3. While the queue is not empty, take a cell and check its four neighbours. Each neighbour that is inside the grid and still `'1'` belongs to the same island: set it to `'0'` and queue it.
4. When the queue empties, the island has completely sunk. Continue the scan.

In the first example the scan finds `(0,0)`, counts island 1, and the search sinks `(1,0)` and `(0,1)`. When the scan later reaches `(0,1)` it reads `'0'` and moves on. A recursive DFS works just as well. BFS simply avoids very deep recursion on a long, thin island.

## Complexity

- **Time:** O(m·n). Every cell is scanned once and every land cell is queued and expanded once, with four neighbour checks each.
- **Space:** O(m·n) in the worst case for the queue. Sinking cells in place means no separate visited array is needed.

## Pitfalls

- **Sink when you queue, not when you dequeue.** Otherwise two neighbours can both queue the same cell, which wastes work and, with a counter, gives wrong sizes.
- **Diagonals don't connect.** Only check the four edge neighbours.
- **The grid holds characters.** Compare with `'1'`, not the number `1`.
- **Sinking changes the input.** If the caller needs the grid afterwards, copy it first or use a separate `visited` array.

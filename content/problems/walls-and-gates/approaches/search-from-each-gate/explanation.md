## How it works

1. Scan the grid. Each time a gate turns up, call `spreadFrom(rooms, r, c)` for that gate alone.
2. `spreadFrom` runs a breadth-first search from the gate. For a cell taken from the queue, `next = rooms[cell[0]][cell[1]] + 1` is the distance through it.
3. A neighbour is written and queued only if `rooms[nr][nc] > next`, that is, only if this gate is closer than whatever reached it before. That one test also skips walls (`-1`) and gates (`0`).
4. Once every gate has had its turn, each room holds the smallest distance any gate gave it.

## Complexity

- **Time:** O(g·m·n) for `g` gates. Each gate's search can rewrite most of the grid. On the 1000 × 1000 stress test with a gate in every row of column 0, the gate in row `r` is one step closer than the gate above it to every room in rows `r` to 999, so it rewrites all of them: about 5·10⁸ writes in total.
- **Space:** O(m·n) for the queue of one search. The distances live in `rooms`.

## Compared with the best approach

The pruning (`rooms[nr][nc] > next`) keeps it correct and stops a gate's search as soon as it can't improve anything, so it's much better than searching from every room. But no value is final until every gate has run, and a gate scanned early fills rooms that a later gate then overwrites: the red cells in the animation. The multi-source BFS lets all gates grow their rings together, so the first value a room gets is already its smallest, and each room is written once. This version is a fine choice when gates are added one by one and you want to update the distances after each new gate.

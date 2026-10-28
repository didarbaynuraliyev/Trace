## Intuition

A region escapes capture exactly when one of its cells sits on the edge of the board. So instead of asking "is this region fenced in?" for every region, ask the easier question "which O cells are connected to the edge?". Start at the O's on the edge and spread inward: everything the spread reaches is safe, and every O it never reaches is, by definition, fenced in.

## Brute force: search from every O

For each `'O'`, run a fresh search through its region and check whether it ever reaches an edge cell. A region with `k` cells is explored once per cell, `k` times, so one big fenced region of almost the whole board costs **O((m·n)²)**. On a 200 × 200 board that is over a billion steps. Remembering the answer per region fixes that, but at that point you are halfway to the approach below.

## Flood fill from the edge

1. Scan the board. Each `'O'` on the outer edge can't be captured: overwrite it with a temporary `'S'` (safe) and put it in a queue.
2. While the queue is not empty, take a cell and look at its four neighbours. A neighbour that is still `'O'` is connected to a safe cell, so it is safe as well: mark it `'S'` and queue it.
3. Sweep the board once more. `'S'` turns back into `'O'`. A cell that is still `'O'` was never reached, so it is surrounded and becomes `'X'`. Walls stay `'X'`.

In the first example the edge O at `(0,3)` floods down column 3 and across to `(3,2)`. The O's at `(1,1)` and `(2,1)` are never reached, because `(2,1)` touches `(3,2)` only at a corner, so the final sweep captures them.

## Complexity

- **Time:** O(m·n). Every cell is scanned twice, and each O is queued at most once with four neighbour checks.
- **Space:** O(m·n) in the worst case for the queue. The temporary `'S'` mark lives in the board itself, so no separate visited array is needed.

## Pitfalls

- **Don't flip while flooding.** Turning cells into `'X'` before the flood has finished can cut a safe region off from the edge. Mark first, flip in a separate pass.
- **Diagonals don't connect.** Only the four edge neighbours count, so a region touching a safe cell at a corner is still captured.
- **Mark when you queue.** Setting `'S'` as a cell enters the queue stops two neighbours from queueing the same cell.
- **Very long regions.** A recursive DFS on a snake-shaped region of 200 × 200 cells can go 20,000 calls deep. BFS with a queue avoids that risk.

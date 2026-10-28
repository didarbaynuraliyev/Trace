## Intuition

Breadth-first search reaches cells in order of distance: first everything 1 step away, then everything 2 steps away, and so on. If all gates start in the same queue at distance 0, the search grows one ring at a time around every gate *at once*. The first time any ring touches a room, it comes from the nearest gate. That first value is final, so no room needs updating twice.

## Brute force: one search per gate

Run a separate BFS from each gate and keep the smallest distance seen for every room. Each search can cover the whole grid, so with `g` gates this is **O(g·m·n)**. Pruning (only entering a room when the new distance is smaller) helps on some inputs, but gates processed in an unlucky order still flood most of the grid again and again. With hundreds of gates on a 1000 × 1000 floor plan that is billions of steps.

## Multi-source BFS

1. Scan the grid and push every gate `(r, c)` onto one queue.
2. Take a cell from the queue. Its neighbours are one step further away: `next = rooms[r][c] + 1`.
3. For each neighbour inside the grid that still holds `2147483647`, write `next` into it and push it onto the queue.
4. Stop when the queue is empty. Rooms that still hold `2147483647` can't reach any gate.

In the first example both gates start in the queue. The rooms 1 step from `(0,2)` and from `(3,0)` are filled before any room at distance 2. So `(1,0)` gets 2 from the left gate before the other gate's ring, which would arrive later with a larger number, can touch it.

## Complexity

- **Time:** O(m·n). Every cell enters the queue at most once and checks four neighbours.
- **Space:** O(m·n) for the queue in the worst case. The distances are written straight into `rooms`.

## Pitfalls

- **Only overwrite `2147483647`.** Testing `rooms[nr][nc] == Integer.MAX_VALUE` skips walls (`-1`), gates (`0`) and rooms that already have their final distance, all in one check.
- **Don't compute `INF + 1`.** The value comes from the cell being expanded, which is a gate or an already filled room, never an empty one, so it can't overflow.
- **Queue all gates before you start.** Running the BFS from each gate as you find it is the slow brute force again.
- **Mark when you push.** Writing the distance at push time stops a room from being queued twice.

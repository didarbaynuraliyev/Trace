## How it works

1. Start at `t = grid[0][0]`: before that you can't leave the start square.
2. `canReach(grid, t)` runs a BFS from `(0, 0)` with a fresh `seen` grid and steps only into squares with `grid[nr][nc] <= t`. It returns `true` as soon as it polls `(n - 1, n - 1)`.
3. If the queue runs dry first, add 1 to `t` and flood again from scratch.
4. The first `t` that reaches the goal is the answer.

## Complexity

- **Time:** O(n⁴): up to n² times, each flooding up to n² squares. On the 500 × 500 stress test the 500 highest elevations form a wall across the grid, so the answer is above 249,500 while the start is below 125,000. That is more than 120,000 floods of the whole 125,000-square top half, about 1.6·10¹⁰ square visits.
- **Space:** O(n²) for one search's `seen` grid and queue.

## Compared with the best approach

It follows the statement literally: wait one unit, then look again. But from one time to the next only one more square goes under water, and each search forgets what the previous one found, so it floods the same region over and over (the red squares in the animation). Binary search on `t` cuts the floods to about 18, and the heap needs just one: it grows a single region by always opening the lowest square on its border. Trying every time is only fine on a tiny grid or as a hand check.

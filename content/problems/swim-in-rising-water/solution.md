## Intuition

A route is open at time `t` exactly when its highest square has elevation at most `t`. So the cost of a route is its **maximum** elevation, and the answer is the route from corner to corner whose maximum is as small as possible.

Think of the water rising one unit at a time. The squares you can reach form a growing region around the start. The region can only grow through a square on its border, and the cheapest one to open is the lowest border square. So always step into the lowest border square, and remember the highest elevation you ever had to step into.

## Brute force: try every water level

For each time `t = 0, 1, 2, …`, run a BFS from the start through squares with elevation at most `t` and stop at the first `t` that reaches the goal. That is up to `n²` searches of `n²` squares each, **O(n⁴)**. On a 500 × 500 grid where a high wall splits the grid in two, that is around 10¹⁰ steps.

Binary search over `t` with the same BFS brings this down to O(n² log n). That is a valid alternative.

## Min-heap over the frontier

1. Push the start square into a min-heap keyed by elevation and mark it seen.
2. Pop the lowest square and set `time = max(time, elevation)`.
3. If it is the bottom-right square, return `time`.
4. Otherwise push each neighbour that hasn't been seen yet and mark it seen.

Marking a square when it is pushed is safe because its key is its own elevation, which doesn't depend on the route used to reach it.

In the first example the explored area is stuck behind 8 and 9 after `0, 1, 2, 3`, so the time rises to 8, then 9, then 10. Square 7 is next to 10 and is already under water, so stepping into it costs nothing, and the goal (6) follows for free. The answer is 10.

## Complexity

- **Time:** O(n² log n). Each of the `n²` squares is pushed and popped at most once.
- **Space:** O(n²) for the seen flags and the heap.

## Pitfalls

- **The cost is the maximum, not the sum.** Adding elevations, as in a normal shortest path, gives wrong answers.
- **The start and the goal count too.** You can't leave `(0, 0)` before time `grid[0][0]`, and the answer is never below `grid[n-1][n-1]`.
- **Mark squares when pushing** them, or the same square can enter the heap up to four times.
- **A plain BFS or DFS order is not enough.** Without the heap you may step over a high square early when a lower way around existed. Only "lowest square first" guarantees that the highest step is as low as possible.

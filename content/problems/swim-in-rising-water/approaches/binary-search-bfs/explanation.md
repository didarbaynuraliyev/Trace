## How it works

1. The answer lies between `lo = grid[0][0]` and `hi = n² - 1`, the time when every square is under water.
2. Rising water only opens squares, so once `canReach(grid, t)` is true it stays true for every later `t`. Binary search for the first `t` where it is true.
3. `canReach` is a BFS from `(0, 0)` through squares with elevation `<= t`. It returns `true` as soon as it polls the bottom-right square.
4. If `canReach(grid, mid)` is true, set `hi = mid`; otherwise set `lo = mid + 1`. When the two meet, `lo` is the answer.

## Complexity

- **Time:** O(n² log n): about log₂(n²) = 18 floods at n = 500, each of up to 250,000 squares.
- **Space:** O(n²) for `seen` and the queue.

## Compared with the best approach

On paper this is a tie: both are O(n² log n) time and O(n²) space, and both pass the judge in well under 100 ms. The heap still does less work. It grows one region, opens each square at most once and stops the moment it pops the goal, while binary search floods from scratch about 18 times, and a failed flood at a low `mid` tells the next one nothing. Binary search on the answer is the better habit when you have a cheap yes-or-no check but no natural "lowest square next" order to grow from.

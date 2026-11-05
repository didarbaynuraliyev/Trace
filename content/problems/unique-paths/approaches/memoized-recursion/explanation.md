## How it works

1. Same recursion: `count(r, c) = count(r − 1, c) + count(r, c − 1)`, and 1 on row 0 or column 0.
2. Keep an `m × n` table `memo`. A real count is always at least 1, so 0 can mean "not solved yet".
3. When `memo[r][c]` is 0, compute the sum and store it. Either way, return `memo[r][c]`.

## Complexity

- **Time:** O(m·n). Each of the (m − 1)(n − 1) inner cells is solved once and makes two calls, so there are 2(m − 1)(n − 1) + 1 calls in total.
- **Space:** O(m·n) for the memo, plus up to m + n − 2 nested calls on the stack.

## Compared with the best approach

It's accepted, and it's the natural fix once you notice the repeated calls. But it still visits every cell, keeps a value for each one, and pays for a function call per cell. The formula needs neither the cells nor the memory: the answer is the number of ways to order the moves, computed in min(m, n) − 1 steps.

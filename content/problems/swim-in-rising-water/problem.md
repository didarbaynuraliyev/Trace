You are given an `n × n` grid where `grid[r][c]` is the elevation of that square. It starts raining, and at time `t` the water stands at depth `t` everywhere, so a square is under water once `t ≥ grid[r][c]`.

You start on the top-left square `(0, 0)`. At time `t` you may swim from a square to any of its four neighbours, as far as you like and instantly, provided **both** squares have elevation at most `t`.

Return the earliest time at which you can reach the bottom-right square `(n - 1, n - 1)`.

### Constraints

- `n == grid.length == grid[r].length`
- `1 ≤ n ≤ 500`
- The values of `grid` are a permutation of `0` to `n² - 1`: every elevation appears exactly once.

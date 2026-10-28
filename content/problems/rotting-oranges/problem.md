A crate is laid out as a grid `grid` with `m` rows and `n` columns. Each cell is:

- `0`: empty,
- `1`: a fresh orange,
- `2`: a rotten orange.

Every minute, each rotten orange spoils every fresh orange directly above, below, left or right of it. Oranges that spoil during a minute only start spreading in the next minute. Empty cells stop the rot.

Return the number of minutes until no fresh orange is left. If some fresh orange can never be reached by the rot, return `-1`. If there are no fresh oranges to begin with, the answer is `0`.

### Constraints

- `1 ≤ m, n ≤ 300`
- `grid[r][c]` is `0`, `1` or `2`.

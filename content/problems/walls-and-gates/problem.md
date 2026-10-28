You are given a floor plan `rooms` with `m` rows and `n` columns. Each cell holds one of three values:

- `-1`: a wall, which can't be entered.
- `0`: a gate.
- `2147483647` (`Integer.MAX_VALUE`): an empty room.

You can move one step at a time up, down, left or right, never through a wall. Overwrite every empty room **in place** with the number of steps to its nearest gate. A room that can't reach any gate keeps the value `2147483647`. Walls and gates stay as they are.

The method returns nothing. The grid you leave behind in `rooms` is the answer.

### Constraints

- `1 ≤ m, n ≤ 1000`
- `rooms[r][c]` is `-1`, `0` or `2147483647`.

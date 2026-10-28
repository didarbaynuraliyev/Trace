You are given a list of meetings `intervals`, where `intervals[i] = [start, end]` means a meeting that begins at time `start` and is over at time `end`. Every meeting needs a room to itself while it runs.

Return the smallest number of rooms that is enough to hold all the meetings.

A room becomes free the moment its meeting ends, so a meeting that ends at `5` and one that starts at `5` can use the same room: `[1, 5]` and `[5, 8]` need only one room.

### Constraints

- `1 ≤ intervals.length ≤ 2·10⁵`
- `intervals[i].length = 2`
- `0 ≤ start < end ≤ 10⁶`

You are given an array `intervals`, where `intervals[i] = [start, end]` occupies the stretch of time from `start` to `end`. Two intervals conflict when they share some stretch of time. Intervals that only meet at an endpoint, like `[1, 4]` and `[4, 7]`, do **not** conflict.

Remove as few intervals as possible so that no two of the remaining ones conflict, and return how many you removed.

### Constraints

- `1 ≤ intervals.length ≤ 10⁵`
- `intervals[i].length = 2`
- `-5·10⁴ ≤ start < end ≤ 5·10⁴`

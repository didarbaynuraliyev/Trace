You are given a list of meetings `intervals`, where `intervals[i] = [start, end]` means a meeting that begins at time `start` and is over at time `end`. The list is in no particular order.

Return `true` if one person can attend every meeting, that is, if no two meetings run at the same time. Otherwise return `false`.

A meeting that ends exactly when another one starts does **not** clash with it: `[1, 5]` and `[5, 8]` can both be attended, one right after the other.

### Constraints

- `0 ≤ intervals.length ≤ 2·10⁵`
- `intervals[i].length = 2`
- `0 ≤ start < end ≤ 10⁶`

You are given an array `intervals`, where `intervals[i] = [start, end]` stands for every number from `start` to `end`, both ends included. The intervals come in no particular order.

Whenever two intervals overlap, replace them with one interval that covers both. Keep going until no two intervals overlap, and return what is left. Two intervals overlap as soon as they share a single point: `[2, 5]` and `[5, 9]` share `5` and become `[2, 9]`, while `[2, 5]` and `[6, 9]` stay apart.

Return the merged intervals **sorted by start**. The answer is compared exactly, so the order matters.

### Constraints

- `1 ≤ intervals.length ≤ 2·10⁵`
- `intervals[i].length = 2`
- `0 ≤ start ≤ end ≤ 10⁹`

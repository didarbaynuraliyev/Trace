You are given a list of intervals `intervals`, where `intervals[i] = [start, end]` covers every number from `start` to `end`, both ends included. The list is sorted by `start`, and no two of its intervals overlap: there is always at least one number between the end of one and the start of the next.

You are also given one more interval, `newInterval`. Add it to the list. If it overlaps some of the existing intervals, combine all of them into a single interval, so that the list again has no overlaps. Sharing a single point counts as overlapping: `[1, 3]` and `[3, 6]` become `[1, 6]`.

Return the resulting list, **sorted by start**. The answer is compared exactly.

### Constraints

- `0 ≤ intervals.length ≤ 2·10⁵`
- `intervals[i].length = 2` and `newInterval.length = 2`
- `0 ≤ start ≤ end ≤ 10⁹` for every interval, including `newInterval`
- `intervals` is sorted by `start`, and `intervals[i][1] < intervals[i + 1][0]`.

### Follow-up

Adding the interval and sorting again costs O(n log n). Can you do it in a single O(n) pass?

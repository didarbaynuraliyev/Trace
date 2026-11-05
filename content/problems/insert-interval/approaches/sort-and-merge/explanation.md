## How it works

1. Copy `intervals` into a new list `all` and append `newInterval`.
2. Sort `all` by start.
3. Merge as in Merge Intervals: walk `all`, and for each interval either open a new group in `merged`, when it starts after the last group ends, or stretch the last group's end to `max(last[1], interval[1])`.

## Complexity

- **Time:** O(n log n) for the sort, plus O(n) for the merge. Java's TimSort happens to notice that all intervals but the new one already form a sorted run, so on this input it makes only about 2·10⁵ comparisons at `n = 2·10⁵`. On a shuffled list the same call makes about 3.3·10⁶.
- **Space:** O(n) for the copied list `all` and for `merged`.

## Compared with the best approach

It reuses Merge Intervals unchanged, which makes it quick to write and hard to get wrong, and it is accepted easily. But it ignores the two facts the problem hands you: the list is already sorted, and only one interval is new. The best approach uses both. One pass copies the intervals on the left, absorbs the overlapping ones and copies the rest, with no sort and no extra list. If the intervals did not arrive sorted, appending and sorting would be the right approach.

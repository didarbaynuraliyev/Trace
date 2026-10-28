You are given a list of intervals `intervals`, where `intervals[i] = [left, right]` contains every whole number from `left` to `right`, both ends included. Its **size** is the count of those numbers, `right - left + 1`.

You are also given an array `queries`. For each query value `queries[j]`, find the smallest size of any interval that contains it. If no interval contains it, the answer is `-1`.

Return an array `answer` with `answer[j]` belonging to `queries[j]`, in the **same order as the queries were given**.

### Constraints

- `1 ≤ intervals.length ≤ 10⁵`
- `1 ≤ queries.length ≤ 10⁵`
- `intervals[i].length = 2`
- `1 ≤ left ≤ right ≤ 10⁷`
- `1 ≤ queries[j] ≤ 10⁷`

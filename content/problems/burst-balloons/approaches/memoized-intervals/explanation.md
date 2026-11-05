## How it works

1. Same walls and the same recurrence as the plain recursion: `solve(left, right)` is the largest `vals[left - 1] · vals[last] · vals[right + 1] + solve(left, last - 1) + solve(last + 1, right)` over every `last` in the range, and an empty range is worth 0.
2. `memo[left][right]` starts at −1. A range of zero-valued balloons really is worth 0 coins, so 0 can't mean "not worked out yet".
3. `solve` returns the stored value when there is one. Otherwise it computes `best`, stores it and returns it. The answer is `solve(1, n)`.

## Complexity

- **Time:** O(n³). Each of the n(n + 1)/2 ranges is computed once and tries up to n last balloons, and every other call is an O(1) lookup: about 9·10⁶ calls at n = 300.
- **Space:** O(n²) for the memo, plus at most n + 1 nested calls.

## Compared with the best approach

It does the same work as the table and is accepted easily. It is often the easier version to find, because it is the recurrence plus one cache. The table wins on the details: no sentinel, no recursion, and the fill order (shorter ranges first) is written out, which also makes the O(n³) bound easy to see.

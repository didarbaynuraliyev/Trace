## How it works

1. Pad the row with a wall of 1 on each side: `vals = [1, ...nums, 1]`.
2. `solve(vals, left, right)` returns the most coins from bursting balloons `left..right` while `vals[left - 1]` and `vals[right + 1]` are still standing. An empty range (`left > right`) is worth 0.
3. Try every `last` in the range as the balloon that bursts last. It pays `vals[left - 1] · vals[last] · vals[right + 1]`, plus `solve(left, last - 1)` and `solve(last + 1, right)`. Keep the maximum in `best`.

## Complexity

- **Time:** O(3ⁿ). A range of k balloons makes 2k subcalls, which works out to exactly 3ᵏ calls in its subtree, empty ranges included: 27 for 3 balloons, 59,049 for 10, and about 1.4·10¹⁴³ for 300.
- **Space:** O(n) for the recursion, at most n + 1 calls deep.

## Compared with the best approach

This is already the right recurrence: choosing the last balloon makes the two sides independent. What's missing is memory. There are only n(n + 1)/2 non-empty ranges, but every split asks for its subranges again, so each range is solved over and over. The table solves each range once, shortest first, for O(n³) work.

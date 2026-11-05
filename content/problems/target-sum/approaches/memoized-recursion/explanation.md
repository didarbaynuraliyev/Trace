## How it works

1. Same recursion: `count(i, sum) = count(i + 1, sum + nums[i]) + count(i + 1, sum − nums[i])`, and 1 or 0 once every number has a sign.
2. A running sum always lies between −`total` and `total`, so `memo[i][sum + total]` gives every pair a slot. It starts at −1 for "not solved yet"; a real count is never negative.
3. Before recursing, check the slot. After computing `plus + minus`, store it.

## Complexity

- **Time:** O(n·total). There are at most n·(2·total + 1) pairs, and each is solved once with two calls.
- **Space:** O(n·total) for the memo, up to 40 × 2001 ≈ 8·10⁴ ints, plus n + 1 nested calls.

## Compared with the best approach

It's accepted and turns 2ⁿ calls into at most a few per pair. But it reserves a slot for every sum from −total to total at every index, although by parity at most about half of them can ever be reached, and it pays a function call per pair. The best approach turns the question into a subset sum and keeps one row over the sums 0..goal, where goal = (total + target) / 2 ≤ total.

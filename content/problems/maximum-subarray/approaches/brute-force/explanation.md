## How it works

1. Start with `best = nums[0]`, because any single element is a valid subarray.
2. For every start index, set `sum = 0` and extend the end one element at a time, adding `nums[end]` to `sum`.
3. After each addition, `sum` is the total of `nums[start..end]`, so update `best` with it.

## Complexity

- **Time:** O(n²). There are n·(n + 1)/2 subarrays and each costs one addition: about 2·10¹⁰ at `n = 2·10⁵`.
- **Space:** O(1). Only `sum`, `best` and the two indices.

## Compared with the best approach

The running sum already saves a lot: summing each subarray from scratch would be O(n³). But every start still re-adds the same elements the previous start summed. Kadane keeps a single run going and only asks whether its sum has turned negative. If it has, no later subarray wants it as a prefix, so it's dropped. That makes it one addition per element instead of one per subarray.

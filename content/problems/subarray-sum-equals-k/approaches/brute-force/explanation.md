## How it works

1. For every `start`, set `sum = 0`.
2. Move `end` from `start` to the last index, adding `nums[end]` to `sum`. After each addition, `sum` is the total of `nums[start..end]`.
3. Whenever `sum == k`, increment `count`.

The inner loop never stops early: with negative numbers, a sum that has passed `k` can still come back to it later.

## Complexity

- **Time:** O(n²). There are n·(n + 1)/2 blocks and each costs one addition, about 2·10¹⁰ at `n = 2·10⁵`.
- **Space:** O(1). Only `sum`, `count` and the two indices.

## Compared with the best approach

The running sum already avoids the O(n³) of summing every block from scratch, but each new start still re-adds the numbers the previous start just added. The best approach adds each number once: the sum of `nums[start..end]` is the total up to `end` minus the total before `start`, so it remembers how often every total has appeared and asks the map instead of walking back over the array. Brute force is still a fine first answer to say out loud, and it's all you need when the array has only a few thousand numbers.

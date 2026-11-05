## How it works

1. `fewest[j]` is the fewest jumps needed to land on `j`, and `fewest[0] = 0`.
2. For each `j` from 1 to `n - 1`, start at `Integer.MAX_VALUE` and look at every earlier `i`. If `i + nums[i] >= j`, index `i` can jump to `j`, so `fewest[j] = min(fewest[j], fewest[i] + 1)`.
3. Return `fewest[n - 1]`. The input promises that the last index is reachable, so every earlier index is reachable too, and `fewest[i] + 1` never overflows.

## Complexity

- **Time:** O(n²): exactly n(n − 1)/2 checks, about 2·10¹⁰ at n = 2·10⁵, however short the jumps are.
- **Space:** O(n) for `fewest`.

## Compared with the best approach

It is the textbook DP and easy to trust. But `fewest` never decreases from left to right, and the indices that share a value form one contiguous block: that block is a BFS level. The best approach walks those blocks as windows, so it reads each index once instead of looking back at all of them.

## How it works

1. Keep a boolean array `reachable` and set `reachable[0] = true`.
2. Scan `i` from left to right and skip indices that are not reachable. From a reachable `i`, mark every `j` from `i + 1` to `min(n - 1, i + nums[i])`.
3. Return `reachable[n - 1]`.

## Complexity

- **Time:** O(n · max jump), which is O(n²) in the worst case. Each reachable index writes up to `nums[i]` flags, and long jumps overlap heavily: the stress test with 2·10⁵ indices needs about 1.5·10¹⁰ writes.
- **Space:** O(n) for `reachable`.

## Compared with the best approach

It is the direct translation of "which indices can I stand on?", and it is easy to get right. But the marked indices always form one block that starts at 0, so the array never holds more information than the block's right edge. The greedy scan keeps only that edge, `reach`, and updates it in O(1) per index instead of writing the same flags again.

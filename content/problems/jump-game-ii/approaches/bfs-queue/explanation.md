## How it works

1. `jumps[j]` is set when `j` is first seen, and `seen[j]` marks it. Start with index 0 in the `queue`.
2. Take `i` from the front. If it is the last index, return `jumps[i]`: BFS takes indices in order of their jump count, so the first time the last index comes out is the minimum.
3. Otherwise scan every `j` from `i + 1` to `min(n - 1, i + nums[i])` and queue the ones not seen yet with `jumps[i] + 1`.

## Complexity

- **Time:** O(n · max jump), which is O(n²) in the worst case. Each index is queued once, but each scan checks its whole range and neighbouring ranges overlap: about 10¹⁰ checks on the stress test with jumps of 5·10⁴ to 10⁵.
- **Space:** O(n) for `jumps`, `seen` and the queue.

## Compared with the best approach

It is the textbook shortest path on an unweighted graph, and its answer is right. The waste is in the scans: a range that starts before the farthest index already seen re-checks spots that are already queued. The best approach notices that each BFS level is a contiguous window, so every scan starts right after the previous window, and two numbers replace the queue and both arrays.

## How it works

1. Run a standard level-order BFS that builds `levels`, a `List<List<Integer>>` holding every value on every depth from left to right.
2. In a second loop over `levels`, append `level.get(level.size() - 1)`—the rightmost value on each depth—to `view` and return it.

## Complexity

- **Time:** O(n). Every node is visited once during BFS, and the second pass scans one list per level (at most `n` levels).
- **Space:** O(n). `levels` stores all `n` node values at once, on top of the O(w) BFS queue.

## Compared with the best approach

Reusing full level-order traversal makes correctness immediate, so it is a quick sanity-check or warm-up when you already have `levelOrder` written. However, every node except the last on each level is allocated into `levels` only to be thrown away. The best approach checks `i == size - 1` directly inside the BFS loop, dropping peak auxiliary memory from O(n) to O(w) and saving the second pass.

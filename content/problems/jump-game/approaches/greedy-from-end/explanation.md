## How it works

1. `goal` starts at the last index: from there you are already done.
2. Scan `i` from `n - 2` down to 0. If `i + nums[i] >= goal`, index `i` can land exactly on `goal` (a jump may be shorter than `nums[i]`), so it reaches the end too: move `goal` to `i`.
3. Return `goal == 0`.

## Complexity

- **Time:** O(n), one check per index.
- **Space:** O(1).

## Compared with the best approach

It costs the same and is the mirror image of the forward scan: it tracks the leftmost index that reaches the end instead of the farthest index you can reach. Either is a good interview answer. The forward scan stays Best because it returns false at the first index it can't reach, without reading the rest of the array, and because its `reach` is the quantity Jump Game II grows into BFS windows.

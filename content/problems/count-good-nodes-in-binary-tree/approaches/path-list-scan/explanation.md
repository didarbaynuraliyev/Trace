## How it works

1. Run a top-down DFS carrying `path`, a `List<Integer>` of all ancestor values along the active root-to-node walk.
2. At each `node`, scan `path` to check whether any `ancestor > node.val`.
3. Append `node.val` to `path`, recurse on `node.left` and `node.right`, then pop `node.val` on the way back up.

## Complexity

- **Time:** O(n · h), or O(n²) in the worst case. Every node scans up to `h` ancestors in `path`, which totals `n · (n − 1) / 2 ≈ 5·10⁹` comparisons on a chain of `10⁵` nodes and times out.
- **Space:** O(h) for the recursion stack and the shared `path` list (up to O(n) on a chain).

## Compared with the best approach

Keeping `path` drops the O(n) parent map down to O(h) backtracking state, making it the natural step right before the optimal solution. Notice that the loop over `path` only ever asks whether `max(path) > node.val`: collapsing the entire `path` list into a single `int maxOnPath` parameter eliminates the inner loop completely and brings runtime down to O(n).

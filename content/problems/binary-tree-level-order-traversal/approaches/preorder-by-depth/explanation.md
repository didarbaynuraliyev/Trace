## How it works

1. Start `levels` empty and call `dfs(root, 0, levels)`.
2. When `node == null`, return.
3. If `depth == levels.size()`, this is the first node ever seen at `depth`, so append a new empty list to `levels`.
4. Append `node.val` to `levels.get(depth)`, then recurse on `node.left` at `depth + 1` and `node.right` at `depth + 1`. Because `left` always runs before `right`, every depth's list fills from left to right even though deeper nodes are visited in between.

## Complexity

- **Time:** O(n). Every node is visited once and appended to `levels.get(depth)` in O(1).
- **Space:** O(h) auxiliary call-stack space (up to `10⁴` on a chain, `O(log n)` on a balanced tree), plus O(n) for the output.

## Compared with the best approach

Preorder DFS indexed by `depth` ties BFS in O(n) time and uses less auxiliary memory on balanced trees (`O(log n)` stack vs `O(n)` queue), though it uses O(n) stack on skewed chains where BFS uses an O(1) queue. BFS remains the primary choice here because draining a queue row by row produces each complete level directly in order without jumping back and forth across depths.

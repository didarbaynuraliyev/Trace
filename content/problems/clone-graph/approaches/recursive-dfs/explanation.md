## How it works

1. If `node` is `null`, return `null`. Otherwise call `clone(node, new HashMap<>())`.
2. `clone(original, copies)` first asks the map. If `original` was copied already, it returns that copy straight away.
3. Otherwise it creates `copy` and stores `original → copy` **before** recursing. That order matters: when a cycle leads back to `original`, the map already has its copy.
4. For each neighbour, `copy.neighbors.add(clone(neighbor, copies))` appends the copy that the recursive call returns, so the links keep the original order.

## Complexity

- **Time:** O(V + E). Each node is copied once, and each neighbour entry makes one call that either creates a copy or returns from the map.
- **Space:** O(V) for the map, plus the call stack, which can be V calls deep: on a ring or a chain, `clone` nests once per node before anything returns.

## Compared with the best approach

It does exactly the same work as the BFS with the same map, and it's a little shorter. The difference is where the waiting work lives. The BFS keeps waiting nodes in a queue on the heap, while the DFS keeps them as nested call frames, one per node along the current path. With at most 100 nodes that's harmless here, but on a large path-shaped graph a recursive clone can overflow a normal thread stack where the BFS has no such limit. It's a fine choice whenever the graph is known to be small or shallow.

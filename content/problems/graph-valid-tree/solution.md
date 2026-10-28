## Intuition

A tree on `n` nodes always has exactly `n - 1` edges. Think of adding the edges one by one, starting from `n` separate pieces. An edge that joins two different pieces reduces the count by one. An edge whose ends are already in the same piece reduces nothing and closes a cycle. So with exactly `n - 1` edges, the graph is a tree precisely when no edge lands inside a single piece: then the `n - 1` merges take `n` pieces down to one.

## Brute force: search before every edge

Before adding each edge, run a DFS from one end to see whether the other end is already reachable. If it is, the edge closes a cycle. Each search can visit the whole graph built so far, so this is **O(n·(n + e))**. A long path of 10⁵ nodes makes every search walk nearly everything added before it.

## Union-find

1. If `edges.length != n - 1`, return `false` straight away.
2. Keep `parent[x]`, starting with `parent[x] = x`: every node is the root of its own group.
3. For each edge `[a, b]`, find the root of each end by following parent pointers.
4. If the roots are equal, `a` and `b` were already connected, so this edge closes a cycle: return `false`.
5. Otherwise merge the groups by pointing one root at the other. Hang the tree with the lower **rank** (a bound on its height) under the higher one, and bump the rank only when both were equal.
6. If every edge merged two groups, return `true`.

**Path compression** keeps the trees flat: after `find(x)` walks up to the root, every node on that walk is pointed straight at the root. In the second example, `find(3)` walks `3 → 2 → 0` and then points `3` directly at `0`. That same find shows that `3` and `0` share root `0`, so the edge `3–0` closes the cycle `0–1–3`.

An equally good alternative: check `edges.length == n - 1`, then run one BFS or DFS from node 0 and check that it reaches all `n` nodes. That is O(n + e) as well.

## Complexity

- **Time:** O(n + e·α(n)), where α is the inverse Ackermann function, below 5 for any real input. In practice, linear.
- **Space:** O(n) for `parent` and `rank`.

## Pitfalls

- **The count alone isn't enough.** `n - 1` edges can still contain a cycle and leave another part disconnected, as in the second example.
- **No cycle alone isn't enough either.** A forest of two trees has no cycle but isn't connected. That is why the count check matters.
- **Compare roots, not parents.** Two nodes are in one group when their *roots* match. Their direct parents can differ.
- **Recursive find without union by rank** can build a chain 10⁵ long and overflow the stack. Rank keeps the depth around log n.

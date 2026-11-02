## How it works

1. Build an `(n + 1) × (n + 1)` table: 0 on the diagonal, each link's length in its cell, ∞ everywhere else. ∞ is `Integer.MAX_VALUE / 2`, so adding two of them can't overflow.
2. For each node `via` from 1 to `n`, and every pair `(from, to)`: if `from → via → to` is faster than `dist[from][to]`, store the faster time. After `via`, the table holds the fastest routes that only stop at nodes `1..via`.
3. Row `k` now holds the fastest time from `k` to every node. Return its largest entry, or `-1` if one is still ∞.

## Complexity

- **Time:** O(V³). `n` rounds of `n²` pair checks: 8·10¹² at `n = 2·10⁴`.
- **Space:** O(V²) for the table: 4·10⁸ ints, about 1.6 GB, at `n = 2·10⁴`.

## Compared with the best approach

It answers a bigger question than the one asked: the fastest time between every pair of nodes, when only the times from `k` matter. That's the right tool when you really need all pairs on a small graph, a few hundred nodes, and it's the shortest code of the three. Here it's hopeless: the table alone needs about 1.6 GB, and the loop 8·10¹² steps. Dijkstra computes only row `k`, in O(E log E).

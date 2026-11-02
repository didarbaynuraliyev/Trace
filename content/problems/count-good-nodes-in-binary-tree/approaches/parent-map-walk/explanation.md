## How it works

1. Run a BFS from `root`, collecting every node into `all` and recording `parent.put(child, node)` in a `HashMap`.
2. For each `node` in `all`, climb `anc = parent.get(node)` up toward the root. If any ancestor satisfies `anc.val > node.val`, mark `ok = false` and break; otherwise increment `good`.

## Complexity

- **Time:** O(n · h), which degrades to O(n²) on a skewed tree. On a non-decreasing chain of `n = 10⁵` nodes, every node walks all the way to the root, totaling `n · (n − 1) / 2 ≈ 5·10⁹` map lookups.
- **Space:** O(n) for the `parent` map, `all` list, and BFS queue.

## Compared with the best approach

Turning "check every ancestor" into an upward pointer walk mirrors how you would trace the definition by hand, and parent maps are handy when queries arrive dynamically on arbitrary nodes. For a single whole-tree count, though, climbing back up re-checks the same upper ancestors thousands of times and pays O(n) hash-map overhead. Passing `maxOnPath` downward in one DFS answers every node in O(1) time and O(h) space.

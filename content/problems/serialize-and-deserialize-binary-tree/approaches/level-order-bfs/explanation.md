## How it works

1. **serialize:** Push `root` into a `LinkedList` queue (which permits `null` elements). Poll until empty: for `null`, append `#,`; for a real node, append `node.val,` and enqueue both `node.left` and `node.right`.
2. **deserialize:** Return `null` on `""`. Otherwise split on commas, create `root` from `tokens[0]`, push it into a queue, and walk `i` forward in pairs—attaching `parent.left` from `tokens[i]` and `parent.right` from `tokens[i + 1]` whenever the token isn't `#`, enqueueing each non-null child.

## Complexity

- **Time:** O(n) for both `serialize` and `deserialize`. Every node and each of its two child slots (`2n + 1` entries for `n ≥ 1`) is processed once.
- **Space:** O(n) for the serialized string, token array, and BFS queue.

## Compared with the best approach

Level-order BFS matches the usual level-order array notation for trees closely and runs purely iteratively, making it immune to `StackOverflowError` in environments with small thread stacks. However, `serialize` needs a nullable queue (`LinkedList`, since `ArrayDeque` forbids `null`) and `deserialize` requires manual index-pair stepping with empty-tree special cases, whereas preorder recursion uses identical 6-line symmetry for both reading and writing.

## How it works

1. Serialize `subRoot` once in preorder (`serialize(subRoot)`), writing `,val` for each node and `,#` for each `null` child.
2. Walk every node of `root` in `checkAny`. At each node, call `serialize(node)` from scratch to build that entire subtree's string and check `serialize(node).equals(target)`.

## Complexity

- **Time:** O(n² + m). Re-serializing the subtree under every node visits each node once per ancestor—about `n² / 2 = 2·10⁶` token writes on a 2000-node chain.
- **Space:** O(n + m) for the serialized strings and O(h) recursion stack.

## Compared with the best approach

It spots the core serialization insight—that preorder with `#` null markers captures exact subtree shape—but throws away linear time by rebuilding subtree strings at every candidate node. Serializing `root` **once** and running KMP over the resulting sequence finds `subRoot` in a single O(n + m) pass.

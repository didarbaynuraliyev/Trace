## How it works

1. Walk `p` in preorder with a `StringBuilder`, appending `node.val + ","` for every real node and `"#,"` for every `null` child so the exact shape is preserved.
2. Serialize `q` the same way into a second `StringBuilder`.
3. Return `sp.toString().equals(sq.toString())`.

## Complexity

- **Time:** O(n + m). Every node and null pointer in both trees is serialized before the strings are compared.
- **Space:** O(n + m) for the two serialized strings, plus O(h) recursion stack.

## Compared with the best approach

Preorder with `#` markers uniquely identifies any binary tree, which makes this useful when you want to **hash** or **cache** trees in a set. For comparing a single pair of trees, however, it always reads both trees to the very end and builds two O(n) strings—even when `p.val != q.val` at the root—whereas lockstep recursion stops at the first mismatch in O(min(n, m)) time and O(h) space.

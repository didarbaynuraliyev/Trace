## Intuition

The deepest path from a node goes through whichever child has the deeper subtree, so a node's depth is one more than the larger of its children's depths. An empty subtree contributes 0. That one sentence is the whole algorithm.

## Post-order recursion

1. If the node is `null`, return 0.
2. Ask the left child for its depth, then the right child.
3. Return `1 + max(left, right)`.

The answers form a wave that starts at the leaves (each reports 1) and rises to the root. In `[7,3,9,null,5,8,null,4]`, leaf 4 reports 1, then 5 reports 2, then 3 reports 3. On the other side 9 reports 2, and the root returns `1 + max(3, 2) = 4`.

## Complexity

- **Time:** O(n). Every node is visited once and does constant work.
- **Space:** O(h) for the call stack: O(log n) for a balanced tree, O(n) for a chain.

## Pitfalls

- **Count nodes, not edges.** A single node has depth 1 here. The diameter problem counts edges instead.
- **The empty tree** must return 0, which the base case already handles.
- **Don't stop at the first leaf.** The shallowest leaf says nothing about the deepest one, so both sides must always be explored.

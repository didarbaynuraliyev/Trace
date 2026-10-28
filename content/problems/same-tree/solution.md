## Intuition

Two trees are identical when their roots agree and their left subtrees are identical and their right subtrees are identical. That definition is recursive, so the code can follow it directly. Walk both trees with two pointers that always move the same way. At each step, compare the two nodes that occupy the same position.

## Brute force

Serialize both trees, for example in level order with an explicit marker for every missing child, and compare the two strings. That's also O(n), but it builds two extra strings of size O(n) and always reads both trees to the end, even when the roots already differ. The `null` markers matter: without them `[1,2]` and `[1,null,2]` would serialize the same way.

## Lockstep recursion

1. If both nodes are `null`, this position is empty in both trees: return `true`.
2. If only one is `null`, the shapes differ. If both exist but their values differ, the contents differ. Either way, return `false`.
3. Otherwise return `isSameTree(p.left, q.left) && isSameTree(p.right, q.right)`.

Thanks to `&&`, the first difference stops the walk. In `[7,3,9,1,null,null,4]` vs `[7,3,9,2,null,null,4]` the mismatch 1 vs 2 is found under 3, and the right subtrees under 9 are never visited.

## Complexity

- **Time:** O(min(n, m)). Each pair of matching positions is compared at most once, and the walk stops at the first difference.
- **Space:** O(h) for the recursion, where `h` is the height of the shorter walk.

## Pitfalls

- **Check `null` before `.val`.** Test both-null first, then either-null, and only then read the values.
- **Shape counts.** Equal sets of values, or equal traversal orders without null markers, don't prove the trees are equal.
- **Left goes with left.** Comparing `p.left` with `q.right` checks whether one tree is the mirror of the other, which is a different problem.

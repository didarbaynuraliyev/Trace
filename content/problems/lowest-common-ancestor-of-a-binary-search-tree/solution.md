## Intuition

The paths from the root to `p` and to `q` start out together and split at some node. That node is the lowest common ancestor. Everything above it is a common ancestor too, but a higher one.

In a binary search tree you can follow both paths at the same time without searching. At each node, `p` goes left if `p.val < node.val` and right if it's larger, and the same holds for `q`. While both go the same way, the paths haven't split yet. The first node where they would go different ways, or where one of them *is* the node, is the answer.

## Brute force

Ignore the ordering and treat the tree as a general binary tree. Find the root-to-node path for `p` and for `q` with a full search, then walk both paths from the top until they differ. That visits up to all n nodes and stores two paths: O(n) time and O(n) space.

## Descend while both targets are on one side

1. Start with `node = root`.
2. If both values are smaller than `node.val`, set `node = node.left`.
3. If both values are larger, set `node = node.right`.
4. Otherwise return `node`. Either `p` and `q` are on different sides, or `node` equals one of them.

With `[20,10,30,5,15,25,35,null,null,12,18]`, `p = 12` and `q = 18`: both are below 20 (go left), both are above 10 (go right), and at 15 one is smaller and one is larger, so the answer is 15.

## Complexity

- **Time:** O(h). Each step moves one level down. That's O(log n) for a balanced tree and O(n) for a chain.
- **Space:** O(1). The loop keeps a single pointer. A recursive version would use O(h) stack.

## Pitfalls

- **A node can be its own ancestor.** If `node.val` equals `p.val` or `q.val`, return it immediately. Don't keep descending.
- **Use strict comparisons.** Moving on `p.val <= node.val` would walk past a target that is the answer.
- **Don't assume `p < q`.** Check both values on every comparison, or compute their min and max first.

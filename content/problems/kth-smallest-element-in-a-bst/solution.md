## Intuition

An in-order traversal (left subtree, node, right subtree) of a binary search tree visits the values in increasing order. The k-th value it visits is the answer, so there is no need to look at anything after it.

Doing the traversal with an explicit stack makes "stop after k values" trivial: you just return from the loop.

## Brute force

Collect all values with any traversal, sort them and return the element at index `k - 1`. That is O(n log n) time and O(n) space, and it reads the whole tree even when `k = 1`.

A recursive in-order traversal into a list drops the sort (O(n)), but still visits every node unless you add an early exit.

## Iterative in-order traversal

1. Start with `node = root` and an empty stack.
2. While `node != null`, push it and move to `node.left`. Everything smaller than the pushed nodes is further left, so it has to come out first.
3. Pop a node. Nothing smaller than it is left unvisited, so it is the next value in sorted order: increment `count`, and if `count == k`, return its value.
4. Continue from `node.right`: those values are larger than the popped node but smaller than every ancestor still on the stack.

For `[7, 3, 10, 1, 5, 9, 12, null, 2, 4]` and `k = 4`, the pops come out as 1, 2, 3, 4, and the fourth one is the answer.

## Complexity

- **Time:** O(h + k). Reaching the minimum costs `h` pushes, and each further pop does amortised O(1) work.
- **Space:** O(h) for the stack.

## Pitfalls

- **Count on pop, not on push.** Nodes are pushed in root-to-leaf order, which is not sorted.
- **`k` is 1-based.** `k = 1` is the minimum.
- **Follow-up:** if the tree changes often, store the size of each node's left subtree. Then each query walks a single root-to-leaf path in O(h).

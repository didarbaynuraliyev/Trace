## Intuition

A queue gives nodes back in the order they were added. If you start with the root and, every time you take a node out, put its children in, the nodes come out row by row: everything at depth `d` comes out before anything at depth `d + 1`. That's breadth-first search.

The only extra work is knowing where one row ends. At the moment a row begins, the queue contains exactly that row, because the previous row's children are all in and none of this row's children are in yet. So read the queue's size first and take exactly that many nodes.

## Brute force

Compute the height `h`, then for every depth `d` run a fresh depth-first search that collects the nodes at depth `d` from left to right. Each search walks the top of the tree again, which costs O(n·h) in total: O(n²) for a chain-shaped tree.

## Breadth-first search, one level per pass

1. Return `[]` for an empty tree. Otherwise enqueue the root.
2. While the queue is not empty:
   - `size = queue.size()` and start an empty `level` list.
   - Repeat `size` times: poll a node, append its value to `level`, and enqueue its left and right children if they exist.
   - Append `level` to the answer.

In `[6,4,9,1,5,null,12,null,3]` the queue goes `[6]`, then `[4, 9]`, then `[1, 5, 12]`, then `[3]`, and each snapshot is one entry of the answer.

A depth-first alternative also works: pass `depth` down the recursion and append each value to `levels.get(depth)`, creating that list when the depth is first reached. A preorder walk that visits the left child first keeps every row in left-to-right order.

## Complexity

- **Time:** O(n). Every node enters and leaves the queue exactly once.
- **Space:** O(n). The queue holds at most one level, which can be about n/2 nodes in a complete tree. The output itself is O(n).

## Pitfalls

- **Read the size before the loop.** Writing `for (i = 0; i < queue.size(); i++)` re-reads a size that grows as children are added, so levels blend together.
- **Don't enqueue `null` children,** or polled nodes may be `null` and the levels will contain gaps.
- **Use a real queue.** `ArrayDeque` polls in O(1). Removing index 0 from an `ArrayList` shifts every element and makes the traversal quadratic on wide trees.

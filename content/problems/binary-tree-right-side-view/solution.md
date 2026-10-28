## Intuition

Looking from the right, every depth contributes exactly one node: the one furthest to the right on that level. It isn't always on the tree's right edge. If the right subtree is shorter than the left one, the deeper levels exist only on the left, and their last nodes are visible.

So the task is "for each level, report its last node", which is what a level-by-level walk gives you directly.

## Brute force

Walk only down the `right` pointers from the root. It's fast but wrong: in `[8, 3, 10, 1, 6, null, 14, null, null, 4, 7]` it stops at 14 and misses 7, which hangs under the left subtree on a level the right side never reaches.

A correct but clumsy alternative collects every level into its own list and takes the last element of each. That is O(n) too, but stores all levels at once.

## Breadth-first search by level

1. Put the root in a queue.
2. While the queue is not empty, read `size = queue.size()`. Right now the queue holds exactly one level.
3. Poll `size` nodes. For each one, queue its left child and then its right child. The node polled when `i == size - 1` is the last of the level, so append its value to the answer.

Children are added left before right, so the order inside each level matches the picture and the last node polled is the rightmost one.

A depth-first alternative visits `right` before `left` and records a node whenever its depth equals the current answer length, which means it is the first node seen at that depth.

## Complexity

- **Time:** O(n). Every node enters and leaves the queue once.
- **Space:** O(w) for the queue, where `w` is the widest level (up to about n/2 for a full tree).

## Pitfalls

- **Read `size` before the inner loop.** The queue grows while you poll, so `queue.size()` inside the loop condition would mix two levels.
- **Don't assume the right edge is the answer.** Deep levels that exist only on the left still show up in the view.
- **Empty tree:** return an empty list instead of putting `null` in the queue.

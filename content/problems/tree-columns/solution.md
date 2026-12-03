## Intuition

A node's column is fixed by its path: right steps minus left steps. So the work splits in two: find every node's column, and get each column's values in the right order.

The order inside a column is "top row first, and left to right within a row". That's exactly the order in which a breadth-first walk meets the nodes. So if the walk carries each node's column with it and appends the value to that column's list, every list comes out already sorted, and no comparison between nodes is ever needed.

The last piece is listing the columns from left to right. The columns never have gaps: the path from the root to a node in column −3 passes through columns 0, −1 and −2 on the way, so all of them hold a node. Knowing the leftmost column and how many columns there are is enough.

## Breadth-first search with a column index

1. Return `[]` for an empty tree. Otherwise put `(root, 0)` in a queue and set `leftmost = 0`.
2. Poll `(node, column)`. Append `node.val` to `byColumn[column]` and lower `leftmost` if `column` is smaller.
3. Queue the left child with `column − 1` and the right child with `column + 1`.
4. When the queue is empty, read `byColumn[leftmost]`, `byColumn[leftmost + 1]`, … for `byColumn.size()` columns.

With `[8, 3, 11, 1, 6, 9, 14, null, null, 4]`, the walk meets 8, then 3 and 11, then 1, 6, 9 and 14, then 4. Column 0 receives 8, then 6, then 9. 6 and 9 share a row, and 6 is met first because it's further left in that row. The answer is `[[1], [3, 4], [8, 6, 9], [11], [14]]`.

## Complexity

- **Time:** O(n). Every node is queued, polled and appended once, and each hash map operation is O(1) on average.
- **Space:** O(n) for the column lists, plus the queue, which holds at most one row and part of the next.

## Pitfalls

- **Depth-first order is wrong without sorting.** A preorder walk can reach a deep node before a shallow one in the same column. In `[1, 2, 3, null, 4, null, null, null, 5]` it meets 5 (row 3, through the left subtree) before 3 (row 1), so column 1 would come out as `[5, 3]` instead of `[3, 5]`.
- **Ties follow the position in the row, not the value.** In example 2, 5 and 4 share row 2 and column 0. The answer is `[7, 5, 4]` because 5 is further left; sorting ties by value would give `[7, 4, 5]`.
- **Don't scan every possible column.** Looping from −n to n costs O(n) extra and has to skip empty columns. The leftmost column plus the number of columns gives the exact range.
- **Empty tree:** return an empty list instead of putting `null` in the queue.

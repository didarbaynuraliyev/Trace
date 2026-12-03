Draw a binary tree on squared paper. The root sits in column `0`. Every step down to a **left** child moves one column to the left, and every step down to a **right** child moves one column to the right. Every step down also moves one row lower, so the root is in row `0`.

You are given the `root` of a binary tree. Return its values grouped by column: one list per column, from the leftmost column to the rightmost.

- Inside a column, list the values from the top row down.
- When two nodes share both a row and a column, keep the order in which a row-by-row, left-to-right reading of the tree meets them.

An empty tree has no columns, so the answer is an empty list.

Trees are written in level order, with `null` for a missing child.

### Constraints

- `0 ≤ number of nodes ≤ 10⁵`
- `-10⁴ ≤ Node.val ≤ 10⁴`

### Follow-up

Sorting the nodes by column and row takes O(n log n). Can you build the columns in O(n)?

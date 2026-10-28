A **path** in a binary tree is a sequence of nodes where each consecutive pair is joined by an edge and no node appears twice. A path has at least one node, does not have to pass through the root, and can go up from one node and down into another branch, but it can never split into two branches below the same node.

The **sum** of a path is the total of its node values. Given the `root` of a non-empty binary tree, return the largest sum any path can have. Values may be negative.

Trees are written in level order, with `null` for a missing child.

### Constraints

- `1 ≤ number of nodes ≤ 10⁵`
- `-1000 ≤ Node.val ≤ 1000`

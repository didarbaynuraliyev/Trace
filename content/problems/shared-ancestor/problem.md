Every node of a binary tree holds a different value. Two of its nodes, `p` and `q`, are marked. Picture the route from `p` up to the root and the route from `q` up to the root. Somewhere the two routes join, and from there they climb to the root together. Return the node where they **first join**.

Each route starts at its own node. So if `q` lies somewhere below `p`, the route from `q` runs into `p` itself, and the answer is `p`.

Nothing orders the values: a value tells you nothing about where its node sits, so comparing values can't tell you which side to search.

The tests give `p` and `q` as values and expect the value of the node you return. Trees are written in level order, with `null` for a missing child.

### Constraints

- `2 ≤ number of nodes ≤ 10⁵`
- `-10⁹ ≤ Node.val ≤ 10⁹`
- All values are distinct.
- `p ≠ q`, and both are nodes of the tree.
- The tree may be a single path, so it can be up to `10⁵` levels deep.

### Follow-up

Can you find the answer in a single walk, without storing a parent for every node?

You are given the `head` of a singly linked list. Return `true` if following `next` pointers from the head eventually brings you back to a node you have already visited, and `false` if the walk ends at `null`.

In the tests, the shape of the list is described by an extra value `pos`: the index of the node that the last node links back to, or `-1` if the last node points to `null`. `pos` is only used to build the input. Your method receives just `head`.

### Constraints

- `0 ≤ number of nodes ≤ 3·10⁵`
- `-10⁵ ≤ Node.val ≤ 10⁵`
- `pos` is `-1` or a valid index in the list.

### Follow-up

Can you solve it with O(1) extra memory, without marking or storing any nodes?

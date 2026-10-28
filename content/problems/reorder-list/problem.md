You are given the `head` of a non-empty singly linked list.

Rearrange its nodes so the list alternates between the front and the back: the first node, then the last node, then the second node, then the second-to-last node, and so on, until every node has been used exactly once.

Do it in place by relinking the existing nodes. Changing the values stored in the nodes is not allowed. The method returns nothing; the judge reads the list starting from `head` after your method finishes.

### Constraints

- `1 ≤ number of nodes ≤ 10⁵`
- `1 ≤ Node.val ≤ 1000`

### Follow-up

Copying the nodes into an array makes this easy with O(n) extra space. Can you do it with O(1) extra space?

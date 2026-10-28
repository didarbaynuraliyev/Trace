You are given the `head` of a singly linked list and an integer `n`. Counting from the end of the list, where the last node is the 1st, unlink the `n`-th node and return the head of the resulting list.

If the node to remove is the head itself, the returned head is the node that came after it. If the list becomes empty, return `null`.

### Constraints

- `1 ≤ L ≤ 100`, where `L` is the number of nodes
- `-100 ≤ Node.val ≤ 100`
- `1 ≤ n ≤ L`

### Follow-up

Counting the length first and then walking again takes two passes. Can you do it in a single pass?

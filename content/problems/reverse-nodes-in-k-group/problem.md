You are given the `head` of a singly linked list and a positive integer `k`. Cut the list into consecutive groups of `k` nodes, starting from the head, and reverse the order of the nodes inside every full group. Return the head of the resulting list.

If the number of nodes is not a multiple of `k`, the last few nodes form an incomplete group. Leave them in their original order.

Rearrange the nodes themselves; changing the values stored in them is not allowed.

### Constraints

- `1 ≤ k ≤ n ≤ 5000`, where `n` is the number of nodes
- `0 ≤ Node.val ≤ 1000`

### Follow-up

Can you do it with O(1) extra memory?

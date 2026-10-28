You are given an array `lists` of `k` singly linked lists. Each list is sorted in non-decreasing order, and any of them may be empty.

Combine all of them into one sorted linked list and return its head. Reuse the existing nodes instead of creating new ones. If every list is empty (or `k` is 0), return an empty list.

### Constraints

- `0 ≤ k ≤ 2·10⁴`
- `0 ≤ lists[i].length ≤ 500`
- `-10⁴ ≤ Node.val ≤ 10⁴`
- Every `lists[i]` is sorted in non-decreasing order.
- The lists hold at most `2·10⁵` nodes in total.

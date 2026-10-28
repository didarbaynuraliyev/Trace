Two non-negative whole numbers are stored as linked lists, `l1` and `l2`, one decimal digit per node. The digits are stored **backwards**: the head holds the ones digit, the next node the tens digit, and so on. The number 307 is the list `7 → 0 → 3`.

Add the two numbers and return their sum as a new linked list in the same backwards format.

Neither number has leading zeros, except the number 0 itself, which is the single node `0`.

### Constraints

- `1 ≤ number of nodes in each list ≤ 100`
- `0 ≤ Node.val ≤ 9`
- The last node of a list is never `0` unless the list is exactly `[0]`.

## How it works

1. Delegate to `add(l1, l2, 0)` where the third parameter carries `0` or `1` into the current column.
2. **Base case:** when `l1 == null`, `l2 == null`, and `carry == 0`, there are no digits left to emit, so return `null`.
3. Sum `carry` plus whichever of `l1.val` and `l2.val` is non-null.
4. Allocate `new ListNode(sum % 10)`, recursively compute `node.next = add(l1?.next, l2?.next, sum / 10)`, and return `node`.

## Complexity

- **Time:** O(max(m, n)). One recursive call runs per digit column, plus at most one extra call if a final carry remains.
- **Space:** O(max(m, n)) extra on the call stack (up to 102 activation frames at `m, n ≤ 100`), besides the output nodes.

## Compared with the best approach

Passing `carry` as a parameter eliminates both the `dummy` head and the `tail` cursor, making the column-by-column recurrence very compact. For lists up to 100 digits the stack depth is harmless, though on arbitrarily long numbers the iterative `dummy` + `tail` loop computes the exact same nodes in O(1) auxiliary space.

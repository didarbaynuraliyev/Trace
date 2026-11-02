## How it works

1. **Base cases:** if `list1 == null`, return `list2`; if `list2 == null`, return `list1`.
2. **Pick the smaller front:** if `list1.val <= list2.val`, `list1` belongs at the head of the merged result. Recursively set `list1.next = mergeTwoLists(list1.next, list2)` and return `list1`.
3. Otherwise `list2` goes first: set `list2.next = mergeTwoLists(list1, list2.next)` and return `list2`.

## Complexity

- **Time:** O(m + n). Every recursive call consumes one node from either `list1` or `list2`, stopping as soon as one list runs out.
- **Space:** O(m + n). Each placed node adds one activation frame to the call stack (up to `m + n + 1 ≤ 101` frames at `m, n ≤ 50`).

## Compared with the best approach

This answers the follow-up in a handful of symmetrical lines with no dummy node to manage, and for tiny lists (`m, n ≤ 50`) its stack cost is negligible. On general-size lists, however, the iterative dummy-head loop performs the same comparisons in O(1) space without risking `StackOverflowError`.

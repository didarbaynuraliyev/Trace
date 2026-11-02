## How it works

1. Keep a `HashSet<ListNode>` of the nodes you have visited.
2. Walk the list from the head. Before storing a node, check whether the set already holds it.
3. If it does, the walk has come back to an earlier node, so the list loops: return `true`.
4. If the walk reaches `null`, the list has an end: return `false`.

The set holds node references, not values. `[3, 3, 3, 3]` repeats a value without looping, and the set still tells its four nodes apart.

## Complexity

- **Time:** O(n). Each node is visited and stored once, and each set lookup is O(1) on average.
- **Space:** O(n). Every node goes into the set, so 3·10⁵ entries for the longest list.

## Compared with the best approach

Both are O(n) time, and this one is the easiest to get right, so it's a fine first answer. But it remembers every node, while two pointers moving at different speeds detect the loop with no memory at all. That O(1) space is exactly what the follow-up asks for.

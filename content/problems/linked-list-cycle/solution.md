## Intuition

If the list has an end, walking it reaches `null`. If it loops, the walk goes on forever, so you need a way to notice that you are going in circles. Picture two runners on a track: if the track is a loop, the faster runner eventually laps the slower one. If the track is a straight road, the faster runner simply reaches the end first.

## Brute force: remember every node

Walk the list and store every node you visit. If you meet a node that is already stored, there is a cycle; if you reach `null`, there isn't.

- With a `HashSet<ListNode>` this is O(n) time and **O(n) space**.
- With a plain list searched linearly it becomes **O(n²)** time, which is far too slow for 3·10⁵ nodes.

Comparing values instead of nodes is wrong: `[3, 3, 3, 3]` repeats a value without having a cycle.

## Floyd's fast and slow pointers

Start `slow` and `fast` at the head. Each step, `slow` moves one node and `fast` moves two.

- **No cycle:** `fast` runs ahead and hits `null` (or a node whose `next` is `null`). Return `false`.
- **Cycle:** both pointers eventually enter the loop. From then on, measure how many nodes `fast` is behind `slow` along the loop. Each step `slow` moves one node and `fast` moves two, so that gap shrinks by exactly one: `g`, `g - 1`, …, `0`. It can never jump over `slow`, so they meet on the same node. Return `true`.

In `[5, 8, 2, 6, 1, 9]` with 9 linking back to 2, after two steps both pointers are in the loop with `fast` two nodes behind `slow`. Two more steps and they meet on 1.

## Complexity

- **Time:** O(n). `slow` enters the loop within n steps, and after that `fast` catches up in fewer steps than the loop's length.
- **Space:** O(1). Two pointers, nothing stored.

## Pitfalls

- **Check `fast.next` before `fast.next.next`.** The loop condition `fast != null && fast.next != null` guards both moves; `slow` never needs a check because it is always behind `fast`.
- **Compare nodes, not values.** `slow == fast` compares references, which is what you want; equal values don't imply the same node.
- **Move first, then compare.** Both pointers start at the head, so checking `slow == fast` before moving would report a cycle immediately.

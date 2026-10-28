## Intuition

Reversing a list doesn't move nodes; it flips every `next` arrow. The danger is that flipping `curr.next` cuts you off from the rest of the list, so remember the next node before you flip.

## Brute force: O(n) extra space

Copy the values into an array (or push the nodes on a stack) and rebuild the links backwards. It works, but uses O(n) memory for something that can be done in place.

## Iterative pointer rewiring

Walk the list with three pointers:

- `prev`: the head of the already-reversed part (starts as `null`)
- `curr`: the node being flipped
- `next`: a bookmark to the rest of the list

Each step saves `next`, points `curr.next` at `prev`, then moves both `prev` and `curr` one node forward. When `curr` falls off the end, `prev` is the new head.

## Complexity

- **Time:** O(n). Every node is visited once.
- **Space:** O(1) for the iterative version; the recursive version uses O(n) call stack.

## Pitfalls

- **Return `prev`, not `head`.** The old head is now the tail.
- **Save `next` first.** Flipping before saving loses the rest of the list.
- **Empty and single-node lists** must work without special cases; the loop simply doesn't run, or runs once.

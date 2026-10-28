## Intuition

Each group of `k` nodes is a small list sitting between two fixed neighbours: `groupPrev` (the node just before it) and `groupNext` (the node just after it). Reverse the group exactly like a whole list, then fix the two borders: `groupPrev` must point to the group's new front, and the group's new back (its old front) must point to `groupNext`.

Two details make this clean. A dummy node before `head` gives the first group a `groupPrev` too. And starting the reversal with `prev = groupNext` instead of `null` connects the back border for free.

## Brute force: O(n) extra space

Copy the nodes into an array, reverse every full block of `k` entries in the array, and relink the nodes in array order. It is simple and runs in O(n) time, but it uses O(n) extra memory. A stack of `k` nodes per group works too, with O(k) memory.

## Reverse group by group in place

Start with `groupPrev = dummy` and repeat:

1. **Check the group.** Walk `k` steps from `groupPrev`. If the list ends first, fewer than `k` nodes are left: stop, they stay as they are.
2. **Reverse it.** `groupNext = kth.next`. With `prev = groupNext` and `curr = groupPrev.next`, flip arrows until `curr == groupNext`.
3. **Reconnect.** `first = groupPrev.next` is the old front and now the group's back. Set `groupPrev.next = kth`, then move `groupPrev = first`.

For `10 → 20 → 30 → 40 → 50 → 60 → 70 → 80` with `k = 3`: the first group becomes `30 → 20 → 10 → 40…`, `groupPrev` moves to 10, the second group becomes `60 → 50 → 40 → 70…`, and only two nodes remain, so they stay put.

## Complexity

- **Time:** O(n). Every node is counted once when its group is checked and flipped once.
- **Space:** O(1). A handful of pointers; the nodes are relinked in place.

## Pitfalls

- **Check before you reverse.** Reversing first and undoing it when the group turns out short is easy to get wrong; counting `k` nodes ahead is simpler.
- **Start `prev` at `groupNext`.** With `prev = null`, the reversed group is cut off from the rest of the list.
- **Save the old front before rewiring.** After `groupPrev.next = kth` you can no longer reach it from `groupPrev`, and it is exactly the next `groupPrev`.
- **Return `dummy.next`.** The original head is no longer first whenever `k > 1`.

## Intuition

To unlink a node you need the node **before** it. Being `n` nodes from the end is a distance from `null`, so put a second pointer at that distance: if `right` is exactly `n + 1` steps ahead of `left`, then when `right` reaches `null`, `left` is the node just before the target.

## Brute force: two passes

Walk the list once to count its length `L`. The target is then node number `L - n` from the front (0-based), so walk again to node `L - n - 1` and unlink the next one, treating `L == n` (removing the head) as a special case. This is already O(L) time and O(1) space; it just reads the list twice.

## Gap of n with a placeholder head

1. Create `dummy` pointing at `head`. Start `left = dummy` and `right = head`, so `right` begins one step ahead.
2. Move `right` forward `n` times. Now it is `n + 1` steps ahead of `left`.
3. Move both one step at a time until `right` is `null`. The gap never changes.
4. `left.next` is the target, so set `left.next = left.next.next`.
5. Return `dummy.next`.

For `[7, 3, 9, 5, 2]` with `n = 2`, `right` first moves to 9, three steps ahead of the placeholder. Sliding together, `right` falls off the end when `left` is on 9, so 9 now points straight to 2 and 5 is gone.

The placeholder matters when `n` equals the length. Then `right` is already `null` after step 2, `left` never moves from `dummy`, and `dummy.next = head.next` removes the head with no special case.

## Complexity

- **Time:** O(L). `right` walks the list exactly once and `left` trails behind it.
- **Space:** O(1). Two pointers and one placeholder node.

## Pitfalls

- **Off by one in the gap.** `left` must stop on the node *before* the target, so the gap is `n + 1`, not `n`. Starting `left` on `dummy` and `right` on `head` builds in that extra step.
- **Removing the head.** Without a placeholder, `n == L` needs its own branch that returns `head.next`.
- **Return `dummy.next`, not `head`.** If the head was removed, `head` still refers to the unlinked node.

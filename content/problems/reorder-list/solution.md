## Intuition

The new order takes one node from the front, one from the back, one from the front, and so on. The front half is easy, you just walk it. The back half is needed **last node first**, which a singly linked list can't give you directly. But if you reverse the second half, its nodes come out in exactly the order you need. Then the job is to weave two lists together, one node from each at a time.

## Brute force: O(n²) time or O(n) space

- Repeatedly walk to the end to find the current last node, unlink it, and splice it in after the current front node. Each search is O(n), so the total is **O(n²)**, too slow for 10⁵ nodes.
- Or copy all nodes into an array and relink them with two indices moving inward. That is O(n) time but uses **O(n) extra space**.

## Find the middle, reverse, weave

1. **Find the middle.** Start `slow = head` and `fast = head.next`. Move `slow` one step and `fast` two steps while `fast` and `fast.next` exist. Now `slow` is the last node of the first half (for an odd length, the first half gets the extra node).
2. **Cut and reverse.** Set `second = slow.next` and `slow.next = null`, so the halves become two separate lists. Reverse `second` with the usual `prev` / `next` rewiring.
3. **Weave.** With `first = head` and `second` = the reversed half, repeat while `second != null`: save `first.next` and `second.next`, point `first.next` at `second` and `second.next` at the saved `first.next`, then advance both.

For `[10, 20, 30, 40, 50, 60]`: the halves are `10 → 20 → 30` and `40 → 50 → 60`. Reversed, the second is `60 → 50 → 40`. Weaving gives `10 → 60 → 20 → 50 → 30 → 40`.

## Complexity

- **Time:** O(n). Each of the three phases visits every node at most once.
- **Space:** O(1). Only a handful of pointers; the nodes are relinked in place.

## Pitfalls

- **Cut the list.** Without `slow.next = null`, the last node of the first half still points into the second half and the result contains a loop.
- **Save both `next` pointers before relinking.** `first.next = second` destroys the only reference to the rest of the first half.
- **Stop when `second` runs out.** The first half is never shorter than the second, so looping on `second != null` handles odd and even lengths without special cases.
- **A single node** needs no work: `fast` starts as `null`, the second half is empty and the weave loop never runs.

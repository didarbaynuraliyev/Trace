## How it works

1. **Base case:** if `head == null` or `head.next == null`, a zero- or one-node list is already reversed, so return `head`.
2. **Recurse:** call `newHead = reverseList(head.next)`. When it returns, everything after `head` is reversed and `head.next` sits at the tail of that reversed suffix.
3. **Flip at `head`:** set `head.next.next = head` to make `head.next` point back to `head`, then set `head.next = null` so `head` becomes the new tail.
4. Return `newHead` unchanged all the way up the call chain.

## Complexity

- **Time:** O(n). One recursive call visits each node and rewires one pointer on the way back out.
- **Space:** O(n). The call stack holds `n` frames at the base case—up to 5000 frames at the limit.

## Compared with the best approach

This directly answers the follow-up and expresses reversal cleanly in four lines of logic, which makes it worth knowing for interviews and functional languages. In imperative code, however, iterative pointer rewiring does the exact same flips on the way *down* the list with O(1) space and zero risk of stack overflow on long lists.

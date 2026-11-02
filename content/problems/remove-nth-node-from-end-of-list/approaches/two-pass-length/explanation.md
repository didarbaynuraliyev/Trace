## How it works

1. **Pass 1:** walk `curr` from `head` to `null` and count `length`.
2. Attach a `dummy` node before `head` and start `prev = dummy`.
3. **Pass 2:** advance `prev` exactly `length - n` times so it lands on the node immediately before the target (or stays on `dummy` when `n == length`).
4. Set `prev.next = prev.next.next` to unlink the target and return `dummy.next`.

## Complexity

- **Time:** O(L). Pass 1 visits `L` nodes and pass 2 visits `L − n` nodes, at most `2L − 1` steps total.
- **Space:** O(1). Only `dummy`, `curr`, `prev`, and two integer counters.

## Compared with the best approach

Asymptotically this ties the gap-pointer solution in both O(L) time and O(1) space, and many engineers find `length - n` easier to verify than pointer-gap offsets. The problem's follow-up specifically asks for a single pass: keeping `right` `n + 1` steps ahead of `left` finds the predecessor in one sweep, avoiding re-chasing the first `L − n` pointers across memory.

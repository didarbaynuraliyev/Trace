## How it works

1. Advance `probe` forward `k` times from `head`. If `probe` hits `null` before `k` steps, fewer than `k` nodes remain—return `head` unchanged.
2. Recursively reverse the rest of the list starting at `probe`: `prev = reverseKGroup(probe, k)`.
3. Starting `prev` at that returned head automatically links this group's new tail to the next group: run `k` steps of standard `curr.next = prev` pointer reversal from `head` and return `prev`.

## Complexity

- **Time:** O(n). Each group of `k` nodes is walked once by `probe` and once by the reversal loop.
- **Space:** O(n / k). One stack frame is pushed per full group—up to `5000` frames when `k = 1` and `n = 5000`.

## Compared with the best approach

Recursion makes inter-group stitching effortless because `reverseKGroup(probe, k)` hands back the exact pointer that the current group's old head needs to point to, eliminating `dummy` and `groupPrev` bookkeeping. However, when `k = 1` (or small relative to `n`), recursion uses O(n / k) stack memory instead of the O(1) space the follow-up asks for.

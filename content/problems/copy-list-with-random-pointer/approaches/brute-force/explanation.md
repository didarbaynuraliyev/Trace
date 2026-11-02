## How it works

1. **Pass 1:** walk `head` and build the `next`-linked chain of copies behind a `dummy` head, without setting `random`.
2. **Pass 2:** walk `curr` along the originals and `copy` along the copies in lockstep. Whenever `curr.random != null`, start two fresh cursors `scanOrig = head` and `scanCopy = dummy.next` and advance both together until `scanOrig == curr.random` (by reference, not value).
3. Assign `copy.random = scanCopy`, then advance `curr` and `copy` to the next node.

## Complexity

- **Time:** O(n²). Every non-null `random` pointer triggers a linear scan from `head`; if random targets lie near the tail on a list of `n = 2·10⁵` nodes, that takes up to `n·(n − 1) ≈ 4·10¹⁰` pointer steps.
- **Space:** O(1) extra besides the `n` output nodes.

## Compared with the best approach

It already uses O(1) extra memory and handles duplicate values properly by comparing `scanOrig != curr.random` on node identity, which makes it a clean baseline. Its flaw is rediscovering each target's copy from `head` every time. Interleaving places each copy right at `orig.next`, turning every O(n) scan into the single pointer read `curr.random.next`.

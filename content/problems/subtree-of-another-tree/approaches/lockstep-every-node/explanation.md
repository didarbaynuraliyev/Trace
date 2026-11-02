## How it works

1. If `root == null`, return `false`.
2. Test whether `root` itself starts a match using `sameTree(root, subRoot)`, which walks both trees in lockstep (`a == null && b == null` → `true`; one `null` or `a.val != b.val` → `false`; otherwise recurse on both children).
3. If `sameTree` fails, return `isSubtree(root.left, subRoot) || isSubtree(root.right, subRoot)`.

## Complexity

- **Time:** O(n · m) in the worst case—for example when both trees consist of repeated `0`s and nearly every candidate runs `sameTree` deep into `subRoot` (`2000 × 1000 = 2·10⁶` comparisons at the limits). On diverse values most candidates fail at the first node.
- **Space:** O(h) for the call stack, where `h` is the height of `root`.

## Compared with the best approach

This uses only O(h) stack space with no auxiliary arrays, and on random inputs where values rarely collide it fails fast and is very concise to write first in an interview. When inputs repeat values heavily (such as trees of all `2`s or `0`s), `sameTree` repeats overlapping work up to O(n · m), whereas preorder serialization with null markers + KMP guarantees **O(n + m)** worst-case time and directly solves the follow-up.

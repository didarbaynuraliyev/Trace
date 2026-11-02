## How it works

1. Keep a shared `next` pointer into `preorder` and pass inclusive `(lo, hi)` bounds into `inorder` instead of copying sub-arrays.
2. When `lo > hi`, the subtree is empty (`null`).
3. Otherwise read `rootVal = preorder[next++]` and scan `inorder` forward from `lo` until `inorder[mid] == rootVal`.
4. Build `root.left = build(lo, mid - 1)` first (consuming the left subtree's preorder block), then `root.right = build(mid + 1, hi)`.

## Complexity

- **Time:** O(n²) worst case, O(n log n) on a balanced tree. On a left-skewed chain where `preorder` is reversed relative to `inorder`, finding each root scans from `lo = 0` to `n − 1, n − 2, …`, totaling `n · (n − 1) / 2 ≈ 5·10⁹` comparisons at `n = 10⁵` and timing out.
- **Space:** O(h) auxiliary recursion space (up to O(n) on a chain), with zero sub-array copies.

## Compared with the best approach

Replacing `Arrays.copyOfRange` with `(lo, hi)` indices eliminates the O(n²) memory blow-up, and if you ever needed strictly O(h) extra memory on guaranteed-balanced trees, avoiding the hash map saves O(n) space. Because values are distinct and trees can be skewed, precomputing `value → inorder index` in a `HashMap` turns every scan into an O(1) lookup and guarantees O(n) time on every shape.

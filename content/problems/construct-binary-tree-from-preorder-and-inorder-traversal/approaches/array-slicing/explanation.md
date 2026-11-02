## How it works

1. If `preorder` is empty, return `null`.
2. Take `rootVal = preorder[0]` and scan `inorder` linearly to find its index `mid`.
3. Slice out four fresh arrays with `Arrays.copyOfRange`: the `mid` elements after `preorder[0]` and before `inorder[mid]` for the left child, and the remaining elements for the right child.
4. Recursively build `root.left` and `root.right` from those slices.

## Complexity

- **Time:** O(n²) in the worst case (O(n log n) when balanced), because scanning and copying a slice of length `k` takes O(k) work at every depth.
- **Space:** O(n²) in the worst case. While descending a left-skewed chain of `n = 10⁵` nodes, every active stack frame holds its own `preorder` and `inorder` copies of lengths `n, n − 1, …, 1` simultaneously—nearly `10¹⁰` ints (~40 GB), exhausting the 1 GB heap with `OutOfMemoryError` before it can even time out.

## Compared with the best approach

Slicing lets `buildTree` recurse directly on its original two-array signature without helper fields or index arithmetic, which is why textbook pseudocode often writes it this way. Replacing array copies with `(lo, hi)` bounds drops auxiliary stack memory to O(h), and adding a `HashMap` of `inorder` indices removes the linear scan too, reaching O(n) time and O(n) space.

## Intuition

The two traversals answer complementary questions:

- **preorder** says *which* node is the root: it is always the first value of a subtree's block.
- **inorder** says *what goes where*: everything left of the root's position is its left subtree, everything right of it is its right subtree.

So read the root from preorder, split inorder at that root, and repeat inside each half. Preorder lists the whole left subtree before the right one, so if the left half is built first, a single pointer walking through preorder always lands on the next root.

## Brute force

The same recursion, but finding the root in `inorder` with a linear scan (or slicing both arrays into new sub-arrays at every step). Each call can scan or copy a range as long as its subtree, so a chain-shaped tree with 10⁵ nodes costs about n²/2 = 5·10⁹ steps.

## Recursion with an index map

1. Store `value → index in inorder` in a hash map.
2. Keep `next = 0`, the position of the next root in `preorder`.
3. `build(lo, hi)` builds the subtree whose values fill `inorder[lo..hi]`:
   - If `lo > hi`, the range is empty: return `null`.
   - `rootValue = preorder[next++]`, `mid = index of rootValue`.
   - `root.left = build(lo, mid - 1)`, then `root.right = build(mid + 1, hi)`.

For `preorder = [4, 7, 9, 2, 6, 1, 5]` and `inorder = [9, 7, 6, 2, 4, 1, 5]`, 4 is the root and sits at index 4, so `[9, 7, 6, 2]` is its left subtree and `[1, 5]` its right one. The next preorder value, 7, roots the left part, and so on.

## Complexity

- **Time:** O(n). Each value becomes a root exactly once with an O(1) lookup.
- **Space:** O(n) for the map, plus O(h) recursion depth (up to O(n) for a chain).

## Pitfalls

- **Build left before right.** Preorder lists the left subtree first; swapping the two calls hands the wrong roots to each side.
- **Don't scan for the root.** A linear search in `inorder` (or copying sub-arrays) makes deep trees quadratic.
- **Ranges are inclusive.** The left part is `[lo, mid - 1]` and the right part is `[mid + 1, hi]`; an empty range is `lo > hi`.

## How it works

1. An empty subtree is a valid BST.
2. At a non-null `root`, walk its entire left subtree with `maxVal(root.left)` and reject if that maximum is `>= root.val`.
3. Walk its entire right subtree with `minVal(root.right)` and reject if that minimum is `<= root.val`.
4. Recursively call `isValidBST(root.left)` and `isValidBST(root.right)` so every lower node also enforces the rule on its own subtrees.

## Complexity

- **Time:** O(n · h), which is O(n log n) on a balanced tree and O(n²) on a skewed chain. Each node is scanned once by `maxVal` or `minVal` for every ancestor above it—about `5·10⁹` visits on a valid chain of `n = 10⁵` nodes, which times out.
- **Space:** O(h) for the recursion stack.

## Compared with the best approach

Translating the textbook definition ("every left-subtree value `< root.val <` every right-subtree value") directly into helper scans avoids the classic bug of checking only direct children, and uses `long` to stay safe at `Integer.MIN_VALUE` / `MAX_VALUE`. Its flaw is throwing away everything `maxVal` and `minVal` just learned. Passing a shrinking `(low, high)` interval down the tree enforces the exact same ancestor constraints in a single O(n) pass.

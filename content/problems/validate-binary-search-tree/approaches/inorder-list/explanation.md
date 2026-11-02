## How it works

1. Perform an in-order traversal (`left`, `node`, `right`), appending every `node.val` to `values`.
2. Scan `values` from index `1` to `values.size() - 1`. If `values.get(i) <= values.get(i - 1)` at any adjacent pair, return `false`; otherwise return `true`.

## Complexity

- **Time:** O(n). The in-order traversal visits all `n` nodes and the array scan checks at most `n − 1` adjacent pairs.
- **Space:** O(n) for the `values` list (up to `10⁵` boxed `Integer`s), plus O(h) for the recursion stack.

## Compared with the best approach

Reducing BST validation to "is the in-order array strictly sorted?" is clean, avoids `Integer.MIN_VALUE` / `MAX_VALUE` sentinel pitfalls entirely, and runs in linear time. However, it allocates an O(n) list and always walks the entire tree even if the very first left branch already fails. The best approach passes `(low, high)` `long` bounds down the recursion, using O(h) space and stopping at the first violation.

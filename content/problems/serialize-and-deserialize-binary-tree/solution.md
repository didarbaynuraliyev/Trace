## Intuition

One traversal of values is not enough to pin down a tree's shape: the preorder `6, 3, 5` fits several different trees. The ambiguity disappears if the traversal also records **where children are missing**. With a marker such as `#` for every `null`, a preorder listing describes exactly one tree, and the reader can rebuild it with the same recursion the writer used.

## Preorder with null markers

**serialize(node):**

1. If `node` is `null`, append `#,` and stop.
2. Append `node.val` and a comma to a `StringBuilder`.
3. Serialize `node.left`, then `node.right`.

For `[6, 3, 8, null, 5, 7]` this gives `6,3,#,5,#,#,8,7,#,#,#,`.

**deserialize(data):** split on commas and keep the tokens in a queue. `read()` takes the next token. A `#` means "no node here" and returns `null`. A number becomes a new node; its left subtree is read next, then its right subtree. The reader consumes tokens in exactly the order the writer produced them, so each `#` tells it precisely where a branch ends.

## Complexity

- **Time:** O(n) for each method. Each node and each `null` child produces and consumes one token.
- **Space:** O(n) for the string and the token queue, plus O(h) recursion.

## Pitfalls

- **Don't drop the null markers.** Without them, a missing left child and a missing right child look the same, and you would need two traversals (with distinct values) to recover the shape.
- **Use a separator.** Values can be negative and have several digits, so tokens need a delimiter.
- **Avoid quadratic string building.** Use a `StringBuilder` rather than `s += token`, and read tokens with a queue or an index instead of repeatedly cutting the string.

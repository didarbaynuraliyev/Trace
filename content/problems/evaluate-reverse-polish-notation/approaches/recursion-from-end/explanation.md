## How it works

Postfix is a post-order traversal (`left, right, root`), so reading `tokens` from the end (`index = tokens.length - 1`) visits `root`, then `right`, then `left`:

1. Read `token = tokens[index--]`.
2. If `token` is a number, parse and return it.
3. If `token` is an operator, recursively evaluate `right = eval(tokens)`, then `left = eval(tokens)`, and return `left op right`.

## Complexity

- **Time:** O(n). `index` steps through each token exactly once.
- **Space:** O(n) on the JVM call stack. Left-skewed expressions or right-nested chains reach recursion depth O(n) (up to `5000` frames at `n = 10⁴`).

## Compared with the best approach

Recursion from the end uses the call stack in place of an explicit `ArrayDeque`, matching O(n) time and O(n) space, and makes the expression-tree structure of RPN transparent. An explicit operand stack wins in production because it processes tokens left-to-right as a stream (without needing the whole array in memory up front), keeps state off a mutable field `index`, and avoids deep JVM stack frames.

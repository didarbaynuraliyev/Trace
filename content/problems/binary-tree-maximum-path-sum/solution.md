## Intuition

Every path has one highest node, its **peak**. From the peak the path goes down into the left subtree, down into the right subtree, both, or neither. So the best path peaking at a node is

`node.val + (best downward path from the left child) + (best downward path from the right child)`,

where a negative branch is better left out (counted as 0). One post-order pass can compute the downward bests bottom-up and score every node as a peak along the way.

The catch is that a node must give its parent a *different* number from the one it scores. The parent can only continue the path down **one** side, so a node reports `node.val + max(left, right)`, never both sides.

## Brute force

For each node as a peak, run a fresh DFS into each of its subtrees to find the best downward path. That is O(n) per node and O(n²) overall, about 5·10⁹ steps for a chain of 10⁵ nodes.

## Post-order DFS with a global best

```
gain(node):
    if node is null: return 0
    left  = max(0, gain(node.left))
    right = max(0, gain(node.right))
    best  = max(best, node.val + left + right)
    return node.val + max(left, right)
```

For `[-4, 2, 3, 7, 8, -5]`: the leaves report 7, 8 and -5. Node 2 scores the peak path 7 + 2 + 8 = 17 and reports 2 + 8 = 10. Node 3 drops its -5 child, scores 3 and reports 3. The root scores -4 + 10 + 3 = 9, which loses to 17.

## Complexity

- **Time:** O(n). Each node is visited once.
- **Space:** O(h) for the recursion, where `h` is the height.

## Pitfalls

- **Return one branch, score two.** Returning `node.val + left + right` builds paths that fork, which aren't paths.
- **Clamp negative gains to 0,** but never clamp the node's own value: a path must contain at least one node.
- **Start `best` at `Integer.MIN_VALUE`,** not 0. In `[-3, -1, -7]` the answer is -1.

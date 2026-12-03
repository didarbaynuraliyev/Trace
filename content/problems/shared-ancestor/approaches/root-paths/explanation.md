## How it works

1. `findPath(root, p, toP)` is a depth-first search that adds each node to `path` on the way down and removes it again when the target isn't below it. When it reaches `p`, `toP` holds every node from the root to `p`.
2. Do the same for `q` to get `toQ`.
3. Both paths start at the root. Walk them side by side while they hold the same node. The last node they share is the answer.

## Complexity

- **Time:** O(n). Each search visits every node at most once, so about 2n visits in the worst case.
- **Space:** O(h) for the two paths and the recursion, where h reaches 10⁵ on a single path.

## Compared with the best approach

It's the easiest version to explain: "write down both routes from the root and see where they part". But it searches the tree twice, and the second search repeats most of the first one's work. The post-order walk answers in one pass, because each call reports what it found and the node where both targets meet recognises itself.

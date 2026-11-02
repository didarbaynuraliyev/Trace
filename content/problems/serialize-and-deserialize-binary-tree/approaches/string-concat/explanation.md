## How it works

1. Walk the tree in preorder (`node`, `left`, `right`), appending each value or `#` marker to a `String` field via `serialized += ...`.
2. In `deserialize`, split the comma-separated string into a `Deque<String>` and rebuild the tree recursively in the exact same preorder sequence.

## Complexity

- **Time:** O(n²) for `serialize` and O(n) for `deserialize`. Java `String`s are immutable, so each of the `2n + 1` concatenations in `serialized += ...` copies the entire prefix built so far—roughly `10¹¹` character copies at `n = 10⁵`, which hits the time limit.
- **Space:** O(n) for the final string and token queue (plus O(h) recursion stack), alongside gigabytes of short-lived garbage `String` objects.

## Compared with the best approach

The preorder format and `deserialize` logic are already optimal; the entire bottleneck is one operator (`+=` on a `String` across recursive calls instead of `StringBuilder.append`). Replacing `serialized += ...` with a shared `StringBuilder` amortizes appends to O(1) per character and drops total runtime from O(n²) to O(n).

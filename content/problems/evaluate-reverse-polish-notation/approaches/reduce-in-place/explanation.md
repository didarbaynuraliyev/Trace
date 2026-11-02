## How it works

Copy `tokens` into a mutable `ArrayList<String>` `list`. While `list.size() > 1`, scan from index `0` until hitting the first operator at index `i`, evaluate `list.get(i - 2)` and `list.get(i - 1)`, overwrite `i - 2` with the result, remove slots `i` and `i - 1`, and restart from the beginning.

## Complexity

- **Time:** O(n²). There are `(n − 1)/2` operators; each reduction scans from index `0` and shifts up to `n` trailing elements in the `ArrayList`—up to `~2.5·10⁷` steps at `n = 10⁴`.
- **Space:** O(n) for `list`.

## Compared with the best approach

Reducing triples in place mirrors how people evaluate postfix expressions by hand on a whiteboard, so it's intuitive to trace. However, restarting at index `0` re-reads earlier operands and `ArrayList.remove` shifts everything after `i`; pushing operands onto a stack keeps the cursor moving strictly forward in O(n) time.

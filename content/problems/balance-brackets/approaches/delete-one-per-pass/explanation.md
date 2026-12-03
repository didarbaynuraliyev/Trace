## How it works

1. Copy `text` into a `StringBuilder current`.
2. `findStray` scans `current` from index 0 with a counter `open`. The first `)` met while `open == 0` is stray, so it returns that index. If the scan ends with `open > 0`, some `(` is never closed, so it returns the last `(` (`lastIndexOf`). Otherwise it returns -1.
3. While `findStray` reports an index, delete that character and call `findStray` again.

For `x)(y))(` it takes four passes: one finds the `)` at index 1, the next finds the second stray `)`, the third ends with one `(` open and removes the last one, and the fourth finds nothing.

## Complexity

- **Time:** O(n²). Every deletion is followed by a fresh scan from the start. A text of 2·10⁵ characters with about 5·10⁴ unclosed `(` needs 5·10⁴ full scans, roughly 10¹⁰ character reads.
- **Space:** O(n) for the copy.

## Compared with the best approach

One scan already sees every stray `)` and ends with the exact number of unclosed `(`, but this approach uses only the first thing it finds and then starts over. The best approach keeps the counts from a single pass and deletes everything in one rebuild. Repeated deletion is still a fine way to discover the rule on paper with a short example.

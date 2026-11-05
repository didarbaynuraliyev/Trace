## How it works

1. Scan the board. For every `'O'`, call `reachesEdge(r, c)`.
2. `reachesEdge` runs a BFS from `(r, c)` with a new `seen` array. It returns `true` as soon as it takes a cell on the outer edge off the queue, and `false` if the queue runs dry first.
3. When it returns `false`, set `capture[r][c] = true`. Nothing is flipped yet, so every later search still sees the original board.
4. A second pass turns every cell marked in `capture` into `'X'`.

## Complexity

- **Time:** O((m·n)²). A fenced region of k cells is searched once from each of its k cells, k² steps, and every search also clears a fresh m·n `seen` array. The 200 × 200 stress test has one fenced block of 39,204 O's, so about 1.5·10⁹ steps.
- **Space:** O(m·n) for `capture`, the `seen` array and the queue.

## Compared with the best approach

It asks the question exactly as the statement poses it, one O at a time, so it's easy to trust. But it never shares an answer: cells of the same region get the same answer over and over, and a fenced region is the worst case, because no search can stop early. The best approach turns the question around. One flood from the edge marks every O that can escape, so each cell is handled a constant number of times and a fenced region is never searched at all.

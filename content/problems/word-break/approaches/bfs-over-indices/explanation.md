## How it works

1. Think of the cut points 0 … n as nodes, and of a word `s[start..end)` as an edge from `start` to `end`. The string can be split exactly when cut point `n` can be reached from 0.
2. Breadth-first search from 0: take `start` from the queue and try every `end` up to `start + maxLen`. If `end` isn't `seen` yet and `s.substring(start, end)` is in the `words` set, mark it seen and queue it.
3. Return true when `n` comes out of the queue, or false when the queue runs dry.

## Complexity

- **Time:** O(n · L²). Each cut point is expanded once and tries at most `L` ends, and each substring costs O(L) to build and hash.
- **Space:** O(n + D) for `seen`, the queue and the hash set.

## Compared with the best approach

It ties with the table on time and space, and it only ever expands cut points that are actually reachable. The table is kept as Best because the queue and the `seen` array are bookkeeping it doesn't need: every word moves the cut forward, so scanning the cut points from left to right already handles each one after all the cut points that lead to it. The table also turns into a count of the possible splits by storing numbers instead of booleans, which a BFS can't do. Thinking of the problem as reachability is still a useful way to see why the table works.

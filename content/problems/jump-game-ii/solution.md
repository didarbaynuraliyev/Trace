## Intuition

Treat indices as nodes of a graph, with an edge from `i` to every index `i + 1 … i + nums[i]`. The fewest jumps to the last index is a shortest path, which BFS finds level by level: level `k` is the set of indices whose shortest route needs exactly `k` jumps.

Here the levels have a special shape. A jump may be shorter than the maximum, so everything reachable within `k` jumps is a block starting at index 0. That makes each level a **contiguous window** `left..right`, sitting right after the previous one. A window is described by two numbers, so the BFS needs no queue and no visited array.

## Brute force

Let `dp[j]` be the fewest jumps to reach `j`. For each `j`, look at every earlier `i` with `i + nums[i] ≥ j` and take `dp[i] + 1`. That is **O(n²)** time and O(n) space, too slow for `n = 2·10⁵`. Pushing every landing spot into a BFS queue has the same problem when jumps are long.

## BFS by windows

1. Start with the window `left = right = 0` and `jumps = 0`.
2. While `right` is before the last index, scan `i = left … right` and compute `farthest = max(i + nums[i])`.
3. The next window is `right + 1 … farthest`, and `jumps` grows by one.
4. As soon as the window contains the last index, `jumps` is the answer.

**Why not committing to a landing spot is safe.** The algorithm never decides which index of a window you actually land on, and doesn't need to. Every index in the window costs the same number of jumps, so the next window is the union of what *all* of them can reach. Any real route has to pass through each window in turn, because it can't reach level `k + 1` without being somewhere in level `k` first. So the first window that contains the last index gives the minimum.

**Why "always jump farthest" fails.** In `[3, 1, 4, 1, 1, 1, 2]` the longest first jump lands on index 3, which only reaches 4, and the route then needs four jumps. The window scan sees all of indices 1 to 3 at once and finds that index 2 reaches the end in one more jump: two jumps in total.

## Complexity

- **Time:** O(n). Windows don't overlap, so each index is scanned exactly once.
- **Space:** O(1), four integers.

## Pitfalls

- **Loop while `right < n - 1`, not `right < n`.** You stop as soon as the window touches the last index. For `[0]` the answer is 0 and the loop body never runs.
- **The next window starts at `right + 1`.** Rescanning from index 0 every level still gives the right answer, but on inputs like all ones it becomes O(n²).
- **The reachability guarantee matters.** If the end were unreachable, `farthest` would stay at `right` and the loop would never finish. Here the input promises it is reachable.

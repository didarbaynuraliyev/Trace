## How it works

1. Choose every starting bar `left` from `0` to `n - 1` and initialize `minHeight = heights[left]`.
2. Extend `right` from `left` to `n - 1`, updating `minHeight = Math.min(minHeight, heights[right])` in O(1) at each step instead of rescanning the span from scratch.
3. Measure `minHeight * (right - left + 1)` for every `(left, right)` pair and track the maximum `best`.

## Complexity

- **Time:** O(n²). There are `n·(n + 1)/2` spans—about `2·10¹⁰` iterations at `n = 2·10⁵`.
- **Space:** O(1) auxiliary memory.

## Compared with the best approach

Even with a running minimum, brute force re-discovers the same height bottlenecks from every `left` and keeps extending right long after a short bar caps `minHeight`. The monotonic stack flips the question—each bar serves as the shortest bar of its own widest valid span once—cutting the runtime from O(n²) to O(n). Brute force is still useful as a 10-line reference oracle on small random histograms when testing a stack implementation.

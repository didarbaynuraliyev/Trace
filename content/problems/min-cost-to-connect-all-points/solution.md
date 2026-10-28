## Intuition

The cheapest network never contains a cycle: dropping any link on a cycle keeps everything connected and saves money. So the answer is a tree with `n - 1` links, a **minimum spanning tree** of the complete graph whose edge weights are Manhattan distances.

Grow that tree one point at a time. Split the points into "in the tree" and "outside". Some link must cross between the two groups, and the cheapest crossing link is always part of an optimal tree. If an optimal tree used a different crossing link instead, swapping it for the cheaper one would not cost more.

## Brute force

Each step, scan every pair of an inside point and an outside point to find the cheapest crossing link. That is up to `n²/4` pairs per step and `n` steps, so **O(n³)**: about 3 seconds for 2000 points.

Kruskal's algorithm (sort all `n²/2` links, then join with union-find) is correct and runs in **O(n² log n)** time, but it also needs **O(n²)** memory for the link list.

## Prim's algorithm with an array

Instead of rescanning pairs, remember for every outside point the cheapest link it has into the tree, in `best[i]`.

1. `best[0] = 0`, every other entry ∞.
2. Repeat `n` times:
   - Scan the outside points and pick the one with the smallest `best`. Add it to the tree and add `best[pick]` to the total.
   - For every outside point `i`, compute its distance to `pick` and lower `best[i]` if that is cheaper. The new point is the only thing that changed, so it is the only new link to check.
3. Return the total.

In the first example point 4 starts with `best = 5` (its link to point 0). When point 1 joins, it is only 3 away, so `best[4]` drops to 3, and point 4 joins next through that link.

A binary heap would make each pick O(log n) but would hold up to `n²` links. On a complete graph the plain array is both simpler and faster.

## Complexity

- **Time:** O(n²). Each of the `n` rounds scans all points twice.
- **Space:** O(n) for `best` and the in-tree flags. The links are computed on the fly, never stored.

## Pitfalls

- **Start with `best[0] = 0`,** not ∞, or the first pick never happens. Its cost of 0 adds nothing to the total.
- **Skip points already in the tree** when lowering `best`, or a tree point may be picked again.
- **Don't build all links** when `n` is large: `n²/2` int arrays are slow to allocate and sort.
- **One point** needs no links: the answer is 0.

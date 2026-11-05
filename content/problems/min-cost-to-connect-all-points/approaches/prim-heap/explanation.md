## How it works

1. Push `{0, 0}`: point 0 can join for free.
2. Pop the cheapest entry `{cost, point}`. If `point` is already in the tree, the entry is stale: skip it.
3. Otherwise add `point` to the tree and `cost` to `total`, then push `{distance, i}` for every outside point `i`.
4. Repeat until all `n` points are in the tree.

## Complexity

- **Time:** O(n² log n). Every point that joins pushes one entry per outside point: n(n − 1)/2 ≈ 2·10⁶ pushes at n = 2000, each O(log n).
- **Space:** O(n²). An outside point's entries stay in the heap until that point joins, so the heap grows to almost all 2·10⁶ entries.

## Compared with the best approach

This is Prim's algorithm as it's usually taught, and it's accepted comfortably. But on a complete graph it stores a link for every pair: an outside point collects one entry per tree point although only the cheapest one matters, so most entries come out stale or never come out at all (the red entries in the animation). Prim's array keeps exactly that cheapest number in `best[i]`, so it needs O(n) memory and no heap. When each point has only a few links (a sparse graph), the heap version is the better one.

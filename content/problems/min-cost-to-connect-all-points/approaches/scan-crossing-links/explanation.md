## How it works

1. Point 0 starts the tree: `inTree[0] = true`.
2. Each of the `n − 1` steps resets `cheapest` and scans every pair `(a, b)` with `a` in the tree and `b` outside, computing `distance(points[a], points[b])`.
3. The closest pair wins: `pick` joins the tree and `cheapest` is added to `total`.
4. The next step starts from scratch and measures every crossing pair again, although only the pairs with the point that just joined are new.

## Complexity

- **Time:** O(n³). Step k measures k·(n − k) pairs, (n³ − n)/6 in total: about 1.3·10⁹ distances at n = 2000, inside loops that run about 4·10⁹ times.
- **Space:** O(n) for `inTree`.

## Compared with the best approach

It applies the key rule literally: the cheapest link leaving the tree is always safe to take. But from one step to the next only one point moves into the tree, so every pair that doesn't involve it gives the same distance as last time (the red pairs in the animation). Prim's array remembers each outside point's cheapest link in `best[i]` and measures only the pairs with the new point, n(n − 1)/2 ≈ 2·10⁶ distances in total. This version is fine for a few dozen points, or as the first step toward that idea.

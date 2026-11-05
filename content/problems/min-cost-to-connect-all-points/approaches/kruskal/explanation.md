## How it works

1. Build `links`: one `{cost, a, b}` array for every pair of points, n(n − 1)/2 of them.
2. Sort `links` by cost, cheapest first.
3. Put every point in a group of its own: `parent[i] = i`. `find` follows parent pointers to a group's root and halves the path on the way.
4. Walk the sorted links. If the two ends have different roots, the link joins two groups: take it, add its cost to `total` and hang one root under the other. If they share a root, the link would close a cycle, so skip it.
5. Stop as soon as `used == n − 1` links are taken.

## Complexity

- **Time:** O(n² log n). Sorting the n²/2 links dominates: about 2·10⁶ links and 4·10⁷ comparisons at n = 2000. The union-find work is close to linear.
- **Space:** O(n²) for the link list: 2·10⁶ small arrays, about 70 MB at n = 2000.

## Compared with the best approach

Kruskal is the classic choice for a sparse graph whose edges are already given as a list. Here every pair of points is a possible link, so it first has to create and sort all n²/2 of them, and the walk usually stops long before the end of the sorted list. It's accepted, but in the judge it runs more than ten times slower than Prim's array, which measures each needed pair once and keeps O(n) memory. Reach for Kruskal when the candidate links are few, or when they arrive already sorted.

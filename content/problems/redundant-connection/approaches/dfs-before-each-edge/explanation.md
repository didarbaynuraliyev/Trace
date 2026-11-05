## How it works

1. Start with an empty neighbour list for every node in `neighbors`.
2. Go through the edges in order. Before adding `[a, b]`, call `connected(neighbors, a, b, new HashSet<>())`: a depth-first search from `a` over the edges added so far, with its own `seen` set.
3. If the search reaches `b`, a path between the two ends already exists, so this edge closes the cycle: return it. As with union-find, the first edge that closes the cycle is the last cycle edge in the list.
4. Otherwise store the edge in both lists and move on. The next edge starts a brand-new search.

## Complexity

- **Time:** O(n²). Each of the `n` searches can walk the whole graph built so far. When the edges form a chain of 10⁵ nodes and the extra edge comes last, the search before edge `i` walks all `i` nodes of the chain: about 5·10⁹ visits.
- **Space:** O(n) for the lists, one search's `seen` set and a call stack as deep as the longest path.

## Compared with the best approach

It answers the question directly ("are these two ends already connected?"), so it's the natural first idea. The waste is that every search forgets what the earlier ones found and walks the same nodes again: the red nodes in the animation. Union-find keeps the answer to "which group is this node in?" between edges, so each check costs two near-constant finds. Going backward instead (drop one edge at a time and check whether the rest is still connected) is just as slow, O(n²). This version is fine for a few hundred edges, or when the graph already comes as adjacency lists.

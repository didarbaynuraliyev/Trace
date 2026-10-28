## Intuition

A tree with one extra edge contains exactly one cycle, and removing any edge of that cycle gives back a tree. We need the cycle edge that comes last in the list.

Replay the edges in order. As long as every edge joins two nodes that were not yet connected, the graph stays a forest. The first edge whose ends are *already* connected is the one that completes the cycle. Every other edge on the cycle had to be present already for that path to exist, so they all come earlier in the list. The first edge that closes a cycle is therefore exactly the last cycle edge, which is the answer.

## Brute force

Two natural versions, both **O(n²)**:

- Go forward, and before adding each edge run a DFS to check whether its ends are already connected. Each search can walk the whole graph built so far.
- Go backward, removing one edge at a time and checking with a DFS whether the rest is still connected.

With 10⁵ edges, a long chain makes either version take billions of steps.

## Union-find

1. Give every node `parent[x] = x`, so each node is the root of its own group.
2. For each edge `[a, b]` in order, find the roots of `a` and `b`.
3. If the roots are equal, `a` and `b` are already connected: return `[a, b]`.
4. Otherwise merge the groups, hanging the lower-rank root under the higher-rank one.

In the first example `2–4`, `1–3` and `3–4` merge `{1, 2, 3, 4}` into one group, and `4–5` adds `5`. During that last find, `4` is compressed to point straight at the root `1`. Then `1–2` arrives: both ends lead to root `1`, so it closes the cycle `1–3–4–2` and is returned.

## Complexity

- **Time:** O(n·α(n)). α, the inverse Ackermann function, stays below 5 for any input you could store, so this is linear in practice.
- **Space:** O(n) for `parent` and `rank`.

## Pitfalls

- **Return the edge as given.** Keep its original orientation `[a, b]`, not a sorted or swapped version.
- **Nodes are numbered from 1.** Size the arrays `n + 1` or shift every label down by one.
- **"Last in the list" is automatic.** There's no need to collect all cycle edges and pick one: the first edge that fails to merge is the right answer.
- **Compare roots, not parents.** Nodes in one group can have different direct parents.

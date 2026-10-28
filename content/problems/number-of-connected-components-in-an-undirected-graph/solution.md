## Intuition

With no edges, every node is its own component, so there are `n`. Now add the edges one at a time. An edge between two different components fuses them into one, so the count drops by exactly one. An edge inside a single component changes nothing. The answer is therefore `n` minus the number of edges that joined two different components. All we need is a fast way to ask "are these two nodes already in the same component?" while edges keep arriving.

## Brute force: search without an adjacency list

Start a search from each node that hasn't been seen yet, and count the searches. If you find a node's neighbours by scanning the whole edge list every time, each step of the search costs O(e), so the total is **O(n·e)**. With 10⁵ nodes and 10⁵ edges that is 10¹⁰ steps. (Building an adjacency list first turns the same idea into an O(n + e) solution.)

## Union-find with path compression and union by rank

1. Give every node `parent[x] = x`: each node is the root of its own group. Set `components = n`.
2. For each edge `[a, b]`, find the root of `a` and the root of `b` by following parent pointers.
3. Same root: the nodes were already connected, so skip the edge.
4. Different roots: point one root at the other and decrement `components`.
5. Return `components`.

Two tricks keep the trees shallow:

- **Union by rank.** Each root stores a rank, a bound on its tree's height. The lower-rank root goes under the higher one, so merging never makes a tree taller unless both ranks are equal.
- **Path compression.** After `find(x)` reaches the root, every node on the way is pointed straight at it.

In the first example the edge `3–0` arrives after `0–1`, `2–3` and `1–2` have already merged those four nodes. `find(3)` walks `3 → 2 → 0`, compresses `3` to point straight at `0`, and finds the same root as `0`, so the count stays at 3.

## Complexity

- **Time:** O(n + e·α(n)). α is the inverse Ackermann function, which stays below 5 for any input you could store, so this is linear in practice.
- **Space:** O(n) for `parent` and `rank`.

## Pitfalls

- **Isolated nodes count.** A node that appears in no edge is still a component, which is why the count starts at `n` rather than at 0.
- **Compare roots, not parents.** Two nodes can have different parents and still share a root.
- **Only decrement on a real merge.** An edge between two nodes of the same component must not lower the count.
- **Skipping both optimisations** can create a chain of 10⁵ parent pointers, making each find slow and a recursive find overflow the stack.

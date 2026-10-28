## Intuition

A deep copy needs exactly one new node for every original node. Every edge `a – b` then has to become a link between the copy of `a` and the copy of `b`. The hard part is that you meet the same node many times, once through each of its edges, and cycles bring you back to nodes you have already seen. A hash map from original node to copy settles both: it tells you whether a node was copied already, and it hands you that copy when you need to link to it.

## Brute force: copy as you walk

The obvious first attempt creates a new node every time the walk reaches one. In the first example node 5 is reached from both 1 and 2, so it would be copied twice. Copies of `2` would then point at a different `5′` than copies of `1` do. Worse, the ring `1-2-3-4-5-1` makes the walk come back to 1 and keep copying forever. Searching a list of copies made so far fixes the duplicates but costs O(V) per lookup, which is **O(V·(V + E))** overall.

## BFS with an original → copy map

1. If `node` is `null`, return `null`.
2. Create the copy of `node`, store `node → copy` in `copies` and add `node` to a queue.
3. Take `cur` from the queue. For each `neighbor` of `cur`:
   - If `neighbor` is not in `copies`, create its copy, store it, and queue `neighbor` so its own links get built later.
   - Append `copies.get(neighbor)` to `copies.get(cur).neighbors`.
4. When the queue is empty, return `copies.get(node)`.

Every node is queued once, right after it is copied, and every neighbour list is walked once. Because links are appended in the original order, each copy lists its neighbours in the same order as its original.

## Complexity

- **Time:** O(V + E). Each node is copied and dequeued once, and each adjacency entry is processed once.
- **Space:** O(V) for the map and the queue, not counting the clone itself.

## Pitfalls

- **Check the map before creating a node.** Creating first and checking later leads to duplicate copies and endless loops on cycles.
- **Link to the copy, never to the original.** `copies.get(cur).neighbors.add(neighbor)` would quietly mix the two graphs together.
- **Handle `null`.** An empty graph has no node to copy.
- **DFS works too.** A recursive `clone(n)` that checks the map first, stores the new copy *before* recursing into the neighbours, and then fills in the links is equally correct.

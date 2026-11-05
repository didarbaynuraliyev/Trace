## How it works

1. Keep two plain lists instead of a map: `originals` and `copies`, where `copies.get(i)` is the copy of `originals.get(i)`. Start with `node` and its new copy at index 0, and queue `node`.
2. Take `current` from the queue and find its copy with `originals.indexOf(current)`.
3. For each `neighbor`, call `originals.indexOf(neighbor)`. If it returns `-1`, the neighbour has no copy yet: append it and its new copy to the lists and queue it.
4. Append `copies.get(index)` to `currentCopy.neighbors`, then return `copies.get(0)` when the queue is empty.

The lists are what stop the copy from going wrong. Creating a fresh node every time the walk reaches one would copy a shared neighbour twice, and the cycle in the first example would send the walk round and round forever.

## Complexity

- **Time:** O(V·(V + E)). Every `indexOf` compares against up to V stored originals, once per dequeued node and once per neighbour entry. On a complete graph of 100 nodes that is about 5·10⁵ comparisons for 9,900 neighbour entries.
- **Space:** O(V) for the two lists and the queue.

## Compared with the best approach

It's the same breadth-first walk as the best approach, with the hash map swapped for a list search. That swap makes every lookup O(V) instead of O(1), and a miss always costs a full scan. With at most 100 nodes it's still accepted, but the work grows quadratically. A plain list is only reasonable when the graph is tiny, or when nodes can't be hashed and you have nothing better.

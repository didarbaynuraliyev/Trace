## Intuition

Draw an arrow `b → a` for every pair `[a, b]`. A valid order lists every course after all the courses that point into it, which is a topological order of this graph. A course with no incoming arrows can always go next. Placing it removes its outgoing arrows, which may leave new courses with nothing to wait for. If the graph has a cycle, the courses on it never run out of incoming arrows, so they can never be placed.

## Brute force: rescan for a free course

Repeatedly scan all unplaced courses for one whose prerequisites are all placed, append it, and scan again. Each scan costs O(V + E) and there are V of them, so this is **O(V·(V + E))**. With 10⁵ courses in a long chain, every scan has to walk almost the whole list before it finds the next free course.

## Kahn's algorithm with a recorded order

1. Build adjacency lists `unlocks[b]` and the count `indegree[a]` of prerequisites for each course.
2. Queue every course whose count is 0, in index order.
3. Take the course at the front of the queue and write it into `order`. For each course it unlocks, decrement the count, and queue the course when the count reaches 0.
4. When the queue is empty, check how many courses were placed. All of them means `order` is valid. Fewer means the rest are stuck on a cycle, so return an empty array.

In the first example only `0` starts free. Placing it frees `3`, placing `3` frees both `1` and `2`, and `4` is freed only after both of those are placed. The result is `[0, 3, 1, 2, 4]`.

## Complexity

- **Time:** O(V + E). Every course enters the queue at most once and every pair is relaxed once.
- **Space:** O(V + E) for the adjacency lists, the counts, the queue and the answer.

## Pitfalls

- **Edge direction:** `[a, b]` means `b` comes first. Store `a` in `unlocks[b]` and count it in `indegree[a]`.
- **Return an empty array on a cycle**, not the partial order you built.
- **Many answers are valid.** A queue, a stack, or a DFS post-order reversed all give correct orders, they just may differ from each other.
- **DFS alternative:** a three-colour DFS (unvisited, in progress, done) that appends each course after all of its prerequisites also works. It needs the in-progress colour to detect cycles.

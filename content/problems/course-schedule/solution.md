## Intuition

Courses and prerequisites form a directed graph with an edge `b → a` for "b unlocks a". Every course can be finished exactly when that graph has no cycle, because a cycle is a group of courses that are all waiting on each other.

## Brute force: repeated scans

Repeatedly scan all courses for one whose prerequisites are all done, take it, and scan again. Each scan is O(V + E) and you may need V of them, so this is O(V·(V + E)). With 10⁵ courses that's far too slow.

## Kahn's algorithm (BFS topological sort)

1. Build adjacency lists `unlocks[b]` and count `indegree[a]`, the number of unfinished prerequisites of `a`.
2. Queue every course with indegree 0. These can be taken right away.
3. Take courses from the queue. For each course it unlocks, decrement that course's indegree, and queue it when the count reaches 0.
4. Count the courses taken. If the count is `numCourses`, there is no cycle.

Courses on a cycle keep an indegree of at least 1 forever, so they never enter the queue.

## Complexity

- **Time:** O(V + E). Each course is queued once and each edge is relaxed once.
- **Space:** O(V + E) for the adjacency lists, the indegree array and the queue.

## Pitfalls

- **Edge direction:** `[a, b]` means `b` comes first, so the edge is `b → a` and it increments `indegree[a]`.
- **Duplicate pairs** are fine because both the edge and the indegree are counted twice.
- **A self-loop `[a, a]`** is a cycle of length one and must return `false`.
- **DFS with three colors** (unvisited, visiting, done) is an equally good alternative; a plain visited set can't tell a cycle apart from a shared descendant.

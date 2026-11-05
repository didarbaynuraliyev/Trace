## How it works

1. Count `indegree[a]`, the number of prerequisites of each course, but build no `unlocks` lists.
2. Queue every course whose count is 0, in index order.
3. Take the course at the front of the queue and write it into `order`. To find the courses it counts towards, read the whole `prerequisites` list and act on every pair `[a, course]`: decrement `indegree[a]`, and queue `a` when it reaches 0.
4. When the queue is empty, return `order` if all `numCourses` courses were placed, or an empty array if some are stuck on a cycle.

It places courses in exactly the same order as the best approach, because reading the pairs that start at `course` in input order is what `unlocks[course]` would have listed.

## Complexity

- **Time:** O(V·E). Each of the V courses taken reads all E pairs: 2·10¹⁰ pair checks with 10⁵ courses and 2·10⁵ pairs.
- **Space:** O(V) for `indegree`, the queue and `order`. It saves the O(E) lists.

## Compared with the best approach

Skipping the adjacency lists saves O(E) memory but turns "which courses does this one unlock?" from a list lookup into a search of every pair, so almost every check is wasted. Building `unlocks` once costs O(E) and makes the whole run O(V + E). The other classic brute force, rescanning all unplaced courses for one whose prerequisites are all placed, is just as slow at O(V·(V + E)). Either is fine for a handful of courses, never for 10⁵.

## How it works

1. Build the same `unlocks[b]` lists as Kahn's algorithm.
2. Every course has a `state`: new (0), `VISITING` or `DONE`. Call `hasCycle(course)` for every course in turn.
3. `hasCycle` marks the course `VISITING`, then follows every course it unlocks. If the search reaches a course that is still `VISITING`, it has come back around to the current path: a cycle, so return `true` all the way up.
4. When everything a course unlocks has been checked without finding a cycle, mark it `DONE`. A later search that reaches a `DONE` course stops there at once.

Two colours aren't enough. In the first example both `1` and `2` unlock `3`. With a single "visited" flag, reaching `3` again from `2` would look exactly like a cycle.

## Complexity

- **Time:** O(V + E). Each course turns `VISITING` and then `DONE` once, and each pair is followed once.
- **Space:** O(V + E) for the lists and `state`, plus a call stack as deep as the longest chain of courses: 10⁵ calls for a chain of 10⁵ courses.

## Compared with the best approach

A tie on time and space. Kahn's algorithm stays the best because it is iterative, so a 10⁵-long chain needs no deep recursion (here the judge gives a 256 MB stack, but with Java's default stack a recursion that deep overflows), and it needs no third colour to tell a cycle apart from a shared prerequisite. The DFS is just as good when you already think in terms of recursion, and listing courses in the reverse of the order they become `DONE` gives a valid order for Course Schedule II.

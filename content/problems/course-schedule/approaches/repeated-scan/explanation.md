## How it works

1. Keep `taken[c]`, which says whether course `c` is already taken. Nothing else is stored: no adjacency lists and no prerequisite counts.
2. Each round, clear `waiting` and read every pair `[a, b]`. If `b` isn't taken yet, `a` has to wait.
3. Scan the courses for the first one that is neither taken nor waiting, and take it.
4. If no course is free, every course left waits on another untaken course, so they sit on a cycle: return `false`. After `numCourses` rounds every course is taken: return `true`.

## Complexity

- **Time:** O(V·(V + E)). Up to V rounds, each reading all E pairs and scanning all V courses. A chain of 10⁵ courses with 2·10⁵ pairs needs 10⁵ rounds: 2·10¹⁰ pair checks.
- **Space:** O(V) for `taken` and `waiting`. It works straight off the `prerequisites` list.

## Compared with the best approach

This is the definition of a topological order turned directly into code: "take any course whose prerequisites are done, repeat". The waste is that each round forgets everything and re-reads every pair, although taking one course can only affect the pairs that start at it. Kahn's algorithm keeps that knowledge in `indegree` and `unlocks`, so each pair is looked at once. The repeated scan is fine for a handful of courses, or as the first idea in an interview before you ask "what changes when I take a course?".

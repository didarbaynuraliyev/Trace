Design a structure that collects points on a grid and answers: **how many axis-aligned squares** can be formed using a given query point as one corner and three stored points as the other three corners?

The same point can be added several times. Every stored copy counts as a separate point, so a square that uses a corner stored twice is counted twice. Squares must have a **positive** side length, and their sides must be parallel to the axes.

Implement the `DetectSquares` class:

- `DetectSquares()` creates an empty structure.
- `void add(int[] point)` stores `point = [x, y]` (repeats allowed).
- `int count(int[] point)` returns the number of ways to pick three stored points that, together with the query `point = [x, y]`, form an axis-aligned square with positive area. The query point itself is not added.

### Constraints

- `point.length == 2`
- `0 ≤ x, y ≤ 1000`
- At most `3000` calls to `add` and `count` in total.

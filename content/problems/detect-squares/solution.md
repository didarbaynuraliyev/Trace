## Intuition

An axis-aligned square that has the query `q = (qx, qy)` as a corner has exactly one corner diagonally opposite `q`. Call it `d = (x, y)`. Because the square is axis-aligned with equal sides, `|x − qx| = |y − qy|`, and that alone pins down the two remaining corners: `(x, qy)` and `(qx, y)`.

So a query only has to guess **one** corner. Loop over the stored points, keep those that lie on a diagonal through `q`, and look up the other two corners.

Duplicates multiply: if `d` is stored 2 times, `(x, qy)` 1 time and `(qx, y)` 3 times, there are `2 · 1 · 3 = 6` different ways to pick the three corners.

## Brute force: every pair per query

For each query, try every pair of stored points as the two corners next to `q` (one in its column, one in its row), then look up the fourth corner. That is O(N²) per query for `N` stored points: with 1500 points and 1500 queries, over three billion pair checks.

## Count map + diagonal corners

Keep two structures:

- `counts`: a hash map from point to the number of copies;
- `points`: a list of **distinct** points, appended the first time each point is added.

`add(x, y)`: if `(x, y)` is new, append it to `points`; then increment its count.

`count(qx, qy)`: for each `(x, y)` in `points`,

- skip it if `x == qx` (zero width) or `|x − qx| ≠ |y − qy|` (not a diagonal);
- otherwise add `counts[(x, y)] · counts[(x, qy)] · counts[(qx, y)]`, treating a missing point as 0.

For the points `(2, 1)`, `(5, 1)` twice and `(2, 4)`, the query `(5, 4)` finds `(2, 1)` as a diagonal corner with side 3. The other corners are `(2, 4)` (1 copy) and `(5, 1)` (2 copies), so the answer is `1 · 1 · 2 = 2`.

Since every square through `q` has exactly one diagonal corner, each square is counted exactly once.

## Complexity

- **Time:** O(1) for `add`; O(p) for `count`, where `p` is the number of distinct stored points (at most 1001²).
- **Space:** O(p) for the map and the list.

## Pitfalls

- **Zero-area squares:** a stored copy of the query point itself has `|dx| = |dy| = 0`. The check `x ≠ qx` rules it out.
- **Copies count.** Store counts, not a set; a square through a point stored twice is two squares.
- **Iterate distinct points.** Looping over every added copy and *also* multiplying by its count counts duplicates twice.
- **Squares on all four sides.** Don't only look up and to the right of the query: the absolute values let the diagonal lie in any of the four directions.

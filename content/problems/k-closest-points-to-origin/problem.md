You are given a list of points on a plane, where `points[i] = [x, y]`, and an integer `k`. Return the `k` points that lie **closest to the origin** `(0, 0)`, measured by ordinary straight-line distance `√(x² + y²)`.

The points may be returned in any order. The inputs are chosen so that the answer is unique: the `k`-th closest point is strictly closer than every point that is left out.

### Constraints

- `1 ≤ k ≤ points.length ≤ 10⁴`
- `-10⁴ ≤ x, y ≤ 10⁴`
- The set of the `k` closest points is unique.

### Follow-up

Sorting all points costs O(n log n). Can you do it in O(n log k), keeping only `k` candidates at a time?

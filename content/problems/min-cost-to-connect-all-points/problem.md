You are given `points`, where `points[i] = [x, y]` is a point on a grid. Linking two points `[x₁, y₁]` and `[x₂, y₂]` costs their **Manhattan distance** `|x₁ - x₂| + |y₁ - y₂|`.

Choose links so that every point can reach every other point, directly or through other points, and return the **smallest possible total cost**.

### Constraints

- `1 ≤ points.length ≤ 2000`
- `-10⁶ ≤ x, y ≤ 10⁶`
- All points are distinct.

### Follow-up

Every pair of points can be linked, so there are about `n² / 2` candidate links. Can you avoid sorting all of them and finish in O(n²) time with O(n) extra space?

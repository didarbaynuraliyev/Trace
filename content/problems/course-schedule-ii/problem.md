There are `numCourses` courses numbered `0` to `numCourses - 1`. Each pair `prerequisites[i] = [a, b]` means course `b` has to be finished before course `a` can be started.

Return an order in which you can take **all** of the courses, as an array listing every course exactly once. If several orders work, return any of them. If no order works, return an empty array.

### Constraints

- `1 ≤ numCourses ≤ 10⁵`
- `0 ≤ prerequisites.length ≤ 2·10⁵`
- `0 ≤ a, b < numCourses` and `a ≠ b`
- All pairs are distinct.

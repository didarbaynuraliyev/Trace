Given an integer array `nums`, find every **distinct** triplet of values `[a, b, c]` such that `a + b + c = 0`, where `a`, `b` and `c` come from three different positions of `nums`.

Two triplets count as the same if they contain the same three values, no matter which positions they were taken from. Report each one only once. The triplets may be returned in any order, and so may the values inside each triplet. If no triplet sums to zero, return an empty list.

### Constraints

- `3 ≤ nums.length ≤ 3000`
- `-10⁵ ≤ nums[i] ≤ 10⁵`

### Follow-up

Checking every triple is O(n³). Can you get it down to O(n²) without storing extra sets to remove duplicates?

## How it works

1. Allocate a `HashSet<Integer> seen`.
2. Iterate through `nums`. For each `num`, call `seen.add(num)`.
3. `HashSet.add` returns `false` the first time a value is already present; return `num` immediately.

## Complexity

- **Time:** O(n) on average. Each element does one O(1) average hash-set insertion.
- **Space:** O(n). Up to `n = 3·10⁵` boxed `Integer` entries sit in `seen`, **violating the O(1) extra memory rule**.

## Compared with the best approach

Without the memory constraint, a `HashSet` is the natural O(n) answer and works for arbitrary integer ranges. Because every entry in this problem lies in `1..n`, `nums` itself encodes a directed graph `i → nums[i]` whose cycle entrance is the duplicate, letting Floyd's two pointers match O(n) time in O(1) space.

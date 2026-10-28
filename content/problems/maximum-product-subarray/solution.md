## Intuition

Every block ends somewhere. If we knew, for each index `i`, the best product of a block **ending exactly at `i`**, the answer would be the largest of those.

A block ending at `i` is either `[x]` alone (where `x = nums[i]`), or a block ending at `i - 1` with `x` appended, which multiplies its product by `x`. With sums you would just extend the best previous block. With products a negative `x` flips the order: the *most negative* product ending at `i - 1`, times a negative `x`, becomes the largest product ending at `i`. So we carry two numbers, the largest and the smallest product ending at each index, and each one can feed the other.

## Brute force: O(n²)

For every start `i`, walk `j` to the right while keeping a running product, and track the maximum. That is correct and uses O(1) memory, but with `n = 2·10⁵` it is about 2·10¹⁰ multiplications. A fully naive version that recomputes each product from scratch is O(n³).

## Recursion with memoization: O(n)

Define `hi(i)` and `lo(i)`, the largest and smallest product of a block ending at `i`:

- `hi(0) = lo(0) = nums[0]`
- `hi(i) = max(x, hi(i-1)·x, lo(i-1)·x)`
- `lo(i) = min(x, hi(i-1)·x, lo(i-1)·x)`

Computed naively, `hi(i)` calls both `hi(i-1)` and `lo(i-1)`, and each of those calls both again, so the call tree doubles at every level: O(2ⁿ). Caching the two values per index brings it to O(n) time and O(n) space.

## Bottom-up, then O(1) space

Filled left to right, the two rows of the table only ever read the previous column. So keep just two variables:

1. `curMax = curMin = best = nums[0]`.
2. For each later `x`: `a = curMax·x`, `b = curMin·x`, then `curMax = max(x, a, b)`, `curMin = min(x, a, b)`, `best = max(best, curMax)`.

For `[2, -5, 3, -2, 0, 4]` the pairs (max, min) go `(2, 2)`, `(-5, -10)`, `(3, -30)`, `(60, -6)`, `(0, 0)`, `(4, 0)`. At index 3, `curMin·x = -30·-2 = 60` becomes the maximum, so `best = 60`.

A zero needs no special case: `a = b = 0`, both values reset to 0, and the next element compares "start fresh" against products of 0.

## Complexity

- **Time:** O(n). Constant work per element.
- **Space:** O(1). Four integers.

## Pitfalls

- **Compute both products before assigning.** Writing `curMax = max(x, curMax·x, curMin·x)` and then using the *new* `curMax` in the `curMin` formula mixes two different indices. Save `a` and `b` first (or swap `curMax` and `curMin` when `x < 0`).
- **Include `x` itself as a candidate.** After a 0, or when the previous products only hurt, the best block starts fresh at `x`.
- **Don't start `best` at 0.** For `[-7]` the answer is -7: the block must be non-empty.
- **Ignoring the minimum fails on negatives.** For `[-2, -3, -4]`, tracking only the maximum gives 6 instead of 12.

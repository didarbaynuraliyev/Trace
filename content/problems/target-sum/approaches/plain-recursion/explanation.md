## How it works

1. `count(i, sum)`: the numbers before index `i` already have signs and add up to `sum`. Count the ways to sign the rest so that the result is `target`.
2. When every number has a sign (`i == nums.length`), return 1 if `sum == target`, otherwise 0.
3. Otherwise try both signs: `plus = count(i + 1, sum + nums[i])`, `minus = count(i + 1, sum − nums[i])`, and return `plus + minus`.
4. The answer is `count(0, 0)`.

## Complexity

- **Time:** O(2ⁿ). Nothing is remembered, so every sign pattern reaches its own base case: exactly 2ⁿ⁺¹ − 1 calls, 31 for 4 numbers and about 2.2·10¹² for the 40 numbers of a stress test.
- **Space:** O(n) for the recursion, n + 1 calls deep.

## Compared with the best approach

It's the statement turned into code, and it's correct. But the running sum can only take 2·total + 1 different values, so many sign patterns meet at the same `(i, sum)` and everything after that point is worked out again for each of them. The best approach never lists patterns at all: it counts the subsets that add up to (total + target) / 2, with at most n·total additions in one row.

You are given an `m × n` integer matrix `matrix` with two ordering guarantees:

- each row is sorted in increasing order, and
- the first value of every row is greater than the last value of the row above it.

Given an integer `target`, return `true` if it appears anywhere in the matrix and `false` otherwise.

Your algorithm must run in **O(log(m · n))** time.

### Constraints

- `m == matrix.length`, `n == matrix[i].length`
- `1 ≤ m, n ≤ 100`
- `-10⁴ ≤ matrix[i][j], target ≤ 10⁴`

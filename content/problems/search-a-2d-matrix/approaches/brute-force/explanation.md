## How it works

1. Loop over every row `r` and every column `c` from top-left to bottom-right.
2. Return `true` immediately when `matrix[r][c] == target`.
3. Return `false` if every cell has been checked without a match.

## Complexity

- **Time:** O(m · n). Up to `10,000` cell checks on a `100 × 100` matrix.
- **Space:** O(1). Only `r` and `c`.

## Compared with the best approach

Accepted only because `m, n ≤ 100` caps the matrix at `10,000` cells—it violates the problem's O(log(m · n)) requirement and ignores both row and cross-row ordering. Flattened binary search checks at most `⌈log₂(10,001)⌉ = 14` cells at the same limit.

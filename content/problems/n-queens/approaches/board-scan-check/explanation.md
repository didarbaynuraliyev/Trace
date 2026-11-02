## How it works

1. Place queens row by row, exactly like the best approach: try each column, recurse into the next row, then remove the queen.
2. To test a square, `safe` scans the board above it: up its column, then up-left along one diagonal, then up-right along the other. The first queen it meets makes the square unsafe.
3. When every row has a queen, copy the board into strings and record it.

## Complexity

- **Time:** O(n! · n). The search is the same as the best approach's, but each check reads up to 3(n − 1) cells instead of making three O(1) lookups. At `n = 9` its 72,378 checks read 419,612 cells.
- **Space:** O(n²) for the board, plus O(n) for the recursion.

## Compared with the best approach

It explores exactly the same squares and needs no extra structures, so it is short and hard to get wrong. Each check costs O(n) instead of O(1), though. With `n ≤ 9` that difference doesn't show: a scan reads about 6 cells on average, which costs about as much as hashing three numbers, and here it runs about as fast as the set version. The sets, or three boolean arrays, are the version whose checks stay O(1) as the board grows.

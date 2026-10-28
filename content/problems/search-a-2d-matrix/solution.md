## Intuition

Each row is sorted, and each row starts above where the previous one ended. So reading the matrix row by row produces one long sorted list. Binary search works on that list directly. We never build it, because position `k` of the list is simply cell `(k / n, k % n)` when the matrix has `n` columns.

## Brute force: O(m·n)

Check every cell. With a 100 × 100 matrix that's up to 10⁴ reads, and it ignores both ordering rules.

Two binary searches also work: first find the row whose range could contain `target`, then search inside that row. That is O(log m + log n), which equals O(log(m·n)), but it means two loops and two sets of boundary conditions to get right instead of one.

## Binary search on the flattened index

Search the index range `0 … m·n − 1`:

1. `mid = lo + (hi - lo) / 2`, and its cell is `row = mid / n`, `col = mid % n`.
2. If `matrix[row][col] == target`, return `true`.
3. If it is smaller, the target can only come later in reading order: `lo = mid + 1`.
4. Otherwise it can only come earlier: `hi = mid - 1`.

For the 3 × 4 matrix `[[1, 4, 6, 9], [11, 15, 18, 22], [27, 30, 34, 41]]` and target 18: index 5 is cell (1, 1) = 15, too small. Index 8 is cell (2, 0) = 27, too big. Index 6 is cell (1, 2) = 18, found.

## Complexity

- **Time:** O(log(m·n)). One binary search over `m·n` positions.
- **Space:** O(1).

## Pitfalls

- **Divide by the number of columns,** not rows. `mid / n` gives the row and `mid % n` the column. With a non-square matrix, using `m` reads the wrong cell.
- **The last index is `m·n − 1`.** Starting `hi` at `m·n` reads past the end of the last row.
- **Single row or single column** matrices are ordinary cases of the same formula; no special handling is needed.

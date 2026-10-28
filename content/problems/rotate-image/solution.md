## Intuition

A clockwise quarter turn moves the value at `(r, c)` to `(c, n − 1 − r)`. That one move is really two simpler ones glued together:

1. `(r, c) → (c, r)`: a mirror across the main diagonal (the **transpose**).
2. `(c, r) → (c, n − 1 − r)`: a mirror of each row from left to right.

Each mirror pairs cells up two by two, so both can be done with plain swaps and no second grid.

## Brute force: a second grid

Allocate `result[n][n]`, set `result[c][n - 1 - r] = matrix[r][c]` for every cell, then copy `result` back. It is O(n²) time, but also O(n²) extra memory, which the problem forbids.

## Transpose, then reverse every row

Take

```
11 12 13
21 22 23
31 32 33
```

Swapping `(r, c)` with `(c, r)` for every `r < c` gives

```
11 21 31
12 22 32
13 23 33
```

Row 0 is now the old column 0 read top to bottom. A clockwise turn needs the old column 0 read **bottom to top** as its top row, so reverse every row:

```
31 21 11
32 22 12
33 23 13
```

Each row is reversed with two indices, `left` and `right`, that swap and walk toward the middle.

## Complexity

- **Time:** O(n²). The transpose swaps `n(n − 1)/2` pairs and the reversal swaps about `n²/2` pairs.
- **Space:** O(1): one temporary variable for the swaps.

## Pitfalls

- **Transpose only half the grid.** Let the inner loop start at `c = r + 1`. Looping over every `(r, c)` swaps each pair twice and puts everything back.
- **Order matters for the direction.** Transpose + reverse rows turns clockwise. Transpose + reverse columns (or reverse rows first, then transpose) turns counter-clockwise.
- **The diagonal never moves** during the transpose, and the middle cell of an odd-length row never moves during the reversal. Swapping a cell with itself is harmless but pointless.
- **Layer-by-layer rotation** also works in O(1) space: walk the rings from the outside in and rotate four cells at a time. It is easy to get the indices wrong, which is why the two-flip version is popular in interviews.

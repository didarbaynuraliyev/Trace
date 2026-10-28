## Intuition

Focus on the robot's **last** move. To stand on cell `(r, c)` it must have just stepped down from `(r − 1, c)` or right from `(r, c − 1)`. Every route to `(r, c)` falls into exactly one of those two groups, so

`routes(r, c) = routes(r − 1, c) + routes(r, c − 1)`

Cells on the top row or the left column have only one possible predecessor direction, so exactly one route reaches each of them.

## Brute force: plain recursion

Turn the observation straight into a recursive function and call `count(m - 1, n - 1)`:

```java
int count(int r, int c) {
    if (r == 0 || c == 0) return 1;
    return count(r - 1, c) + count(r, c - 1);
}
```

Every route ends in its own leaf of the call tree, so the work is at least the answer itself. A 17 × 18 board has about 1.2·10⁹ routes, and this runs for many seconds. Roughly **O(2^(m+n))** time.

## Memoization

The recursion asks about the same cell again and again: `(5, 5)` is reached from `(4, 5)` and from `(5, 4)`, and each of those is reached twice more. There are only `m · n` distinct cells, so cache `count(r, c)` the first time it is computed. Each cell is now solved once: **O(m·n)** time and space, plus the recursion stack.

## Bottom-up table

Drop the recursion and fill the cache in an order where both inputs are always ready: row by row, left to right.

1. `paths[r][c] = 1` when `r == 0` or `c == 0`.
2. Otherwise `paths[r][c] = paths[r - 1][c] + paths[r][c - 1]`.
3. Return `paths[m - 1][n - 1]`.

For a 3 × 4 board the table becomes:

```
1  1  1  1
1  2  3  4
1  3  6 10
```

## Space optimization: one row

Each row only reads the row above it and the cell to its left. Keep a single array `row` of length `n`, filled with 1s, and for every next row run `row[c] += row[c - 1]` from left to right. Before the update `row[c]` still holds the value from above; `row[c - 1]` has already been updated to the current row. That is **O(n)** space.

There is also a closed form: a route is a sequence of `m − 1` downs and `n − 1` rights, so the answer is the binomial coefficient `C(m + n − 2, m − 1)`. Computing it without overflow takes some care, which is why the table is the usual interview answer.

## Complexity

- **Time:** O(m·n). Every cell is filled once with one addition.
- **Space:** O(m·n) for the table, or O(n) with the single row.

## Pitfalls

- **Base cases:** the whole first row and first column are 1, not just the start cell. Forgetting them reads outside the table.
- **Fill order:** a cell needs its top and left neighbours, so go top to bottom and left to right.
- **One-row update direction:** iterate `c` from left to right. Going right to left would read a stale left neighbour.
- **Overflow:** every value in the table is at most the final answer, so with an answer that fits in an `int` no intermediate value can overflow.

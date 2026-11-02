## How it works

1. Give every row a different column, so a board is a permutation of `0 … n − 1`: `queens[row]` is the column of that row's queen. Rows and columns can then never clash.
2. Build the permutations recursively. Each row tries every column that no earlier row uses, with no other check.
3. Only when all `n` rows are filled does `valid` look at the diagonals. It compares every pair of rows: two queens share a diagonal when their column difference equals their row difference.
4. Draw every valid permutation as `n` strings and record it.

## Complexity

- **Time:** O(n! · n²). It builds all n! permutations and checks up to n(n − 1)/2 pairs on each. At `n = 9` that is 362,880 boards and about 2.4·10⁶ pair checks.
- **Space:** O(n) for the permutation, the used flags and the recursion, besides the output.

## Compared with the best approach

It is the clearest way to state the problem: one queen per row and per column, then a diagonal test. But it never prunes. A board whose first two queens already share a diagonal is still completed in every possible way, then rejected each time. Checking each queen as it is placed drops that branch at once, so at `n = 9` the best approach tries 72,378 squares instead of finishing 362,880 boards. With `n ≤ 9` both run in milliseconds, so this is accepted.

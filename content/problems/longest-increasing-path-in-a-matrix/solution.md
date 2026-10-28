## Intuition

Think of every cell as a node with an arrow to each side neighbour holding a larger value. Values strictly increase along an arrow, so you can never come back to a cell you have left: the arrows form a directed acyclic graph. The question becomes "what is the longest path in this DAG?"

The key fact: the longest climb that *starts* at `(r, c)` depends only on `(r, c)`, never on how a search arrived there. That one number per cell is the whole subproblem.

## Brute force: plain DFS, exponential

From every cell, run a DFS that tries every larger neighbour and returns `1 + ` the best result:

```
longestFrom(r, c) = 1 + max(longestFrom(nr, nc))   over larger neighbours
```

No `visited` set is needed because there are no cycles. But nothing is remembered. In a grid where every row is larger than the one above it (for example, a snake of values `0, 1, 2, …`), a cell can step right *or* down at almost every move. The number of increasing paths, and with it the running time, grows exponentially. A 200 × 200 snake never finishes.

## DFS with memoization: O(m · n)

Store each answer the first time it is computed:

1. `memo[r][c] = 0` means "not computed yet". Every real answer is at least 1, so 0 is a safe marker.
2. `longestFrom(r, c)` first checks `memo[r][c]` and returns it if it is set.
3. Otherwise it starts at `longest = 1`, and for each side neighbour with a larger value it takes `longest = max(longest, 1 + longestFrom(neighbour))`.
4. It stores `memo[r][c] = longest` before returning.
5. The answer is the maximum of `longestFrom(r, c)` over every cell.

In the first example, the search from the 2 in the corner solves 2, 3, 6, 7 and 8. When the search from the 1 later steps up to the 2, it reads `memo = 5` right away, and the answer `1 + 5 = 6` costs one lookup.

## Bottom-up alternative

The same table can be filled without recursion. A cell's answer depends only on *larger* neighbours, so process cells from the largest value to the smallest: sort the cells by value in descending order, then set `dp[r][c] = 1 + max(dp[larger neighbour])`. This costs O(m · n · log(m · n)) for the sort. A topological peel (repeatedly remove cells that have no larger neighbour left, counting the layers) reaches O(m · n) without recursion.

There is no space optimization: any cell may be needed again by any neighbour, so the whole `m × n` table has to stay.

## Complexity

- **Time:** O(m · n). Each cell is solved once, and each solve checks four neighbours. Every later visit is an O(1) lookup.
- **Space:** O(m · n) for `memo`, plus the recursion stack, which can be as deep as the longest path (up to `m · n` for a snake).

## Pitfalls

- **Strictly larger.** Equal neighbours are not a step. Using `>=` creates cycles between equal cells and infinite recursion.
- **No visited set needed.** Increasing values already prevent cycles. Adding and removing a visited mark is harmless but signals a misunderstanding.
- **Deep recursion.** A snake-shaped grid makes the recursion as deep as the number of cells. If your language has a small stack, use the bottom-up order instead.
- **Memoize per cell, not per path.** Caching on `(r, c, length so far)` brings the exponential blow-up back.

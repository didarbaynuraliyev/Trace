## How it works

1. `count(r, c)` is the number of routes from the start to cell `(r, c)`.
2. On row 0 or column 0 there is exactly one route, a straight line, so it returns 1.
3. Anywhere else, the last move came down from `(r − 1, c)` or right from `(r, c − 1)`. Those two groups never overlap, so `count(r, c) = count(r − 1, c) + count(r, c − 1)`.
4. The answer is `count(m − 1, n − 1)`.

## Complexity

- **Time:** O(2^(m+n)). The answer is only ever built out of 1s from base-case calls, so every route ends in its own leaf of the call tree and the calls come to exactly 2 × answer − 1: 19 for a 3 × 4 board, about 2.3·10⁹ for the 17 × 18 stress board.
- **Space:** O(m + n) for the recursion, at most m + n − 2 calls deep.

## Compared with the best approach

It's the "look at the last move" idea written down directly, and it's correct. But it never remembers a cell: `count(1, 2)` is worked out again, whole subtree and all, by every caller that needs it, so the work grows with the answer itself instead of with the m·n cells. The formula skips the cells entirely: it counts the orders of the moves in at most 16 multiply-and-divide steps.

## How it works

1. **Find the candidate row:** binary search `top..bot` over rows. If `target < matrix[midRow][0]`, move `bot = midRow - 1`; if `target > matrix[midRow][cols - 1]`, move `top = midRow + 1`; otherwise `midRow` is the **only** row whose range covers `target`.
2. If no row covers `target` (`row == -1`), return `false` immediately.
3. **Search within `row`:** run an ordinary 1-D binary search over `lo = 0 .. cols - 1` on `matrix[row]`.

## Complexity

- **Time:** O(log m + log n) = O(log(m · n)). At `100 × 100`, at most `7 + 7 = 14` probes.
- **Space:** O(1).

## Compared with the best approach

Asymptotically this ties flattened binary search (`log m + log n = log(m · n)`), and it has two real perks: it avoids `/` and `%` index division and never multiplies `rows * cols` (which could overflow `int` on gigantic virtual grids). Flattened binary search wins on brevity because a single `while (lo <= hi)` loop has half as much boundary logic to get right—unless rows have ragged lengths, where two binary searches still work and index division does not.

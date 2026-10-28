You are given a square `n × n` grid of integers, `matrix`, that represents a picture. Turn the picture a quarter turn **clockwise** (90°).

Do it **in place**: change `matrix` itself and don't build a second `n × n` grid. The method returns nothing; the judge looks at `matrix` after the call.

After the turn, the value that was in row `r`, column `c` sits in row `c`, column `n − 1 − r`. So the old top row becomes the new right column, and the old left column becomes the new top row.

### Constraints

- `n == matrix.length == matrix[r].length`
- `1 ≤ n ≤ 20`
- `-1000 ≤ matrix[r][c] ≤ 1000`

### Follow-up

Can you do it with O(1) extra memory, using nothing but swaps?

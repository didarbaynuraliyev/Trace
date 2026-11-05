## How it works

1. Allocate `boolean[] zeroRow = new boolean[rows]` and `boolean[] zeroCol = new boolean[cols]`.
2. **Record:** scan the grid. For every `0` at `(r, c)`, set `zeroRow[r] = true` and `zeroCol[c] = true`. Nothing is cleared yet, so new zeros can't be mistaken for original ones.
3. **Apply:** scan again and set `matrix[r][c] = 0` whenever `zeroRow[r] || zeroCol[c]`.

## Complexity

- **Time:** O(m·n): two passes, and every cell is written at most once.
- **Space:** O(m + n) for the two flag arrays, 5,000 booleans at 3000 × 2000.

## Compared with the best approach

It is just as fast and it is accepted. It is also the cleanest version of the key idea: the answer only depends on which rows and which columns had a zero. The only difference is where those flags live. The follow-up asks for O(1) extra space, and the best approach gets it by storing the column flags in row 0 and the row flags in column 0, plus one boolean for row 0 itself, at the price of a careful order of steps. When memory isn't tight, the two arrays are the safer choice: there is no shared `matrix[0][0]` cell to reason about and no "clear row 0 last" rule.

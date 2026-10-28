You are given an `m × n` grid of letters, `board`, and a string `word`. Decide whether `word` can be spelled by a path through the grid.

The path starts at any cell and moves one step at a time to a cell directly **above, below, left or right** of the current one (no diagonals). Its cells, read in order, must spell `word`, and **no cell may be used more than once** in the same path. Return `true` if such a path exists and `false` otherwise.

Letters are case-sensitive: `a` and `A` are different.

### Constraints

- `1 ≤ m, n ≤ 6`
- `1 ≤ word.length ≤ 15`
- `board` and `word` contain only English letters, upper- and lowercase.

### Follow-up

Can you cut the search short on large boards, for example by checking letter counts first, or by starting from whichever end of `word` is rarer on the board?

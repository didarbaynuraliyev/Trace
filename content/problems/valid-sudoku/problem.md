You are given a partially filled 9 × 9 Sudoku `board`. Each cell holds a digit `'1'`–`'9'` or `'.'` for an empty cell. Return `true` if the filled cells break none of the Sudoku rules:

- no digit appears twice in the same **row**,
- no digit appears twice in the same **column**,
- no digit appears twice in the same **3 × 3 box**. The board is tiled by nine such boxes.

Only the digits already on the board are checked. Empty cells are ignored, and the board doesn't need to be solvable.

### Constraints

- `board.length == 9` and `board[r].length == 9`
- `board[r][c]` is a digit `'1'`–`'9'` or `'.'`

### Follow-up

Can you check all three rules in a single pass over the board?

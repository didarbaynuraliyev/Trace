## Intuition

If the cell `(r, c)` holds `word[0]`, the word exists from there exactly when one of its four neighbours starts a path for the rest of the word, `word[1..]`, that avoids `(r, c)`. That is a recursive question, and a depth-first search answers it.

The only state the recursion needs besides the position is *which cells the current path already uses*. Rather than a separate visited set, overwrite the cell with `#` while it is on the path. No letter equals `#`, so the ordinary "does this cell match?" check rejects it. When the search leaves the cell, it writes the letter back, because a different path may legitimately pass through it.

## Brute force

List every simple path of length `L` in the grid and compare its letters with the word. That is the same tree of paths, but without stopping at the first mismatching letter, so it explores far more of it.

## DFS with backtracking

1. For every cell `(r, c)`, call `search(r, c, 0)` and return `true` on the first success.
2. `search(r, c, index)`:
   - If `index == word.length()`, every letter is matched: return `true`.
   - If `(r, c)` is off the board, return `false`.
   - If `board[r][c] != word.charAt(index)`, return `false`. This also rejects cells on the path, which hold `#`.
   - Save the letter, write `#`, and try down, up, right and left with `index + 1`. `||` stops at the first neighbour that succeeds.
   - Restore the letter and return the result.

In the first example, the T at `(1, 1)` first reaches the O above it. That O's neighbours are the T itself (now `#`), the edge, an A and an R, so it is a dead end: the O is restored and the search tries the O on the left, which has the P below it.

## Complexity

- **Time:** O(m · n · 3^L). Each start explores a tree of depth `L`, and after the first step every cell has at most 3 unvisited neighbours.
- **Space:** O(L) for the recursion. Marking in place avoids a separate visited set.

## Pitfalls

- **Forgetting to restore the letter** permanently blocks cells, so later starts and paths miss valid answers.
- **Checking `index == word.length()` after the bounds check** fails when the last letter sits on the border: the call for the next index points off the board.
- **Restore before returning `true` as well.** The board is shared by all starting cells, and leaving `#` behind corrupts it for the caller.
- **Pruning helps on bad inputs.** If the board lacks enough copies of some letter, the answer is `false` without any search; starting from the rarer end of the word also shrinks the tree.

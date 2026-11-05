## How it works

1. From every cell, `walk` builds paths without looking at the letters. It appends each cell's letter to `path`, a `StringBuilder`, and writes `#` into the cell so the same path can't reuse it.
2. A call stops early only if `(r, c)` is off the board or already holds `#`.
3. When `path` has `word.length()` letters, the path is complete: compare `path.toString()` with `word`. Otherwise try down, up, right and left, then put the letter back.
4. Remove the last letter from `path` and return whether this path, or one below it, spelled the word.

## Complexity

- **Time:** O(m · n · 3^L · L). It builds every path of `L` cells, up to 4 · 3^(L − 2) from each start, and comparing a complete path costs O(L). On the 6 × 6 test whose 15-letter word ends in `z`, that is 1,863,024 complete paths and about 9·10⁶ calls.
- **Space:** O(L) for `path` and the recursion.

## Compared with the best approach

Both explore the same tree of paths, but the best approach stops a path at its first wrong letter, while this one only finds out after building the whole path. On that 6 × 6 test the best approach gives up after 92 calls, against about 9·10⁶ here. Only a board where every letter keeps matching, such as all `A`s, makes the two do the same work. With boards of at most 6 × 6 this still runs in tens of milliseconds, so it is accepted. It works as a first, obviously correct version, and checking each letter as it is placed is the one change that turns it into the best approach.

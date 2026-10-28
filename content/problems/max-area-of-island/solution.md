## Intuition

A flood fill that starts on an island reaches exactly that island's cells. If every visited cell adds 1 to a counter, the fill doesn't just discover the island, it measures it. Sinking cells as we go (setting them to `0`) means each island is measured once, and the scan skips over it afterwards.

## Brute force: a fresh search from every cell

For every land cell, run a new search with its own `visited` array and count what it reaches, keeping the largest count. Each search is correct, but a big island is measured once per cell it contains. An island of `k` cells costs `k²`, so the total is **O((m·n)²)**. On a 300 × 300 grid that is mostly land that's billions of steps.

## DFS that returns the area

Define `area(r, c)`:

1. If `(r, c)` is outside the grid or isn't `1`, return 0.
2. Set the cell to `0` (sink it) and start with `size = 1`.
3. Add `area` of the cells below, above, right and left.
4. Return `size`.

Scan the grid. Every time the scan meets a `1`, that cell belongs to an island nobody has measured yet. Call `area` on it and keep the maximum.

In the second example, `area(0,0)` sinks the whole 2 × 3 block. Its neighbours' results come back as 5, so it returns 6. When the scan later passes the block, every cell already reads 0.

## Complexity

- **Time:** O(m·n). Each cell is sunk at most once, and each sunk cell makes four calls that return immediately or sink a new cell.
- **Space:** O(m·n) in the worst case for the recursion stack, for example on a snake-shaped island. An explicit stack or a BFS queue avoids deep recursion.

## Pitfalls

- **Sink before you recurse.** If you mark the cell after the four calls, two neighbours can walk back into it and the search never ends.
- **Already-sunk cells must return 0**, not be counted again. Reading `0` handles both water and visited land.
- **No land means 0.** Start `best` at 0, not at some sentinel.
- **Sinking changes the input.** Copy the grid or use a `visited` array if the caller needs it intact.

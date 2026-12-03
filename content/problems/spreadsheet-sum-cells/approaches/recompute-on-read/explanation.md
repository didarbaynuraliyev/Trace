## How it works

1. A sum cell stores `sources[cell]`, the list of every cell its ranges cover, with a repeated cell listed again. A plain cell has an empty list and keeps its number in `values`.
2. `setValue` clears the list and stores the number. `setSum` rebuilds the list and returns `evaluate(cell)`.
3. `evaluate(cell)` returns `values[cell]` for a plain cell. For a sum it calls `evaluate` on every listed cell and adds the results. Nothing is stored, so the sum stays live for free.

## Complexity

- **Time:** proportional to the number of paths from the read cell down to plain cells, which is exponential. If each of 40 cells lists the cell before it twice, one read makes 2⁴⁰ ≈ 10¹² calls, and a 26 × 26 sheet allows chains hundreds of cells long. Writes are O(1) or O(F).
- **Space:** O(cells + covered cells) for the lists, plus recursion as deep as the longest chain.

## Compared with the best approach

It's the simplest correct design and a fine first answer when sums are rare and shallow. The trouble is shared cells: every path that reaches a cell sums it again, because nothing is remembered between the paths. Keeping values current and pushing each change down in topological order recomputes every affected cell exactly once per write, and reads cost O(1).

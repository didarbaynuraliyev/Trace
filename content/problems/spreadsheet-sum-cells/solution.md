## Intuition

The sums form a graph: an edge from `A1` to `C3` means `C3` reads `A1`. There are no cycles, so the graph is a DAG. Working out a sum by following edges backwards on every read is correct but repeats work: a cell reached along k paths is added k times, and k can double at every level.

There are two ways to stop the repeats. You can cache sums while reading (memoized evaluation), or you can keep every value correct at all times by pushing each change forward to the cells that read it. A real spreadsheet does the second: it recalculates when you type, so looking at a cell is free. That is the approach here, and the reason it wins over caching is about which work gets thrown away. A cache has to be cleared on every write because the reader can't tell which cached sums the write affected, while pushing touches only the cells that really sit below the change.

The order of the push matters. In the first example `C3` reads both `A1` and `A2`, and `A2` reads `A1`. Changing `A1` must update `A2` before `C3`, or `C3` would be computed from a stale `A2` and need fixing again. Recomputing cells in **topological order** (every cell after all the cells it reads) updates each cell once, from fresh sources.

## Push changes downstream in topological order

Number the cells `(row - 1) · width + (column - 'A')` and keep three things per cell:

- `values[cell]`: its current value, always up to date.
- `sources[cell]`: for a sum cell, a map from source cell to how many times it is covered. `["A1", "A1:B1"]` gives `{A1: 2, B1: 1}`.
- `dependents[cell]`: the sum cells that read it, the edges of the graph.

Operations:

1. **`detach(cell)`** removes the cell from the `dependents` of each of its old sources and clears its `sources`. Both `setValue` and `setSum` start with it, because both replace what the cell held.
2. **`setValue`**: detach, store the number, refresh downstream.
3. **`setSum`**: detach, then expand every range cell by cell into `sources` (counting repeats) and `dependents`. Compute the value with `evaluate`, which adds `values[source] · count`, refresh downstream and return the value.
4. **Refresh downstream**: run a depth-first search from the cell along `dependents`, adding each cell to `finished` once all of its dependents are done. Reversed, `finished` is a topological order of everything below the cell, starting with the cell itself. Skip it, and set `values[next] = evaluate(next)` for the rest.
5. **`getValue`** returns `values[cell]`.

In the first example, after `setValue(A1, 4)` the search finishes `C3`, then `A2`, then `A1`. Reversed and without `A1` that is `A2, C3`: `A2 = 4 + 3 = 7`, then `C3 = 4 + 7·2 = 18`.

## Complexity

Let F be the number of cells a new sum covers and D the number of cells and edges below the written cell.

- **Time:** `getValue` is O(1). `setValue` is O(D + cells) and `setSum` is O(F + D + cells): the search visits each downstream cell and edge once, each recomputation reads its own sources, and the `seen` array is cleared once per write.
- **Space:** O(cells + formula links) for `sources` and `dependents`. A sum stores each distinct source once with a count, so repeating a range costs no extra memory.

## Pitfalls

- **Recompute in topological order, not along every path.** Pushing a change cell by cell along each edge revisits shared cells once per path, which is as exponential as recomputing on read.
- **Detach before re-attaching.** A cell that becomes a plain value, or gets a new sum, must leave the `dependents` of its old sources. Otherwise a later change to an old source would overwrite it.
- **Count repeats.** A cell covered twice, by repeating it or by overlapping rectangles, adds its value twice. A set of sources would lose that.
- **Single-cell ranges.** `"B3"` has no colon, so use the same corner for both ends. `"B3:B3"` covers the same single cell.

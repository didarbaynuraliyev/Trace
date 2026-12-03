## How it works

1. A sum cell stores `sources[cell]`, a map from each covered cell to how many times it is covered. A plain cell has an empty map and keeps its number in `values`.
2. Every write (`setValue` or `setSum`) increments `version`.
3. `evaluate(cell)` returns a plain cell's number. For a sum, if `cachedAt[cell] == version` it returns `cached[cell]`. Otherwise it adds `evaluate(source) · count` over its sources and caches the total with the current version.

Within one version, each sum is worked out at most once, so shared cells no longer multiply the work. Bumping the version clears every cache at once without touching any cell.

## Complexity

- **Time:** a write is O(1), plus O(F) for the cells a new sum covers. The first read after a write is O(U), where U is the cells and links above the read cell. Later reads in the same version are O(1) per cached sum.
- **Space:** O(cells + formula links) for the maps and the cache, plus recursion as deep as the longest chain.

## Compared with the best approach

Accepted, and the worst case is the same as pushing changes: each sum is recomputed at most once per write. The difference is which work is thrown away. A version bump can't tell which sums the write affected, so after changing one plain cell that nothing reads, the next read of a big sum still re-adds its whole upstream. Pushing changes recomputes only the cells below the change and leaves every read at O(1). Memoizing still makes sense when writes far outnumber reads, because then the pushing work would mostly go to values nobody looks at.
